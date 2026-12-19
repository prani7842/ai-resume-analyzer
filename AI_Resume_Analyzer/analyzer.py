"""Core NLP resume analysis engine using TF-IDF, cosine similarity, and transparent weighting."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS, TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from skill_extractor import SkillSpec, count_alias_occurrences, extract_skills

EXTRA_STOP_WORDS = {
    "ability", "strong", "excellent", "great", "good", "looking", "seeking", "join",
    "team", "company", "role", "position", "job", "description", "responsibilities",
    "requirements", "qualifications", "preferred", "required", "plus", "bonus",
    "work", "working", "years", "year", "experience", "experienced", "using", "used",
    "knowledge", "skills", "skill", "etc", "well", "high", "new", "help", "make",
    "equal", "opportunity", "employer", "applicants", "benefits", "salary", "remote",
    "hybrid", "office", "candidate", "candidates", "ideal", "successful", "passionate",
    "hiring", "hire", "degree", "equivalent", "bachelor", "master", "phd", "minimum",
}
STOP_WORDS = list(ENGLISH_STOP_WORDS.union(EXTRA_STOP_WORDS))

STANDARD_SECTIONS: dict[str, str] = {
    "Summary": r"\b(summary|profile|objective|about me)\b",
    "Skills": r"\b(skills|technical skills|core competencies|technologies)\b",
    "Experience": r"\b(experience|employment|work history|career history)\b",
    "Projects": r"\b(projects|selected projects|key projects|portfolio)\b",
    "Education": r"\b(education|academic|university|qualifications)\b",
}

DEGREE_PATTERNS: list[tuple[str, str, int]] = [
    ("PhD / Doctorate", r"\b(ph\.?d\.?|doctorate|doctoral|doctor of)\b", 3),
    ("Master's Degree", r"\b(master(?:'?s)?|m\.?s\.?c?\.?|m\.?tech\.?|mba|m\.?eng\.?)\b", 2),
    ("Bachelor's Degree", r"\b(bachelor(?:'?s)?|b\.?s\.?c?\.?|b\.?a\.?|b\.?tech\.?|b\.?e\.?|b\.?eng\.?)\b", 1),
]

ACTION_VERBS = (
    "achieved", "architected", "automated", "built", "created", "delivered", "deployed",
    "designed", "developed", "engineered", "established", "implemented", "improved",
    "increased", "launched", "led", "migrated", "optimized", "reduced", "refactored",
    "resolved", "scaled", "shipped", "streamlined", "tested", "transformed",
)


@dataclass(frozen=True)
class ScoringWeights:
    skills: float = 0.50
    keywords: float = 0.30
    experience: float = 0.20


def clean_text(text: str) -> str:
    """Normalize whitespace and punctuation while preserving technical symbols like C++, C#, Node.js."""
    cleaned = text.replace("\r\n", "\n")
    cleaned = re.sub(r"[\u2018\u2019]", "'", cleaned)
    cleaned = re.sub(r"[\u2013\u2014]", " ", cleaned)
    cleaned = re.sub(r"[^\x20-\x7E\n+#./-]", " ", cleaned)
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    return cleaned.strip()


def extract_years_experience(text: str) -> Optional[int]:
    pattern = re.compile(
        r"(\d{1,2})\s*\+?\s*(?:to\s*\d{1,2}\s*)?(?:years?|yrs?)(?:\s+of)?\s+"
        r"(?:relevant\s+|professional\s+|hands-on\s+|industry\s+|software\s+|practical\s+)?experience",
        flags=re.IGNORECASE,
    )
    matches = [int(m) for m in pattern.findall(text) if 0 <= int(m) <= 40]
    if matches:
        return max(matches)
    short_matches = [int(m) for m in re.findall(r"(\d{1,2})\+\s*(?:years?|yrs?)", text, flags=re.IGNORECASE) if 0 <= int(m) <= 35]
    return max(short_matches) if short_matches else None


def extract_degrees(text: str) -> list[tuple[str, int]]:
    return [(label, rank) for label, pat, rank in DEGREE_PATTERNS if re.search(pat, text, flags=re.IGNORECASE)]


def count_quantified_achievements(text: str) -> int:
    pattern = (
        r"(?:\b\d+(?:\.\d+)?%|\$\s?\d[\d,]*(?:\.\d+)?[kKmMbB]?|\b\d{1,3}(?:,\d{3})+\b|"
        r"\b\d+\s?[xX]\b|\b(?:increased|reduced|improved|saved|grew|boosted|cut|served|processed)\b[^.\n]{0,30}\d+)"
    )
    return len(re.findall(pattern, text, flags=re.IGNORECASE))


def count_action_verbs(text: str) -> int:
    lower = text.lower()
    return sum(1 for verb in ACTION_VERBS if re.search(rf"\b{verb}\b", lower))


def detect_sections(text: str) -> Tuple[List[str], List[str]]:
    present: list[str] = []
    missing: list[str] = []
    for label, pattern in STANDARD_SECTIONS.items():
        if re.search(pattern, text, flags=re.IGNORECASE):
            present.append(label)
        else:
            missing.append(label)
    return present, missing


def compute_tfidf_metrics(resume_text: str, jd_text: str) -> Tuple[float, List[str], List[str]]:
    """Compute TF-IDF cosine similarity and top matched/missing JD keywords."""
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        stop_words=STOP_WORDS,
        sublinear_tf=True,
        smooth_idf=True,
        token_pattern=r"(?u)\b[a-zA-Z][a-zA-Z0-9+#./-]+\b",
    )
    try:
        matrix = vectorizer.fit_transform([resume_text, jd_text])
    except ValueError:
        return 0.0, [], []

    sim = float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0])
    sim = float(np.clip(sim, 0.0, 1.0))

    features = vectorizer.get_feature_names_out()
    resume_vec = matrix[0].toarray().ravel()
    jd_vec = matrix[1].toarray().ravel()

    jd_indices = np.argsort(jd_vec)[::-1]
    top_terms = [str(features[i]) for i in jd_indices if jd_vec[i] > 0 and len(str(features[i])) >= 3][:24]

    matched_keywords: list[str] = []
    missing_keywords: list[str] = []
    feature_to_idx = {str(name): idx for idx, name in enumerate(features)}

    for term in top_terms:
        idx = feature_to_idx[term]
        if resume_vec[idx] > 0:
            matched_keywords.append(term)
        else:
            missing_keywords.append(term)

    return sim, matched_keywords, missing_keywords


def get_score_tier(score: int) -> dict[str, str]:
    if score >= 80:
        return {
            "label": "Strong Match",
            "recommendation": "Strong Match",
            "color": "#16A34A",
            "summary": "Your resume aligns closely with the target role's core skills, keywords, and experience expectations.",
        }
    if score >= 60:
        return {
            "label": "Good Match",
            "recommendation": "Good Match",
            "color": "#2563EB",
            "summary": "Your resume covers a solid share of the requirements; focused edits should improve shortlist odds.",
        }
    if score >= 40:
        return {
            "label": "Needs Improvement",
            "recommendation": "Moderate Match",
            "color": "#EA580C",
            "summary": "There is partial overlap with the job description, but notable skill or keyword gaps remain.",
        }
    return {
        "label": "Low Match",
        "recommendation": "Low Match",
        "color": "#DC2626",
        "summary": "Your resume currently shows limited overlap with this role. Focus on alignment or core upskilling.",
    }


def analyze_resume(
    resume_text: str,
    job_description: str,
    weights: ScoringWeights = ScoringWeights(),
) -> dict:
    """Run complete, deterministic resume-to-JD analysis."""
    cleaned_resume = clean_text(resume_text)
    cleaned_jd = clean_text(job_description)

    resume_skills = extract_skills(cleaned_resume)
    jd_skills = extract_skills(cleaned_jd)
    resume_skill_names = {s.name for s in resume_skills}

    matched_skills: list[SkillSpec] = [s for s in jd_skills if s.name in resume_skill_names]
    missing_skills_raw: list[SkillSpec] = [s for s in jd_skills if s.name not in resume_skill_names]

    missing_skills = sorted(
        [
            {
                "name": s.name,
                "category": s.category,
                "kind": s.kind,
                "importance": "High" if (s.kind == "technical" or count_alias_occurrences(cleaned_jd, s) >= 2) else "Medium",
                "why_it_matters": s.why_it_matters,
                "learning_direction": s.learning_direction,
            }
            for s in missing_skills_raw
        ],
        key=lambda item: (0 if item["importance"] == "High" else 1, item["name"]),
    )

    cosine_sim, matched_keywords, missing_keywords = compute_tfidf_metrics(cleaned_resume, cleaned_jd)
    total_terms = len(matched_keywords) + len(missing_keywords)
    keyword_overlap = (len(matched_keywords) / total_terms) if total_terms > 0 else 0.0

    # 1. Skills Match (50%)
    skills_score = round((len(matched_skills) / len(jd_skills)) * 100) if jd_skills else round(keyword_overlap * 100)

    # 2. Keyword Coverage + TF-IDF Cosine Similarity (30%)
    normalized_cosine = min(1.0, cosine_sim / 0.65)
    keyword_score = round(min(100.0, max(0.0, (keyword_overlap * 0.55 + normalized_cosine * 0.45) * 100)))

    # 3. Experience & Qualifications (20%)
    resume_years = extract_years_experience(cleaned_resume)
    jd_years = extract_years_experience(cleaned_jd)
    resume_degrees = extract_degrees(cleaned_resume)
    jd_degrees = extract_degrees(cleaned_jd)
    quantified_count = count_quantified_achievements(cleaned_resume)
    action_verbs_count = count_action_verbs(cleaned_resume)
    present_sections, missing_sections = detect_sections(cleaned_resume)

    exp_points = 0.0
    if jd_years is None:
        exp_points += 36 if resume_years is not None else 28
    elif resume_years is None:
        exp_points += 16
    elif resume_years >= jd_years:
        exp_points += 40
    else:
        exp_points += round((resume_years / max(1, jd_years)) * 34)

    max_resume_deg = max((r for _, r in resume_degrees), default=0)
    min_jd_deg = min((r for _, r in jd_degrees), default=0)
    if min_jd_deg == 0:
        exp_points += 25 if max_resume_deg > 0 else 20
    elif max_resume_deg >= min_jd_deg:
        exp_points += 25
    elif max_resume_deg > 0:
        exp_points += 15
    else:
        exp_points += 8

    exp_points += min(12, quantified_count * 2.4) + min(8, action_verbs_count * 1.1)
    exp_points += round((len(present_sections) / len(STANDARD_SECTIONS)) * 15)
    experience_score = round(min(100.0, max(0.0, exp_points)))

    weight_sum = (weights.skills + weights.keywords + weights.experience) or 1.0
    w_skills = weights.skills / weight_sum
    w_keywords = weights.keywords / weight_sum
    w_exp = weights.experience / weight_sum

    skills_contrib = round(skills_score * w_skills, 1)
    keywords_contrib = round(keyword_score * w_keywords, 1)
    exp_contrib = round(experience_score * w_exp, 1)

    ats_score = int(round(min(100.0, max(0.0, skills_contrib + keywords_contrib + exp_contrib))))
    tier = get_score_tier(ats_score)

    # Category DataFrame for Plotly chart
    cat_rows: list[Dict[str, object]] = []
    categories: dict[str, list[int]] = {}
    matched_set = {s.name for s in matched_skills}
    for skill in jd_skills:
        counts = categories.setdefault(skill.category, [0, 0])
        if skill.name in matched_set:
            counts[0] += 1
        else:
            counts[1] += 1
    for cat, (m_cnt, miss_cnt) in categories.items():
        cat_rows.append({"Category": cat, "Matched": m_cnt, "Missing": miss_cnt, "Total": m_cnt + miss_cnt})
    category_df = pd.DataFrame(cat_rows).sort_values("Total", ascending=True) if cat_rows else pd.DataFrame(columns=["Category", "Matched", "Missing", "Total"])

    observations: list[str] = []
    if jd_years is not None:
        if resume_years is not None and resume_years >= jd_years:
            observations.append(f"Years of experience: Resume indicates ~{resume_years}+ years, meeting the {jd_years}+ year expectation.")
        elif resume_years is not None:
            observations.append(f"Years of experience: Resume indicates ~{resume_years} year(s) vs. {jd_years}+ requested.")
        else:
            observations.append(f"Years of experience: Posting asks for {jd_years}+ years, but no explicit total was detected.")
    if jd_degrees:
        req_labels = ", ".join(lbl for lbl, _ in jd_degrees)
        res_labels = ", ".join(lbl for lbl, _ in resume_degrees) or "none detected"
        observations.append(f"Education: Posting references {req_labels}; resume lists {res_labels}.")
    observations.append(f"Measurable impact: Detected {quantified_count} quantified metric(s) and {action_verbs_count} action verb(s).")
    observations.append(
        f"Structure: Detected sections — {', '.join(present_sections) or 'None'}."
        + (f" Missing standard sections: {', '.join(missing_sections)}." if missing_sections else "")
    )

    score_explanation = (
        f"Matched {len(matched_skills)} of {len(jd_skills)} job skills ({skills_score}%), "
        f"achieved {keyword_score}% on keyword coverage & TF-IDF cosine similarity, "
        f"and scored {experience_score}% on experience & structural signals."
        if jd_skills
        else f"Few standardized skills were detected in the job posting, so scoring emphasized keyword alignment ({keyword_score}%) and experience checks ({experience_score}%)."
    )

    return {
        "ats_score": ats_score,
        "tier": tier,
        "score_explanation": score_explanation,
        "breakdown": {
            "skills_score": skills_score,
            "keyword_score": keyword_score,
            "experience_score": experience_score,
            "cosine_similarity": round(cosine_sim, 3),
            "skills_contribution": skills_contrib,
            "keywords_contribution": keywords_contrib,
            "experience_contribution": exp_contrib,
            "weights": {"skills": w_skills, "keywords": w_keywords, "experience": w_exp},
        },
        "matched_skills": [
            {"name": s.name, "category": s.category, "kind": s.kind} for s in matched_skills
        ],
        "missing_skills": missing_skills,
        "matched_keywords": matched_keywords[:18],
        "missing_keywords": missing_keywords[:18],
        "category_df": category_df,
        "observations": observations,
        "stats": {
            "word_count": len(cleaned_resume.split()),
            "resume_years": resume_years,
            "jd_years": jd_years,
            "resume_degrees": [lbl for lbl, _ in resume_degrees],
            "jd_degrees": [lbl for lbl, _ in jd_degrees],
            "quantified_count": quantified_count,
            "action_verbs_count": action_verbs_count,
            "present_sections": present_sections,
            "missing_sections": missing_sections,
        },
    }
