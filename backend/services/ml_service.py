# services/ml_service.py

import sys
import os

sys.path.append(os.path.abspath("../src"))

from preprocessing import clean_text
from labeling import classify_row
from routing import get_primary_and_department


def predict_department(text: str) -> dict:
    """
    Runs full NLP pipeline and returns enriched routing result.

    Returns dict with keys:
        processed_text      — cleaned/normalized text
        multi_labels        — list of all predicted labels
        primary             — most clinically relevant label
        department          — hospital department to route to
        priority            — P1 / P2 / P3 / P4 / P5 / P6
        priority_label      — Emergency / Urgent / Semi-Urgent / Mild / Routine / Overflow
        icon                — emoji for department
        reason              — why this routing was chosen
    """

    # ── Step 1: Preprocess ────────────────────────────────────
    processed = clean_text(text)

    # ── Step 2: Multi-label classify ──────────────────────────
    multi_labels, _ = classify_row(processed)   # ignore old primary

    # ── Step 3: Route to department via routing.py ────────────
    routing = get_primary_and_department(multi_labels)

    return {
        "processed_text"  : processed,
        "multi_labels"    : multi_labels,
        "primary"         : routing["primary"],
        "department"      : routing["department"],
        "priority"        : routing["priority"],
        "priority_label"  : routing["priority_label"],
        "icon"            : routing["icon"],
        "reason"          : routing["reason"],
    }