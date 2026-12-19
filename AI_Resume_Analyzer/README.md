# AI Resume Analyzer

A single-page **AI Resume Analyzer** that compares a PDF or DOCX resume against any job description using NLP, TF-IDF vectorization, cosine similarity, boundary-aware skill extraction, and transparent ATS compatibility scoring.

> **Two runtimes included in this workspace:**
> - **Interactive Web App (root workspace):** React + TypeScript + Express (`npm run dev` on port 3000) with real in-memory PDF/DOCX extraction (`unpdf` + `mammoth`), real TF-IDF + cosine similarity, Recharts visuals, and session-only state.
> - **Python + Streamlit Edition (`AI_Resume_Analyzer/`):** Ready to run locally in VS Code with `pypdf`, `python-docx`, `scikit-learn`, `pandas`, `numpy`, `plotly`, and `streamlit`.

---

## Project Structure (Python / Streamlit)

```text
AI_Resume_Analyzer/
├── app.py               # Single-page Streamlit UI & session management
├── requirements.txt     # Python dependencies
├── resume_parser.py     # PDF & DOCX validation, extraction, and temp-file cleanup
├── analyzer.py          # TF-IDF, cosine similarity, experience checks & 50/30/20 scoring
├── skill_extractor.py   # Technical & soft skill taxonomy with alias matching
├── recommendations.py   # 7-category honest suggestions & final recommendation
└── README.md            # Setup, VS Code guide, testing, and scoring methodology
```

---

## Installation Instructions

1. Ensure **Python 3.10+** is installed.
2. Open a terminal inside the `AI_Resume_Analyzer` directory:

```bash
cd AI_Resume_Analyzer
python -m venv .venv
```

3. Activate the virtual environment:
   - **Windows (PowerShell):** `.venv\Scripts\Activate.ps1`
   - **macOS / Linux:** `source .venv/bin/activate`

4. Install all required packages:

```bash
pip install -r requirements.txt
```

---

## VS Code Execution Instructions

1. Open the `AI_Resume_Analyzer` folder in **Visual Studio Code**.
2. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on macOS) → choose **Python: Select Interpreter** → select `.venv`.
3. Open the VS Code integrated terminal (`Ctrl+\``) and run:

```bash
streamlit run app.py
```

4. Streamlit will open `http://localhost:8501` in your browser automatically.

---

## Testing Instructions

### Manual End-to-End Verification Checklist
1. **Empty initial load:** Open the app and verify no resume, job description, or prior score is preloaded.
2. **Empty-input validation:** Click **ANALYZE RESUME** with no file or JD → clear error messages appear.
3. **Invalid file check:** Attempt to upload a non-PDF/DOCX file (e.g., `.txt` or renamed file) → clear rejection error appears.
4. **PDF & DOCX parsing:** Upload a valid text-based PDF resume and paste a real job description → click **ANALYZE RESUME** → confirm score, matched skills, missing skills, 7 suggestions, Plotly charts, and final recommendation render on the same page. Repeat with a `.docx` file.
5. **Score responsiveness:** Compare a well-aligned resume vs. an unrelated resume against the same JD → confirm scores differ meaningfully based on real extracted skills and TF-IDF similarity.
6. **Reset Analysis:** Click **Reset Analysis** → verify file uploader, JD text, errors, and all results clear immediately.

### Quick Automated Smoke Test (Python)

```bash
python -c "
from analyzer import analyze_resume
res = analyze_resume(
    'Summary: Engineer with 4+ years of experience. Skills: Python, SQL, Pandas, Docker.',
    'Seeking engineer with 3+ years of experience skilled in Python, SQL, Docker, Kubernetes, AWS.'
)
assert 0 <= res['ats_score'] <= 100
assert any(s['name'] == 'Python' for s in res['matched_skills'])
assert any(s['name'] == 'Kubernetes' for s in res['missing_skills'])
print('Smoke test passed! ATS Score:', res['ats_score'])
"
```

---

## ATS Scoring Methodology

Scores range from **0 to 100** using transparent, configurable weights:

| Component | Default Weight | How It Is Calculated |
| --- | :---: | --- |
| **Skills Matching** | **50%** | Percentage of job-description skills (technical & soft) explicitly detected in the resume using alias- and boundary-aware matching (e.g., `Java` never falsely matches inside `JavaScript`). |
| **Job Description Keyword Coverage & TF-IDF Similarity** | **30%** | Combines direct overlap on the top 24 weighted JD unigrams/bigrams (55%) with smoothed L2-normalized **TF-IDF cosine similarity** (45%). |
| **Relevant Experience & Qualifications** | **20%** | Evaluates years-of-experience alignment, detected degree levels, quantified achievements/action verbs, and presence of standard resume sections (`Summary`, `Skills`, `Experience`, `Projects`, `Education`). |

### Match Tiers
- **0–39 (Red):** Low Match
- **40–59 (Orange):** Needs Improvement *(Moderate/Low guidance)*
- **60–79 (Blue):** Good Match
- **80–100 (Green):** Strong Match

> **Important Note:** These weights are transparent guidance estimates, **not** the proprietary scoring formula of any commercial Applicant Tracking System.

---

## Session & Privacy Handling

- No database, cookies, or browser `localStorage` are used to persist resume data.
- Uploaded files are processed in memory (with DOCX parsing isolated in a temporary file that is deleted immediately in a `finally` block).
- Clicking **Reset Analysis** clears all Streamlit session state and resets the file uploader widget immediately.
- Note: Closing a browser tab does not guarantee instant server-side deletion of Streamlit's in-memory session state until the session expires or the server stops.
