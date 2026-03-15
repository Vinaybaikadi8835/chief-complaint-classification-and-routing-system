# src/routing.py
"""
Department Routing for Chief Complaint Classification
------------------------------------------------------
Takes multi-label output and determines:
- Primary classification (most clinically relevant label)
- Department to route to
- Priority level

Key Logic:
  Fever / General Checkup / Test etc. are GENERIC labels (symptoms/admin).
  If specific labels exist alongside them, the specific label drives routing.
  Generic labels only route when they appear ALONE.
"""

# ── Labels that are symptoms or admin — never primary if a specific label exists ──
GENERIC_LABELS = {
    "Fever",
    "General Checkup",
    "General Malaise & Systemic",
    "Test",
    "Other",
    "BP Checkup",
    "GRBS Checkup",
    "Dressing",
}

# ── Specific labels ranked by clinical urgency ──────────────────────────────────
SPECIFIC_PRIORITY = {
    # P1 — Emergency
    "RTA": 100,
    "Injury & Trauma": 100,
    "Cardiovascular / Chest Issues": 100,

    # P2 — Urgent specific conditions
    "GIT": 80,
    "URTI (moderate)": 75,
    "Migraine": 70,
    "Giddiness": 70,
    "Gynecological": 70,

    # P3 — Semi-urgent specific conditions
    "Headache": 60,
    "ENT": 60,
    "URTI (other)": 55,
    "Anxiety": 55,
    "Musculoskeletal": 55,
    "Allergy": 55,
    "Tooth Ache": 55,
    "Eyes": 55,
    "Pain (non Traumatic)": 55,
    "Skin & Dermatological": 50,

    # P4 — Mild specific
    "URTI (mild)": 40,
}

# ── Generic label fallback priority (used ONLY when no specific label exists) ──
GENERIC_PRIORITY = {
    "Fever": 50,
    "General Malaise & Systemic": 30,
    "BP Checkup": 20,
    "GRBS Checkup": 20,
    "General Checkup": 15,
    "Dressing": 15,
    "Test": 10,
    "Other": 5,
}

# ── Department routing map ──────────────────────────────────────────────────────
# Format: label -> (department_name, priority_code, icon)
# In routing.py — update these entries in DEPARTMENT dict

DEPARTMENT = {
    # Emergency
    "RTA":                           ("Casualty / Emergency",          "P1", "🚨"),
    "Injury & Trauma":               ("Casualty / Emergency",          "P1", "🚨"),
    "Cardiovascular / Chest Issues": ("Casualty / Emergency",          "P1", "🚨"),

    # Urgent specific
    "GIT":                           ("GIT / Gastroenterology",        "P2", "🩺"),
    "URTI (moderate)":               ("Fever & Infection Clinic",      "P2", "🌡️"),
    "Migraine":                      ("Neurology / Pain Clinic",       "P2", "🧠"),
    "Giddiness":                     ("Neurology / Pain Clinic",       "P2", "🧠"),
    "Gynecological":                 ("Gynaecology & Obstetrics",      "P2", "🩺"),

    # Semi-urgent specific
    "Headache":                      ("Neurology / Pain Clinic",       "P3", "🧠"),
    "ENT":                           ("ENT Clinic",                    "P3", "👂"),
    "URTI (other)":                  ("Fever & Infection Clinic",      "P3", "🌡️"),
    "Anxiety":                       ("Psychiatry / Wellness",         "P3", "🧘"),
    "Musculoskeletal":               ("Orthopaedics / Physiotherapy",  "P3", "🦴"),
    "Allergy":                       ("Allergy & Immunology",          "P3", "🌿"),
    "Tooth Ache":                    ("Dental / Oral Surgery",         "P3", "🦷"),
    "Eyes":                          ("Ophthalmology",                 "P3", "👁️"),
    "Pain (non Traumatic)":          ("Neurology / Pain Clinic",       "P3", "🧠"),
    "Skin & Dermatological":         ("Dermatology",                   "P3", "🧴"),

    # Mild specific
    "URTI (mild)":                   ("Fever & Infection Clinic",      "P4", "🌡️"),

    # Generic fallbacks
    "Fever":                         ("Fever & Infection Clinic",      "P2", "🌡️"),
    "General Malaise & Systemic":    ("General OPD",                   "P4", "🩺"),
    "BP Checkup":                    ("Cardiology",                    "P5", "❤️"),  # ← was Vitals
    "GRBS Checkup":                  ("Vitals & Monitoring Bay",       "P5", "📊"),
    "General Checkup":               ("Vitals & Monitoring Bay",       "P5", "📊"),
    "Dressing":                      ("Procedures / Dressing Room",    "P5", "🩹"),
    "Test":                          ("Vitals & Monitoring Bay",       "P5", "📊"),
    "Other":                         ("General OPD",                   "P6", "📝"),
}

# ── Priority label for display ──────────────────────────────────────────────────
PRIORITY_LABEL = {
    "P1": "Emergency",
    "P2": "Urgent",
    "P3": "Semi-Urgent",
    "P4": "Mild",
    "P5": "Routine",
    "P6": "Overflow",
}

# ── Priority badge color for Streamlit ─────────────────────────────────────────
PRIORITY_COLOR = {
    "P1": "🔴",
    "P2": "🟠",
    "P3": "🟡",
    "P4": "🟢",
    "P5": "🔵",
    "P6": "⚪",
}


def get_primary_and_department(multilabels: list) -> dict:
    """
    Input:  list of predicted labels  e.g. ["Fever", "GIT", "General Checkup"]

    Output: dict with keys:
        primary      — the single most clinically relevant label
        department   — department to route to
        priority     — priority code e.g. "P2"
        priority_label — human readable e.g. "Urgent"
        icon         — emoji icon for the department
        all_labels   — original multi-label list (passed through)
        reason       — short explanation of why this routing was chosen
    """
    if not multilabels:
        return {
            "primary":        "Other",
            "department":     "General OPD (Overflow)",
            "priority":       "P6",
            "priority_label": "Overflow",
            "icon":           "📝",
            "all_labels":     [],
            "reason":         "No labels detected",
        }

    # ── Step 1: Separate specific vs generic labels ─────────────────────────────
    specific = [l for l in multilabels if l not in GENERIC_LABELS]
    generic  = [l for l in multilabels if l in GENERIC_LABELS]

    # ── Step 2: Route on specific labels if any exist ───────────────────────────
    if specific:
        primary = max(specific, key=lambda l: SPECIFIC_PRIORITY.get(l, 0))
        if len(specific) == 1:
            reason = f"Specific condition '{primary}' detected"
        else:
            others = [l for l in specific if l != primary]
            reason = f"'{primary}' is the most urgent among: {', '.join(specific)}"
        if generic:
            reason += f" (alongside: {', '.join(generic)})"

    # ── Step 3: Fallback — only generic labels present ──────────────────────────
    else:
        primary = max(generic, key=lambda l: GENERIC_PRIORITY.get(l, 0))
        reason  = f"No specific condition found — routing on '{primary}' alone"

    # ── Step 4: Look up department ──────────────────────────────────────────────
    dept, priority, icon = DEPARTMENT.get(
        primary, ("General OPD (Overflow)", "P6", "📝")
    )

    return {
        "primary":        primary,
        "department":     dept,
        "priority":       priority,
        "priority_label": PRIORITY_LABEL.get(priority, priority),
        "icon":           icon,
        "all_labels":     multilabels,
        "reason":         reason,
    }


# ── Quick self-test ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    test_cases = [
        ["Fever", "GIT", "General Checkup"],
        ["Fever", "ENT"],
        ["Fever", "Headache", "Anxiety"],
        ["Fever", "Cardiovascular / Chest Issues"],
        ["Fever"],
        ["BP Checkup", "General Checkup"],
        ["RTA", "Injury & Trauma"],
        ["Headache", "Migraine"],
        ["GRBS Checkup"],
        [],
    ]
    for labels in test_cases:
        r = get_primary_and_department(labels)
        print(f"Input: {labels}")
        print(f"  → Primary: {r['primary']}  |  Dept: {r['department']}  |  {r['priority']} {r['priority_label']}")
        print(f"  → Reason:  {r['reason']}")
        print()