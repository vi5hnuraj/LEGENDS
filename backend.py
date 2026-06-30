import os
import re
import httpx
import json
from fastapi import FastAPI, Request, Response, HTTPException
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import urllib.request
import asyncio
from dotenv import load_dotenv

from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from services.watsonx_provider import generate_response

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://127.0.0.1:8081"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PORT = 8081
DIRECTORY = os.path.dirname(os.path.abspath(__file__))


# Initialize embeddings for RAG retrieval
embedding_function = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
persist_directory = os.path.join(DIRECTORY, "data/chroma_db")

class ChatRequest(BaseModel):
    message: str

class IntelligenceRequest(BaseModel):
    match_id: str
    year: int
    stage: str
    home_team: str
    away_team: str

class ModuleRequest(BaseModel):
    match_id: str
    teams: list
    query: str = ""
    timeline_event: str = ""

def _standard_response(ai_json):
    return {
        "answer": ai_json.get("answer", "No answer generated."), 
        "workflow": ai_json.get("workflow", "Standard Workflow"),
        "confidence": ai_json.get("confidence", "Medium"),
        "reasoning": ai_json.get("reasoning", "Extracted from context."),
        "sources": ai_json.get("sources", []),
        "assumptions": ai_json.get("assumptions", []),
        "why_this_matters": ai_json.get("why_this_matters", ""),
        "tags": ai_json.get("tags", [])
    }

def _error_response(error_str):
    return {
        "answer": f"The AI provider encountered an error: {error_str}", 
        "workflow": "Error Fallback",
        "confidence": "None",
        "reasoning": "Exception raised during generation.",
        "sources": [],
        "assumptions": [],
        "why_this_matters": "System failed to complete the task.",
        "tags": ["error"]
    }

@app.post("/api/ai/chat")
async def chat_endpoint(request: ChatRequest):
    # 1. Retrieve Context from ChromaDB
    context_text = "No additional context found."
    try:
        vectorstore = Chroma(
            collection_name="football_intelligence",
            embedding_function=embedding_function,
            persist_directory=persist_directory
        )
        docs = vectorstore.similarity_search(request.message, k=2)
        citations = []
        if docs:
            context_chunks = []
            for doc in docs:
                doc_type = doc.metadata.get("type", "unknown")
                source = doc.metadata.get("source", "unknown")
                context_chunks.append(f"[{doc_type.upper()} | Source: {source}]: {doc.page_content}")
                if source not in citations:
                    citations.append(source)
            context_text = "\n".join(context_chunks)
    except Exception as ve:
        print(f"Vector store retrieval error: {ve}")
        citations = []

    system_prompt = "You are an Explainable Football Intelligence Platform. Explain the user's question clearly. You MUST distinguish between verified historical facts, structured data insights, and AI-generated hypotheses."
    
    prompt = (
        f"Context from Intelligence Database:\n{context_text}\n\n"
        f"User Query: {request.message}\n\n"
        f"Provide a highly readable response using Markdown formatting. "
        f"If the Context contains the answer, use it and label it a Verified Historical Fact. "
        f"If the Context does NOT contain the answer, use your general knowledge to answer the user's query, but explicitly state that this is an AI-generated response and not pulled from the verified local database."
    )
    
    try:
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            context=context_text,
            temperature=0.3
        )
        resp = _standard_response(ai_json)
        # For chat, we can push citations into sources if not provided by LLM
        if not resp["sources"] and citations:
            resp["sources"] = citations
        return resp
    except Exception as e:
        return _error_response(str(e))

@app.post("/api/ai/match-intelligence")
async def match_intelligence_endpoint(request: IntelligenceRequest):
    system_prompt = "You are an Explainable Football Intelligence Platform."
    prompt = f"""Analyze the following World Cup match:
Year: {request.year}
Stage: {request.stage}
Teams: {request.home_team} vs {request.away_team}

Provide a summary explaining why it's a great match. Output your analysis as a concise summary paragraph."""
    
    try:
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.3
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"Match intelligence error: {e}")
        return _error_response(str(e))

@app.post("/api/ai/explain-moment")
async def explain_moment_endpoint(request: ModuleRequest):
    try:
        system_prompt = "You are a football tactician."
        prompt = (
            f"Explain the tactical impact of the event at {request.timeline_event} during the match between {request.teams[0]} and {request.teams[1]}. "
            "IMPORTANT: Use Markdown formatting for structure and readability. "
            "Keep the analysis highly readable, point-wise, visually structured, and concise."
        )
        
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.4
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"Explain moment error: {e}")
        return _error_response(str(e))

@app.post("/api/ai/tactical-intelligence")
async def tactical_intelligence_endpoint(request: ModuleRequest):
    try:
        system_prompt = "You are a football tactician."
        prompt = (
            f"Provide a comprehensive tactical analysis of the match between {request.teams[0]} and {request.teams[1]}. "
            "Include Formations, Strengths, Weaknesses, and Momentum Changes. "
            "IMPORTANT: Use Markdown formatting for structure and readability. "
            "Keep the analysis highly readable, visually structured, and concise."
        )
        
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.4
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"Tactical intelligence error: {e}")
        return _error_response(str(e))

@app.post("/api/ai/legend-compare")
async def ai_legend_compare(request: Request):
    data = await request.json()
    p1 = data.get("player1", "Pelé")
    p2 = data.get("player2", "Messi")
    
    try:
        system_prompt = "You are a football historian."
        prompt = (
            f"Compare the playing styles and tactical roles of {p1} and {p2}. Be brief, outputting exactly one paragraph for the AI Tactical Verdict. "
            "IMPORTANT: Use Markdown formatting for structure and readability. "
            "Keep the analysis highly readable, point-wise, visually structured, and concise."
        )
        
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.3
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"Legend compare error: {e}")
        return _error_response(str(e))

@app.post("/api/ai/what-if")
async def ai_what_if(request: Request):
    data = await request.json()
    scenario = data.get("scenario", "")
    
    try:
        system_prompt = "You are an AI simulator specializing in alternative football history."
        prompt = (
            f"Simulate the following what-if scenario in football history: {scenario}. Describe what would have happened if this occurred. "
            "IMPORTANT: Use Markdown formatting for structure and readability. "
            "Keep the analysis highly readable, point-wise, visually structured, and concise."
        )
        
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.6
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"What if error: {e}")
        return _error_response(str(e))

@app.post("/api/ai/teach-me")
async def ai_teach_me(request: Request):
    data = await request.json()
    concept = data.get("concept", "Offside Rule")
    
    try:
        system_prompt = "You are a football rulebook assistant."
        prompt = (
            f"Explain the football concept: '{concept}' to a new fan. "
            "IMPORTANT: Use Markdown formatting for structure and readability. "
            "Keep the explanation highly readable, point-wise, visually structured, and concise."
        )
        
        ai_json = await generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            temperature=0.3
        )
        return _standard_response(ai_json)
    except Exception as e:
        print(f"Teach me error: {e}")
        return _error_response(str(e))

@app.get("/api/matches")
async def get_matches():
    try:
        matches_path = os.path.join(DIRECTORY, "data", "matches.json")
        with open(matches_path, "r") as f:
            return json.load(f)
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/tournaments")
async def get_tournaments():
    try:
        path = os.path.join(DIRECTORY, "data", "tournaments.json")
        with open(path, "r") as f:
            return json.load(f)
    except Exception as e:
        return {"error": str(e)}

@app.api_route("/{path:path}", methods=["GET", "POST", "PUT", "DELETE"])
async def proxy_catchall(request: Request, path: str):
    if path == "" or path == "legends" or path == "ai" or path == "archive" or path == "gallery":
        path = "index.html"
    
    local_path = os.path.join(DIRECTORY, path)
    
    if os.path.exists(local_path) and not os.path.isdir(local_path):
        return FileResponse(local_path)
    
    if os.path.isdir(local_path):
        index_path = os.path.join(local_path, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)

    raise HTTPException(status_code=404, detail="File not found locally")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
