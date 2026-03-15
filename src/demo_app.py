# src/demo_app.py
"""
Streamlit Demo App for Chief Complaint Classification
----------------------------------------------------
Input: free-text chief complaint
Output: multi-label classification, primary classification, routed department
"""

import streamlit as st
from preprocessing import clean_text
from labeling import classify_row
from routing import get_primary_and_department, PRIORITY_COLOR

st.set_page_config(page_title="Chief Complaint Classification", page_icon="🏥", layout="centered")
st.title("🏥 Chief Complaint Classification")

# ── User input ──────────────────────────────────────────────────────────────────
complaint = st.text_area(
    "Enter Chief Complaint:",
    height=120,
    placeholder="e.g., I have been having loose stools and high fever since yesterday..."
)

if st.button("Classify", type="primary"):
    if complaint.strip():
        with st.spinner("Processing..."):

            # ── Step 1: Preprocess ─────────────────────────────────────────────
            processed = clean_text(complaint)

            st.subheader("Processed Text")
            st.write(processed)

            # ── Step 2: Multi-label classify ───────────────────────────────────
            multi_labels, _ = classify_row(processed)   # ignore old primary

            st.subheader("Multi-Label Classification")
            if multi_labels:
                st.write(", ".join(multi_labels))
            else:
                st.write("None detected")

            # ── Step 3: Route to department ────────────────────────────────────
            result = get_primary_and_department(multi_labels)

            st.subheader("Primary Classification")
            st.write(f"**{result['primary']}**")

            st.subheader("Routed Department")

            # Priority badge + department name
            priority_dot = PRIORITY_COLOR.get(result['priority'], "⚪")
            st.success(
                f"{result['icon']}  **{result['department']}**"
            )

            col1, col2 = st.columns(2)
            with col1:
                st.metric(
                    label="Priority",
                    value=f"{result['priority']} — {result['priority_label']}"
                )
            with col2:
                st.metric(
                    label="Priority Level",
                    value=f"{priority_dot} {result['priority_label']}"
                )

            # Routing reason — helps doctors/staff understand why
            st.caption(f"📋 Routing reason: {result['reason']}")

    else:
        st.error("Please enter a complaint.")