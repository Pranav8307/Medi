from fastapi import FastAPI
from pydantic import BaseModel

from triage_engine import TriageResult, triage_text
from diagnostics_explainer import DiagnosticInput, DiagnosticExplanation, explain_diagnostic
from voice_intent_engine import interpret_voice_command


class TriageRequest(BaseModel):
    text: str


class VoiceIntentRequest(BaseModel):
    text: str
    session_id: str


app = FastAPI(
    title="MediVerse AI Prototypes",
    description="Python microservice for triage and diagnostics explanation.",
    version="0.1.0",
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "ai-python"}


@app.post("/triage", response_model=TriageResult)
def triage(req: TriageRequest) -> TriageResult:
    """
    Given free text (chat message or transcript), return triage decision.
    """
    return triage_text(req.text)


@app.post("/diagnostics/explain", response_model=DiagnosticExplanation)
def explain(diag: DiagnosticInput) -> DiagnosticExplanation:
    """
    Given a diagnostic record, return severity + explanation + next steps.
    """
    return explain_diagnostic(diag)


@app.post("/voice/interpret")
def voice_interpret(req: VoiceIntentRequest) -> dict:
    """
    Classify a spoken command into structured intent + entities.
    Includes dialogue-state-based clarification logic and confirmation prompts.
    """
    return interpret_voice_command(req.text, req.session_id)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("service:app", host="0.0.0.0", port=8000, reload=True)

