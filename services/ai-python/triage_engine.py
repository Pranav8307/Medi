from enum import Enum
from typing import List

from pydantic import BaseModel, Field


class Action(str, Enum):
    EMERGENCY = "emergency"
    BOOK_APPOINTMENT = "book_appointment"
    FIND_DOCTOR = "find_doctor"
    HEALTH_ADVICE = "health_advice"
    CONVERSATION = "conversation"


class TriageResult(BaseModel):
    action: Action
    urgency: float = Field(ge=0.0, le=1.0)
    symptoms: List[str] = []
    notes: str = ""


EMERGENCY_KEYWORDS = [
    "chest pain",
    "heart attack",
    "stroke",
    "difficulty breathing",
    "shortness of breath",
    "can't breathe",
    "cant breathe",
    "cannot breathe",
    "unconscious",
    "severe bleeding",
    "heavy bleeding",
]

APPOINTMENT_KEYWORDS = [
    "appointment",
    "schedule",
    "book",
    "see doctor",
    "consult a doctor",
    "consultation",
]

FIND_DOCTOR_KEYWORDS = [
    "find doctor",
    "need a doctor",
    "recommend a doctor",
    "specialist",
    "good cardiologist",
    "good neurologist",
    "dentist",
    "dermatologist",
    "psychiatrist",
    "therapist",
]

MEDICATION_KEYWORDS = [
    "medicine",
    "medication",
    "prescription",
    "pharmacy",
    "refill",
    "tablets",
    "pills",
]

SYMPTOM_KEYWORDS = {
    "fever": "fever",
    "cough": "cough",
    "cold": "cold",
    "flu": "flu",
    "nausea": "nausea",
    "vomiting": "vomiting",
    "dizziness": "dizziness",
    "headache": "headache",
    "chest pain": "chest_pain",
    "shortness of breath": "breathing_difficulty",
}


def _extract_symptoms(text: str) -> List[str]:
    text = text.lower()
    present: List[str] = []
    for phrase, code in SYMPTOM_KEYWORDS.items():
        if phrase in text:
            present.append(code)
    return sorted(set(present))


def triage_text(text: str) -> TriageResult:
    """
    Pure Python triage logic.
    Input: free text (chat or transcript)
    Output: structured decision for the app.
    """
    t = (text or "").strip().lower()

    if not t:
        return TriageResult(
            action=Action.CONVERSATION,
            urgency=0.1,
            symptoms=[],
            notes="Empty input",
        )

    # Hard emergency detection
    if any(kw in t for kw in EMERGENCY_KEYWORDS):
        return TriageResult(
            action=Action.EMERGENCY,
            urgency=0.98,
            symptoms=_extract_symptoms(t),
            notes="Matched emergency keywords",
        )

    # Appointment intent
    if any(kw in t for kw in APPOINTMENT_KEYWORDS):
        urgency = 0.6
        if any(word in t for word in ["today", "tonight", "now", "immediately"]):
            urgency = 0.75
        elif "tomorrow" in t:
            urgency = 0.7

        return TriageResult(
            action=Action.BOOK_APPOINTMENT,
            urgency=urgency,
            symptoms=_extract_symptoms(t),
            notes="User mentioned booking/scheduling",
        )

    # Find doctor intent
    if any(kw in t for kw in FIND_DOCTOR_KEYWORDS):
        return TriageResult(
            action=Action.FIND_DOCTOR,
            urgency=0.5,
            symptoms=_extract_symptoms(t),
            notes="User is asking to find a doctor/specialist",
        )

    # Medication / prescription questions → health advice
    if any(kw in t for kw in MEDICATION_KEYWORDS):
        return TriageResult(
            action=Action.HEALTH_ADVICE,
            urgency=0.4,
            symptoms=_extract_symptoms(t),
            notes="User asking about medicines/prescription",
        )

    # Symptoms only → health advice
    symptoms = _extract_symptoms(t)
    if symptoms:
        return TriageResult(
            action=Action.HEALTH_ADVICE,
            urgency=0.45,
            symptoms=symptoms,
            notes="Symptoms detected but no explicit intent",
        )

    # Default: general conversation
    return TriageResult(
        action=Action.CONVERSATION,
        urgency=0.3,
        symptoms=[],
        notes="General conversation",
    )


if __name__ == "__main__":
    tests = [
        "I have chest pain and can't breathe properly",
        "Can you book an appointment with a cardiologist tomorrow?",
        "I need a good dentist in Mumbai",
        "What medicine should I take for a cold and fever?",
        "Hi, I just want to know more about MediVerse",
    ]
    for t in tests:
        print("TEXT:", t)
        print(triage_text(t).model_dump())
        print("-" * 40)

