import os
import glob
from docling.document_converter import DocumentConverter
from langchain_chroma import Chroma
from langchain_community.embeddings.sentence_transformer import SentenceTransformerEmbeddings
from langchain_core.documents import Document
import json
import urllib.request

def run_ingestion():
    # 1. Initialize Docling converter
    converter = DocumentConverter()
    
    # 2. Setup Vector Store
    # Using a lightweight local embedding model for the RAG pipeline
    embedding_function = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")
    persist_directory = "./data/chroma_db"
    
    vectorstore = Chroma(
        collection_name="football_intelligence",
        embedding_function=embedding_function,
        persist_directory=persist_directory
    )
    
    # 3. Process files in knowledge_base
    base_dir = "./data/knowledge_base"
    documents = []
    
    # Iterate through all markdown files
    for filepath in glob.glob(f"{base_dir}/**/*.md", recursive=True):
        print(f"Ingesting {filepath}...")
        try:
            # Docling parses the document cleanly
            result = converter.convert(filepath)
            content = result.document.export_to_markdown()
            
            # Simple chunking for demonstration (in production, use LangChain's RecursiveCharacterTextSplitter)
            # We treat each file as a single document here if it's small enough
            category = os.path.basename(os.path.dirname(filepath))
            doc = Document(
                page_content=content,
                metadata={"source": filepath, "category": category, "type": "verified_fact"}
            )
            documents.append(doc)
        except Exception as e:
            print(f"Error processing {filepath}: {e}")

    # 4. Ingest StatsBomb Data (Example for 1974 World Cup Final - Netherlands vs West Germany)
    # URL to a specific match's events in StatsBomb Open Data (using Match ID 3750201 for a sample world cup match)
    # Using 1974 Final match id (which is available in statsbomb open data: 8658)
    statsbomb_url = "https://raw.githubusercontent.com/statsbomb/open-data/master/data/events/8658.json"
    print(f"Ingesting StatsBomb Data from {statsbomb_url}...")
    try:
        req = urllib.request.Request(statsbomb_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as response:
            events = json.loads(response.read().decode('utf-8'))
            
            # Extract key tactical events (e.g., goals, assists, high pressure)
            tactical_summary = f"StatsBomb Tactical Analysis for 1974 World Cup Final (West Germany vs Netherlands).\nTotal Events: {len(events)}\n"
            goals = [e for e in events if e.get('type', {}).get('name') == 'Shot' and e.get('shot', {}).get('outcome', {}).get('name') == 'Goal']
            
            for goal in goals:
                player = goal.get('player', {}).get('name', 'Unknown Player')
                minute = goal.get('minute', 0)
                tactical_summary += f"- Goal scored by {player} in minute {minute}.\n"
                
            doc = Document(
                page_content=tactical_summary,
                metadata={"source": "StatsBomb Open Data", "category": "reports_statsbomb", "type": "data_insight"}
            )
            documents.append(doc)
    except Exception as e:
        print(f"Error fetching StatsBomb data: {e}")
            
    # 5. Ingest into ChromaDB
    if documents:
        print(f"Adding {len(documents)} documents to vector store...")
        vectorstore.add_documents(documents)
        print("Ingestion complete!")
    else:
        print("No documents found to ingest.")

if __name__ == "__main__":
    run_ingestion()
