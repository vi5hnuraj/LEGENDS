# World Cup AI Intelligence Platform (IBM AI Builders Challenge Submission)

An explainable, AI-powered platform for exploring the complete history of the FIFA Men's World Cup (1930–2022).

## The Problem We Are Solving
Sports history is often locked behind static spreadsheets, Wikipedia pages, or unapproachable databases. Fans want to understand the *why* and *how* behind iconic moments, not just the final score. We are solving the lack of interactive, explainable, and context-aware historical sports exploration by transforming raw FIFA World Cup data into an immersive AI-driven intelligence platform.

## Our AI / Technical Approach
We engineered a highly optimized, decoupled architecture powered exclusively by **IBM watsonx.ai** and the **IBM Granite Instruct** model:
- **Global Context Engine**: Instead of generic chatbots, users select a historical match, locking its context (Year, Stage, Teams) into the application state.
- **Task-Specific AI Modules**: The platform routes user requests to 7 specialized AI endpoints (e.g., Match Summarizer, Tactical Intelligence, What-If Simulator) that leverage strict prompt engineering to force Granite into generating highly structured JSON insights.
- **Explainability First**: Every AI interaction natively parses the Granite JSON to expose the underlying workflow, knowledge sources, confidence level, and reasoning, proving *how* the AI arrived at its conclusion without hallucinations.

## Why Our Solution Matters in the Context of the FIFA World Cup
The FIFA World Cup is the most watched sporting event in the world, with nearly a century of rich tactical evolution and dramatic history. Our solution matters because it democratizes access to this history, allowing new fans to seamlessly learn the game (via the "Teach Me" module) and hardcore analysts to deeply explore pivotal tactical shifts (via the "Explain This Moment" timeline) using cutting-edge IBM AI.

---
## System Architecture

The platform uses a decoupled frontend/backend architecture:
- **Frontend**: Vanilla HTML/JS with a highly polished CSS design system.
- **Backend**: FastAPI (Python) serving a custom API layer.
- **AI Orchestration**: Custom Semantic Router.
- **LLM**: IBM Granite (via watsonx).

## Data Pipeline & Dual-Dataset Strategy

We employ a robust dual-dataset architecture to cover the entire history of the World Cup while enabling deep analysis where data permits:
- **Tier 1 (Base Dataset)**: An imported historical dataset containing every single World Cup match (964 matches) from 1930 to 2022. This provides the factual foundation (teams, scores, venues, stages).
- **Tier 2 (Advanced Dataset)**: For recent tournaments (2018–2022), we ingest StatsBomb Open Data to unlock detailed event timelines and precise tactical mapping.

## RAG Pipeline
The platform uses a Retrieval-Augmented Generation (RAG) pipeline to ground AI responses in factual football concepts. During offline data preparation, we use **Docling** to parse local knowledge documents (`/docs`) into our vector store. At runtime, we use a local HuggingFace embedding model (`all-MiniLM-L6-v2`) for fast semantic retrieval, while **IBM Granite** exclusively powers all complex reasoning and AI generation.

## Global Context Engine
Instead of generic conversational routing, the platform uses a **Global Context Engine**. When a user selects a match from the Archive grid, the state (Year, Stage, Teams, Tier) is locked into the frontend `AppState`.

Every AI module (e.g., Explain This Moment, Tactical Board) operates against this Global Context. When an AI feature is invoked, the context is sent to the backend, where a Semantic Router directs the payload to highly optimized, task-specific prompt templates for IBM Granite.

## Explainability Framework
Explainability is a core pillar. All AI-generated outputs on the platform feature an **AI Explainability** button, exposing:
- The specific workflow triggered.
- The knowledge sources accessed.
- The system's confidence level.
- The underlying reasoning and assumptions made by the model.
