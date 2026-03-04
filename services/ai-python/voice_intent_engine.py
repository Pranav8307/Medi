from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple


INTENTS = {
    "BOOK_APPOINTMENT",
    "CANCEL_APPOINTMENT",
    "RESCHEDULE_APPOINTMENT",
    "VIEW_APPOINTMENTS",
    "ASK_HEALTH_QUESTION",
    "NAVIGATE_SCREEN",
}

SESSION_STATE: Dict[str, Dict] = {}

SCREEN_KEYWORDS = {
    "appointments": "Appointments",
    "appointment": "Appointments",
    "prescriptions": "Prescriptions",
    "prescription": "Prescriptions",
    "diagnostics": "Diagnostics",
    "diagnostic": "Diagnostics",
    "home": "Home",
    "dashboard": "Home",
    "profile": "Profile",
    "history": "History",
    "find doctor": "FindDoctor",
    "doctor": "FindDoctor",
    "analytics": "Analytics",
    "ai": "AI",
    "assistant": "AI",
    "video": "VideoConsult",
}

DOCTOR_OPTIONS = [
    "Dr Fresh Smile",
    "Dr Sparkle",
    "Dr Heart Wise",
    "Dr Bone Care",
]

DAY_TO_INT = {
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}

SPECIALTY_KEYWORDS = {
    "dental": "Dentist",
    "dentist": "Dentist",
    "cardio": "Cardiologist",
    "cardiology": "Cardiologist",
    "heart": "Cardiologist",
    "ortho": "Orthopedic",
    "orthopedic": "Orthopedic",
    "bone": "Orthopedic",
    "skin": "Dermatologist",
    "derma": "Dermatologist",
    "eye": "Ophthalmologist",
    "ent": "ENT",
    "child": "Pediatrician",
    "pediatric": "Pediatrician",
    "general": "General Physician",
}


@dataclass
class IntentResult:
    intent: str
    confidence: float


def _clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip())


def _detect_doctor(text: str) -> Optional[str]:
    match = re.search(r"(?:dr\.?\s+)([a-z][a-z\s]{1,40})", text, re.IGNORECASE)
    if not match:
        return None
    doctor_name = " ".join(part.capitalize() for part in match.group(1).strip().split())
    return f"Dr {doctor_name}"


def _next_weekday(target_weekday: int) -> datetime:
    today = datetime.now()
    days_ahead = (target_weekday - today.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    return today + timedelta(days=days_ahead)


def _extract_dates(text: str) -> List[str]:
    dates: List[Tuple[int, str]] = []

    for match in re.finditer(r"\b(\d{4}-\d{2}-\d{2})\b", text):
        dates.append((match.start(), match.group(1)))

    lowered = text.lower()
    if "today" in lowered:
        dates.append((lowered.index("today"), datetime.now().strftime("%Y-%m-%d")))
    if "tomorrow" in lowered:
        dates.append((lowered.index("tomorrow"), (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")))

    for day_name, weekday in DAY_TO_INT.items():
        idx = lowered.find(day_name)
        if idx != -1:
            dates.append((idx, _next_weekday(weekday).strftime("%Y-%m-%d")))

    dates.sort(key=lambda item: item[0])
    return [item[1] for item in dates]


def _extract_time(text: str) -> Optional[str]:
    match = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b", text, re.IGNORECASE)
    if not match:
        return None

    hour = int(match.group(1))
    minute = int(match.group(2) or 0)
    am_pm = (match.group(3) or "").lower()

    if am_pm == "pm" and hour < 12:
        hour += 12
    if am_pm == "am" and hour == 12:
        hour = 0

    if hour > 23 or minute > 59:
        return None

    return f"{hour:02d}:{minute:02d}"


def _extract_consultation_type(text: str) -> Optional[str]:
    lowered = text.lower()
    if "video" in lowered:
        return "Video Call"
    if "audio" in lowered or "voice" in lowered:
        return "Audio Call"
    if "in person" in lowered or "clinic" in lowered:
        return "In-Person"
    return None


def _extract_screen(text: str) -> Optional[str]:
    lowered = text.lower()
    for phrase, screen in SCREEN_KEYWORDS.items():
        if phrase in lowered:
            return screen
    return None


def _extract_specialty(text: str) -> Optional[str]:
    lowered = text.lower()
    for key, value in SPECIALTY_KEYWORDS.items():
        if re.search(rf"\b{re.escape(key)}\b", lowered):
            return value
    return None


def _classify_intent(text: str) -> IntentResult:
    lowered = text.lower()

    booking_signals = [
        "appointment",
        "book",
        "schedule",
        "reschedule",
        "cancel",
        "tomorrow",
        "today",
        "next appointment",
        "morning",
        "evening",
        "afternoon",
    ]
    has_specialty = _extract_specialty(lowered) is not None
    has_time_hint = re.search(r"\b\d{1,2}(?::\d{2})?\s*(am|pm)\b", lowered) is not None
    has_booking_signal = any(signal in lowered for signal in booking_signals) or has_time_hint

    if has_specialty and any(word in lowered for word in ["for", "appointment", "book", "schedule", "tomorrow", "today", "evening", "morning"]):
        return IntentResult("BOOK_APPOINTMENT", 0.9)

    if has_specialty and stateful_follow_up_hint(lowered):
        return IntentResult("BOOK_APPOINTMENT", 0.84)

    if any(word in lowered for word in ["cancel", "drop appointment", "remove appointment"]):
        return IntentResult("CANCEL_APPOINTMENT", 0.92)

    if any(word in lowered for word in ["reschedule", "move appointment", "change appointment", "postpone"]):
        return IntentResult("RESCHEDULE_APPOINTMENT", 0.91)

    if any(word in lowered for word in ["book", "schedule appointment", "new appointment", "book appointment"]):
        return IntentResult("BOOK_APPOINTMENT", 0.9)

    if any(word in lowered for word in ["show appointments", "view appointments", "my appointments", "list appointments"]):
        return IntentResult("VIEW_APPOINTMENTS", 0.89)

    if any(word in lowered for word in ["go to", "open", "navigate", "take me to", "show screen"]):
        screen = _extract_screen(lowered)
        if screen:
            return IntentResult("NAVIGATE_SCREEN", 0.87)

    if has_booking_signal and has_specialty:
        return IntentResult("BOOK_APPOINTMENT", 0.82)

    health_keywords = [
        "pain",
        "fever",
        "cough",
        "headache",
        "chest",
        "breath",
        "dizzy",
        "blood pressure",
        "sugar",
        "diagnosis",
        "symptom",
        "medicine",
    ]
    if any(word in lowered for word in health_keywords):
        return IntentResult("ASK_HEALTH_QUESTION", 0.84)

    return IntentResult("ASK_HEALTH_QUESTION", 0.62)


def _extract_entities(text: str, intent: str) -> Dict:
    entities: Dict = {}
    clean = _clean_text(text)

    doctor = _detect_doctor(clean)
    if doctor:
        entities["doctor"] = doctor
    elif re.search(r"\b(any|anyone|available|whoever)\b", clean, re.IGNORECASE):
        entities["doctor"] = "Any available doctor"

    dates = _extract_dates(clean)
    if dates:
        entities["date"] = dates[0]
        if intent == "RESCHEDULE_APPOINTMENT" and len(dates) > 1:
            entities["new_date"] = dates[-1]

    time_value = _extract_time(clean)
    if time_value:
        entities["time"] = time_value

    consultation_type = _extract_consultation_type(clean)
    if consultation_type:
        entities["consultation_type"] = consultation_type

    specialty = _extract_specialty(clean)
    if specialty:
        entities["specialty"] = specialty

    screen = _extract_screen(clean)
    if screen:
        entities["screen"] = screen

    if intent == "ASK_HEALTH_QUESTION":
        entities["question"] = clean

    if re.search(r"\bnext\s+appointment\b", clean, re.IGNORECASE):
        entities["target"] = "next"

    if intent == "BOOK_APPOINTMENT" and entities.get("date"):
        datetime_text = entities["date"]
        if entities.get("time"):
            datetime_text = f"{datetime_text}T{entities['time']}"
        entities["datetime"] = datetime_text

    return entities


def _missing_entities(intent: str, entities: Dict) -> List[str]:
    missing: List[str] = []

    if intent == "BOOK_APPOINTMENT":
        if not entities.get("doctor") and not entities.get("specialty"):
            missing.append("doctor")
        if not entities.get("date"):
            missing.append("date")
    elif intent == "CANCEL_APPOINTMENT":
        if entities.get("target") != "next" and not entities.get("doctor") and not entities.get("date"):
            missing.append("doctor_or_date")
    elif intent == "RESCHEDULE_APPOINTMENT":
        if entities.get("target") != "next" and not entities.get("doctor") and not entities.get("date"):
            missing.append("doctor_or_date")
        if not entities.get("new_date"):
            missing.append("new_date")
    elif intent == "NAVIGATE_SCREEN":
        if not entities.get("screen"):
            missing.append("screen")

    return missing


def _clarification_for_missing(intent: str, missing: List[str]) -> str:
    if "doctor_or_date" in missing:
        return "Please tell me either the doctor name or appointment date so I can identify the appointment."
    if "doctor" in missing:
        options = ", ".join(DOCTOR_OPTIONS)
        return f"Which doctor should I use for this appointment request? You can say: {options}, or say 'any available doctor'."
    if "date" in missing:
        return "What date should I use? You can say something like 2026-03-10 or tomorrow."
    if "new_date" in missing:
        return "What is the new date for rescheduling?"
    if "screen" in missing:
        return "Which screen do you want to open?"
    return "I need a little more detail to continue."


def _confirmation_message(intent: str, entities: Dict) -> str:
    if intent == "CANCEL_APPOINTMENT":
        doctor = entities.get("doctor", "the selected doctor")
        date = entities.get("date", "the selected date")
        return f"Are you sure you want to cancel your appointment with {doctor} on {date}?"

    if intent == "RESCHEDULE_APPOINTMENT":
        doctor = entities.get("doctor", "the selected doctor")
        old_date = entities.get("date", "the selected date")
        new_date = entities.get("new_date", "the new date")
        return f"Do you want to reschedule your appointment with {doctor} from {old_date} to {new_date}?"

    if intent == "BOOK_APPOINTMENT":
        doctor = entities.get("doctor") or entities.get("specialty") or "the selected doctor"
        datetime_text = entities.get("datetime", entities.get("date", "the selected date"))
        return f"Should I book an appointment with {doctor} for {datetime_text}?"

    return "Please confirm this action before I proceed."


def _build_response(
    *,
    response_type: str,
    message: str,
    intent: str,
    entities: Dict,
    confidence: float,
    requires_confirmation: bool,
) -> Dict:
    return {
        "type": response_type,
        "message": message,
        "action_payload": {
            "intent": intent,
            "entities": entities,
        },
        "confidence": round(confidence, 3),
        "requires_confirmation": requires_confirmation,
    }


def interpret_voice_command(text: str, session_id: str) -> Dict:
    clean = _clean_text(text)
    if not clean:
        return {
            "type": "ERROR",
            "message": "Voice text is empty.",
            "action_payload": None,
            "confidence": 0,
            "requires_confirmation": False,
        }

    state = SESSION_STATE.get(session_id)

    if state and state.get("awaiting_entities"):
        intent = state["intent"]
        override_intent_result = _classify_intent(clean)

        if override_intent_result.intent != intent and override_intent_result.confidence >= 0.8:
            SESSION_STATE.pop(session_id, None)
            intent = override_intent_result.intent
            entities = _extract_entities(clean, intent)
            missing = _missing_entities(intent, entities)

            if missing:
                SESSION_STATE[session_id] = {
                    "intent": intent,
                    "entities": entities,
                    "awaiting_entities": missing,
                }
                return _build_response(
                    response_type="CLARIFICATION_REQUIRED",
                    message=_clarification_for_missing(intent, missing),
                    intent=intent,
                    entities=entities,
                    confidence=override_intent_result.confidence,
                    requires_confirmation=False,
                )

            requires_confirmation = intent in {
                "BOOK_APPOINTMENT",
                "CANCEL_APPOINTMENT",
                "RESCHEDULE_APPOINTMENT",
            }

            response_type = "CONFIRMATION_REQUIRED" if requires_confirmation else "ACTION_READY"
            message = _confirmation_message(intent, entities) if requires_confirmation else "Command understood and ready."

            return _build_response(
                response_type=response_type,
                message=message,
                intent=intent,
                entities=entities,
                confidence=override_intent_result.confidence,
                requires_confirmation=requires_confirmation,
            )

        current_entities = dict(state.get("entities", {}))
        extracted = _extract_entities(clean, intent)
        current_entities.update(extracted)

        lowered = clean.lower()
        if lowered in {"yes", "no", "modify", "change"}:
            return _build_response(
                response_type="CLARIFICATION_REQUIRED",
                message="I still need details before confirmation. Please provide the missing details first.",
                intent=intent,
                entities=current_entities,
                confidence=0.72,
                requires_confirmation=False,
            )

        missing = _missing_entities(intent, current_entities)
        if missing:
            SESSION_STATE[session_id] = {
                "intent": intent,
                "entities": current_entities,
                "awaiting_entities": missing,
            }
            return _build_response(
                response_type="CLARIFICATION_REQUIRED",
                message=_clarification_for_missing(intent, missing),
                intent=intent,
                entities=current_entities,
                confidence=0.75,
                requires_confirmation=False,
            )

        SESSION_STATE.pop(session_id, None)
        requires_confirmation = intent in {
            "BOOK_APPOINTMENT",
            "CANCEL_APPOINTMENT",
            "RESCHEDULE_APPOINTMENT",
        }

        response_type = "CONFIRMATION_REQUIRED" if requires_confirmation else "ACTION_READY"
        message = _confirmation_message(intent, current_entities) if requires_confirmation else "Command ready to execute."

        return _build_response(
            response_type=response_type,
            message=message,
            intent=intent,
            entities=current_entities,
            confidence=0.86,
            requires_confirmation=requires_confirmation,
        )

    intent_result = _classify_intent(clean)
    intent = intent_result.intent
    entities = _extract_entities(clean, intent)
    missing = _missing_entities(intent, entities)

    if missing:
        SESSION_STATE[session_id] = {
            "intent": intent,
            "entities": entities,
            "awaiting_entities": missing,
        }

        return _build_response(
            response_type="CLARIFICATION_REQUIRED",
            message=_clarification_for_missing(intent, missing),
            intent=intent,
            entities=entities,
            confidence=intent_result.confidence,
            requires_confirmation=False,
        )

    requires_confirmation = intent in {
        "BOOK_APPOINTMENT",
        "CANCEL_APPOINTMENT",
        "RESCHEDULE_APPOINTMENT",
    }

    response_type = "CONFIRMATION_REQUIRED" if requires_confirmation else "ACTION_READY"
    message = _confirmation_message(intent, entities) if requires_confirmation else "Command understood and ready."

    return _build_response(
        response_type=response_type,
        message=message,
        intent=intent,
        entities=entities,
        confidence=intent_result.confidence,
        requires_confirmation=requires_confirmation,
    )


def stateful_follow_up_hint(lowered_text: str) -> bool:
    return (
        re.search(r"\b(for\s+)?(evening|morning|afternoon|tomorrow|today)\b", lowered_text) is not None
        or re.search(r"\b\d{1,2}(?::\d{2})?\s*(am|pm)\b", lowered_text) is not None
    )
