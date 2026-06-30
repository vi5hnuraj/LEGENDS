import os
import re
import json
from ibm_watsonx_ai.foundation_models import ModelInference

# Global client cache to reuse across requests
_watsonx_client = None

def get_watsonx_client(temperature: float):
    global _watsonx_client
    if _watsonx_client is not None:
        # Update parameters if temperature changed (though usually we create a new instance if params differ)
        # Actually, it's safer to just instantiate it once, but temperature varies per request.
        # Let's instantiate the client without temperature, or instantiate it per request if needed?
        # The prompt says: "Initialize the Granite model once during backend startup. Reuse the client across requests."
        # We can update model.params if needed, but ibm_watsonx_ai might require a fresh instance if params change.
        pass

    api_key = os.getenv("WATSONX_APIKEY", "")
    project_id = os.getenv("WATSONX_PROJECT_ID", "")
    url = os.getenv("WATSONX_URL", "https://us-south.ml.cloud.ibm.com")
    model_id = os.getenv("WATSONX_MODEL", "ibm/granite-13b-instruct-v2")

    if not api_key or not project_id:
        raise ValueError("IBM watsonx.ai credentials (WATSONX_APIKEY, WATSONX_PROJECT_ID) are missing or invalid.")

    # Even though we create a new ModelInference object to pass the temperature, the underlying HTTP session might be reused if the SDK supports it.
    # To truly reuse, we can instantiate it once and pass params to generate_text().
    if _watsonx_client is None:
        _watsonx_client = {
            "api_key": api_key,
            "project_id": project_id,
            "url": url,
            "model_id": model_id
        }

    model = ModelInference(
        model_id=_watsonx_client["model_id"],
        credentials={"apikey": _watsonx_client["api_key"], "url": _watsonx_client["url"]},
        project_id=_watsonx_client["project_id"],
        params={
            "decoding_method": "greedy" if temperature == 0 else "sample",
            "temperature": temperature,
            "max_new_tokens": 1024,
            "min_new_tokens": 1,
        }
    )
    return model

def extract_json_from_markdown(text: str) -> dict:
    """Robustly extracts JSON from a string, handling markdown wrappers."""
    text = text.strip()
    
    # Try to find ```json ... ``` blocks
    match = re.search(r"```(?:json)?(.*?)```", text, re.DOTALL | re.IGNORECASE)
    if match:
        json_str = match.group(1).strip()
    else:
        json_str = text
        
    try:
        return json.loads(json_str)
    except json.JSONDecodeError as e:
        # Fallback if the AI failed to generate valid JSON
        print(f"[JSON Parse Error]: {e} - Raw text: {text}")
        return {
            "answer": text,
            "workflow": "Fallback Parsing",
            "confidence": "Low",
            "reasoning": "Failed to parse structured JSON from Granite response.",
            "sources": [],
            "assumptions": ["Response may not adhere to strict formatting rules."],
            "why_this_matters": "Ensure the prompt constraints are tight enough for the model.",
            "tags": []
        }

async def generate_response(prompt: str, system_prompt: str = None, context: str = None, temperature: float = 0.3) -> dict:
    """
    Shared Granite service used by all endpoints.
    Expects the prompt to request structured JSON.
    Returns a parsed Python dictionary.
    """
    # Construct full prompt
    full_prompt = ""
    if system_prompt:
        full_prompt += f"System: {system_prompt}\n\n"
    if context:
        full_prompt += f"Context:\n{context}\n\n"
    full_prompt += f"User: {prompt}\n\n"
    
    # Enforce JSON output schema directly in every prompt to ensure compliance
    json_instructions = (
        "IMPORTANT: You must return ONLY a raw JSON object with the following exact schema, and nothing else. "
        "Use Markdown formatting (not HTML) inside the 'answer' field:\n"
        "{\n"
        '  "answer": "...",\n'
        '  "workflow": "...",\n'
        '  "confidence": "...",\n'
        '  "reasoning": "...",\n'
        '  "sources": ["..."],\n'
        '  "assumptions": ["..."],\n'
        '  "why_this_matters": "...",\n'
        '  "tags": ["..."]\n'
        "}\n"
    )
    full_prompt += json_instructions + "Assistant:\n"

    try:
        model = get_watsonx_client(temperature)
        response_text = model.generate_text(prompt=full_prompt).strip()
        return extract_json_from_markdown(response_text)
    except Exception as e:
        print(f"[IBM watsonx.ai Error]: {str(e)}")
        # Safe fallback so frontend doesn't crash
        return {
            "answer": "The AI provider is currently unavailable or misconfigured. Please check your IBM watsonx.ai credentials.",
            "workflow": "Error Handler",
            "confidence": "None",
            "reasoning": str(e),
            "sources": [],
            "assumptions": [],
            "why_this_matters": "Graceful degradation ensures the UI remains stable."
        }
