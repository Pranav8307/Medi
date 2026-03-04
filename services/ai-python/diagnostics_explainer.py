from enum import Enum
from typing import List, Optional

from pydantic import BaseModel


class Severity(str, Enum):
    NORMAL = "normal"
    BORDERLINE = "borderline"
    HIGH = "high"
    CRITICAL = "critical"


class DiagnosticInput(BaseModel):
    test: str
    result: str
    type: str = "lab"  # vital | lab | imaging | genetic | ...
    status: Optional[str] = None
    doctor: Optional[str] = None


class DiagnosticExplanation(BaseModel):
    severity: Severity
    summary: str
    next_steps: List[str]
    risk_tags: List[str] = []


def _lipid_explanation(diag: DiagnosticInput) -> DiagnosticExplanation:
    text = f"{diag.test} {diag.result}".lower()
    severity = Severity.BORDERLINE
    tags: List[str] = ["cardiovascular_risk"]
    summary = "Your lipid profile shows mildly increased cholesterol."
    steps = [
        "Reduce saturated fat and trans fat in your diet.",
        "Increase physical activity (e.g., 30 minutes brisk walking most days).",
        "Repeat lipid profile in 3–6 months or as advised by your doctor.",
    ]

    if "cholesterol" in text:
        # Very rough thresholds based on total cholesterol numbers in the text.
        if " 240" in text or " 250" in text or " 260" in text:
            severity = Severity.HIGH
            summary = (
                "Your cholesterol appears to be higher than recommended, "
                "which increases your risk for heart disease."
            )
            steps.insert(
                0,
                "Discuss starting or adjusting cholesterol-lowering medication with your doctor.",
            )
        elif " 300" in text or " 280" in text:
            severity = Severity.CRITICAL
            summary = (
                "Your cholesterol level looks very high and may significantly increase cardiac risk."
            )
            steps.insert(
                0,
                "Please consult a cardiologist as soon as possible to review treatment options.",
            )

    return DiagnosticExplanation(
        severity=severity, summary=summary, next_steps=steps, risk_tags=tags
    )


def explain_diagnostic(diag: DiagnosticInput) -> DiagnosticExplanation:
    """
    Simple rule-based explainer that can be extended or replaced by an LLM later.
    """
    text = f"{diag.test} {diag.result}".lower()

    # Lipid / cholesterol panel
    if "lipid" in text or "cholesterol" in text or "ldl" in text or "hdl" in text:
        return _lipid_explanation(diag)

    # Generic imaging
    if diag.type == "imaging":
        return DiagnosticExplanation(
            severity=Severity.BORDERLINE,
            summary="Your imaging report does not show an obvious emergency, but follow up with your doctor is important.",
            next_steps=[
                "Review this imaging report with the referring doctor.",
                "Bring any previous imaging for comparison if available.",
            ],
            risk_tags=["needs_clinical_correlation"],
        )

    # Default fallback
    base_summary = (
        f"Your {diag.test} result needs to be reviewed by a qualified clinician."
    )
    if diag.status:
        base_summary += f" The current status is marked as '{diag.status}'."

    return DiagnosticExplanation(
        severity=Severity.BORDERLINE,
        summary=base_summary,
        next_steps=[
            "Discuss these results with your doctor.",
            "Share any symptoms or concerns you have along with this report.",
        ],
        risk_tags=["generic_followup"],
    )


if __name__ == "__main__":
    examples = [
        DiagnosticInput(
            test="Lipid Profile",
            result="Total cholesterol 250 mg/dL, HDL 35 mg/dL",
            type="lab",
            status="abnormal",
        ),
        DiagnosticInput(
            test="Chest X-Ray",
            result="No acute cardiopulmonary abnormality.",
            type="imaging",
            status="normal",
        ),
    ]

    for d in examples:
        print("TEST:", d.test)
        print(explain_diagnostic(d).model_dump())
        print("-" * 40)

