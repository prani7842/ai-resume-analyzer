"""Single-page AI Resume Analyzer built with Streamlit, Scikit-learn, PyPDF, python-docx, and Plotly."""

from __future__ import annotations

import plotly.graph_objects as go
import streamlit as st

from analyzer import analyze_resume
from recommendations import build_final_recommendation, generate_suggestions
from resume_parser import ResumeParseError, parse_resume

st.set_page_config(
    page_title="AI Resume Analyzer",
    page_icon="📄",
    layout="wide",
    initial_sidebar_state="collapsed",
)

# Clean SaaS styling on white & light-slate background with blue/purple accents
st.markdown(
    """
    <style>
      .stApp { background-color: #F8FAFC; color: #0F172A; }
      .main .block-container { max-width: 1080px; padding-top: 2rem; padding-bottom: 3rem; }
      .section-card {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 16px;
        padding: 1.5rem 1.75rem;
        margin-bottom: 1.5rem;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      }
      .badge-green {
        display: inline-block;
        background: #ECFDF5;
        color: #065F46;
        border: 1px solid #A7F3D0;
        border-radius: 8px;
        padding: 0.35rem 0.7rem;
        margin: 0.25rem;
        font-size: 0.88rem;
        font-weight: 500;
      }
      .badge-red {
        display: inline-block;
        background: #FEF2F2;
        color: #991B1B;
        border: 1px solid #FECACA;
        border-radius: 8px;
        padding: 0.35rem 0.7rem;
        margin: 0.25rem;
        font-size: 0.88rem;
        font-weight: 500;
      }
      .badge-orange {
        display: inline-block;
        background: #FFF7ED;
        color: #9A3412;
        border: 1px solid #FED7AA;
        border-radius: 8px;
        padding: 0.35rem 0.7rem;
        margin: 0.25rem;
        font-size: 0.88rem;
        font-weight: 500;
      }
      div.stButton > button[kind="primary"] {
        background: linear-gradient(90deg, #2563EB, #6D28D9);
        color: #FFFFFF;
        border: none;
        border-radius: 12px;
        padding: 0.75rem 1.5rem;
        font-weight: 700;
        font-size: 1rem;
      }
      div.stButton > button[kind="primary"]:hover {
        background: linear-gradient(90deg, #1D4ED8, #5B21B6);
      }
    </style>
    """,
    unsafe_allow_html=True,
)


def _init_session_state() -> None:
    """Initialize temporary in-session state cleanly (no DB, cookies, or local storage)."""
    defaults = {
        "uploader_key": 0,
        "jd_text": "",
        "analysis_result": None,
        "suggestions": None,
        "final_rec": None,
        "uploaded_name": None,
        "uploaded_size": None,
        "is_processing": False,
        "error_message": None,
    }
    for key, val in defaults.items():
        if key not in st.session_state:
            st.session_state[key] = val


def _reset_session() -> None:
    """Clear uploaded resume, job description, results, and bump file_uploader widget key."""
    next_key = st.session_state.get("uploader_key", 0) + 1
    for key in list(st.session_state.keys()):
        del st.session_state[key]
    st.session_state["uploader_key"] = next_key
    _init_session_state()


def _format_size(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"


def _build_gauge_chart(score: int, color: str) -> go.Figure:
    fig = go.Figure(
        go.Indicator(
            mode="gauge+number",
            value=score,
            number={"suffix": "/100", "font": {"size": 42, "color": "#0F172A"}},
            gauge={
                "axis": {"range": [0, 100], "tickwidth": 0, "visible": False},
                "bar": {"color": color, "thickness": 0.24},
                "bgcolor": "#E2E8F0",
                "borderwidth": 0,
                "steps": [{"range": [0, 100], "color": "#F1F5F9"}],
            },
        )
    )
    fig.update_layout(
        height=240,
        margin=dict(l=20, r=20, t=20, b=10),
        paper_bgcolor="rgba(0,0,0,0)",
        font={"family": "sans-serif"},
    )
    return fig


def _build_category_chart(category_df) -> go.Figure:
    fig = go.Figure()
    fig.add_trace(
        go.Bar(
            name="Matched",
            y=category_df["Category"],
            x=category_df["Matched"],
            orientation="h",
            marker_color="#16A34A",
        )
    )
    fig.add_trace(
        go.Bar(
            name="Missing",
            y=category_df["Category"],
            x=category_df["Missing"],
            orientation="h",
            marker_color="#EA580C",
        )
    )
    fig.update_layout(
        barmode="stack",
        height=max(240, 44 * len(category_df)),
        margin=dict(l=10, r=15, t=10, b=20),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="left", x=0),
        xaxis=dict(title="Skill Count", dtick=1, gridcolor="#E2E8F0"),
        yaxis=dict(automargin=True),
    )
    return fig


def main() -> None:
    _init_session_state()

    # Header row with Reset Analysis button
    top_left, top_right = st.columns([5, 1])
    with top_left:
        st.title("AI Resume Analyzer")
        st.write(
            "Analyze your resume against any job description and discover how to improve your chances of getting shortlisted."
        )
    with top_right:
        st.write("")
        if st.button("Reset Analysis", use_container_width=True, on_click=_reset_session):
            st.rerun()

    st.divider()

    # Section A & B: Inputs
    col_resume, col_jd = st.columns(2, gap="large")

    with col_resume:
        st.subheader("Upload Your Resume")
        st.caption("Upload your latest resume in PDF or DOCX format.")
        uploaded_file = st.file_uploader(
            "Choose a PDF or DOCX file",
            type=["pdf", "docx"],
            key=f"resume_uploader_{st.session_state['uploader_key']}",
            label_visibility="collapsed",
        )
        if uploaded_file is not None:
            raw_size = len(uploaded_file.getvalue())
            st.info(f"**Uploaded:** {uploaded_file.name}  ·  **Size:** {_format_size(raw_size)}")

    with col_jd:
        st.subheader("Paste Job Description")
        st.caption("Include responsibilities, required skills, qualifications, and experience.")
        jd_input = st.text_area(
            "Job Description",
            key="jd_text",
            height=210,
            placeholder="Paste the complete job description here, including responsibilities, required skills, qualifications, and experience...",
            label_visibility="collapsed",
        )
        st.caption(f"{len(jd_input):,} characters · {len(jd_input.split()):,} words")

    # Analyze Button (centered below both inputs)
    st.write("")
    _, btn_col, _ = st.columns([1.2, 2, 1.2])
    with btn_col:
        analyze_clicked = st.button(
            "ANALYZE RESUME",
            type="primary",
            use_container_width=True,
            disabled=st.session_state["is_processing"],
        )

    st.caption(
        "Temporary session only: uploaded files are processed in memory (with immediate temp-file cleanup) and are not stored in a database, cookies, or browser storage. "
        "Note that closing a browser tab does not guarantee instant server-side garbage collection; use Reset Analysis to clear session data immediately."
    )

    if analyze_clicked:
        st.session_state["error_message"] = None

        if uploaded_file is None:
            st.session_state["error_message"] = "Please upload your resume in PDF or DOCX format before analyzing."
        elif len(jd_input.strip()) < 20:
            st.session_state["error_message"] = "Please paste a complete job description (at least 20 characters) before analyzing."
        else:
            st.session_state["is_processing"] = True
            try:
                with st.status("Analyzing your resume...", expanded=True) as status:
                    st.write("Extracting text from your uploaded document...")
                    raw_bytes = uploaded_file.getvalue()
                    resume_text, file_type = parse_resume(uploaded_file.name, raw_bytes)

                    st.write("Extracting skills and computing TF-IDF cosine similarity...")
                    analysis = analyze_resume(resume_text, jd_input.strip())

                    st.write("Generating personalized improvement suggestions...")
                    suggestions = generate_suggestions(analysis, jd_input.strip())
                    final_rec = build_final_recommendation(analysis)

                    st.session_state["analysis_result"] = analysis
                    st.session_state["suggestions"] = suggestions
                    st.session_state["final_rec"] = final_rec
                    st.session_state["uploaded_name"] = uploaded_file.name
                    st.session_state["uploaded_size"] = len(raw_bytes)
                    st.session_state["file_type"] = file_type
                    status.update(label="Analysis complete", state="complete", expanded=False)
            except ResumeParseError as exc:
                st.session_state["analysis_result"] = None
                st.session_state["error_message"] = str(exc)
            except Exception as exc:
                st.session_state["analysis_result"] = None
                st.session_state["error_message"] = f"Analysis failed unexpectedly: {exc}"
            finally:
                st.session_state["is_processing"] = False

    if st.session_state["error_message"]:
        st.error(st.session_state["error_message"])

    result = st.session_state.get("analysis_result")
    if result:
        st.divider()
        tier = result["tier"]
        breakdown = result["breakdown"]

        # 6. ATS Score
        st.header("ATS Compatibility Score")
        g_col, detail_col = st.columns([1, 1.6], gap="large")
        with g_col:
            st.plotly_chart(_build_gauge_chart(result["ats_score"], tier["color"]), use_container_width=True)
            st.markdown(
                f"<p style='text-align:center;font-weight:700;font-size:1.1rem;color:{tier['color']};margin-top:-12px;'>{tier['label']}</p>",
                unsafe_allow_html=True,
            )
        with detail_col:
            st.write(result["score_explanation"])
            st.progress(breakdown["skills_score"] / 100, text=f"Skills Matching (50% weight): {breakdown['skills_score']}% (+{breakdown['skills_contribution']} pts)")
            st.progress(breakdown["keyword_score"] / 100, text=f"Keyword Coverage & TF-IDF (30% weight): {breakdown['keyword_score']}% (+{breakdown['keywords_contribution']} pts)")
            st.progress(breakdown["experience_score"] / 100, text=f"Experience & Qualifications (20% weight): {breakdown['experience_score']}% (+{breakdown['experience_contribution']} pts)")
            st.caption("Scoring weights are configurable estimates (50% / 30% / 20%) and not the official formula of any commercial ATS vendor.")

        # 7. Matched Skills
        st.header("Skills You Already Have")
        matched = result["matched_skills"]
        if matched:
            badges_html = "".join(f"<span class='badge-green'>✓ {s['name']}</span>" for s in matched)
            st.markdown(badges_html, unsafe_allow_html=True)
        else:
            st.write("No standardized skills from the job description were directly matched in your resume.")

        # 8. Missing Skills
        st.header("Skills You Need to Improve")
        missing = result["missing_skills"]
        if missing:
            miss_badges = "".join(
                f"<span class='{'badge-red' if s['importance'] == 'High' else 'badge-orange'}'>! {s['name']}</span>"
                for s in missing
            )
            st.markdown(miss_badges, unsafe_allow_html=True)
            st.caption("We never assume you possess a skill unless it appears in your resume.")
            for skill in missing:
                with st.expander(f"{skill['name']} — {skill['category']} ({skill['importance']} priority)"):
                    st.write(f"**Why it matters:** {skill['why_it_matters']}")
                    st.write(f"**Suggested learning direction:** {skill['learning_direction']}")
        else:
            st.success("Every standardized skill detected in the job description was found in your resume.")

        # 9. Resume Improvement Suggestions
        st.header("How to Improve Your Resume")
        for idx, item in enumerate(st.session_state["suggestions"], start=1):
            st.markdown(f"**{idx:02d}. {item['category']}** — *{item['priority']} priority*")
            st.write(f"**{item['title']}**")
            st.write(f"- **What to change:** {item['what_to_change']}")
            st.write(f"- **Why:** {item['why']}")
            st.write("")
        st.caption("Honesty note: Do not add false skills, fabricated metrics, or unverified experience.")

        # 10. Job Match Analysis
        st.header("Job Match Analysis")
        m1, m2, m3, m4 = st.columns(4)
        total_skills = len(matched) + len(missing)
        m1.metric("Resume Relevance", f"{round(breakdown['cosine_similarity'] * 100)}%")
        m2.metric("Required Skills Matched", f"{len(matched)}/{total_skills}" if total_skills else "N/A")
        m3.metric("Missing Skills Count", str(len(missing)))
        m4.metric("Extracted Words", f"{result['stats']['word_count']:,}")

        chart_col, obs_col = st.columns([1.2, 1], gap="large")
        with chart_col:
            if not result["category_df"].empty:
                st.plotly_chart(_build_category_chart(result["category_df"]), use_container_width=True)
            else:
                st.info("No categorized skills were extracted from this job description to plot.")
        with obs_col:
            st.subheader("Important Keywords Missing")
            if result["missing_keywords"]:
                st.write(", ".join(result["missing_keywords"][:14]))
            else:
                st.success("All top weighted keywords were matched.")
            st.subheader("Relevant Experience Observations")
            for obs in result["observations"]:
                st.write(f"- {obs}")

        # 11. Final Recommendation
        final_rec = st.session_state["final_rec"]
        st.header("Final Recommendation")
        st.subheader(f"{final_rec['assessment']} — {final_rec['headline']}")
        st.write(final_rec["summary"])
        st.write("**Prioritize before applying:**")
        for step in final_rec["priorities"]:
            st.write(f"- {step}")


if __name__ == "__main__":
    main()
