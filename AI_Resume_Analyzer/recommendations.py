"""Personalized, honest resume improvement suggestions across 7 structured areas."""

from __future__ import annotations

import re
from typing import Any, Dict, List


def generate_suggestions(analysis: Dict[str, Any], job_description: str) -> List[Dict[str, str]]:
    """Generate 7 honest, job-specific improvement suggestions with what-to-change and why."""
    matched_skills = analysis["matched_skills"]
    missing_skills = analysis["missing_skills"]
    missing_keywords = analysis["missing_keywords"]
    stats = analysis["stats"]
    cosine_sim = analysis["breakdown"]["cosine_similarity"]

    matched_tech = [s["name"] for s in matched_skills if s["kind"] == "technical"]
    missing_tech = [s["name"] for s in missing_skills if s["kind"] == "technical"]
    suggestions: list[dict[str, str]] = []

    # 1. Important Keywords to Add
    if missing_keywords:
        top_kw = ", ".join(missing_keywords[:6])
        suggestions.append({
            "category": "Important Keywords to Add",
            "priority": "High" if len(missing_keywords) >= 6 else "Medium",
            "title": "Incorporate missing role terminology where genuinely applicable",
            "what_to_change": (
                f"Review these terms from the job description that were not detected in your resume: {top_kw}. "
                "Add only those that truthfully describe your real work, coursework, or projects."
            ),
            "why": "Recruiters and ATS search filters scan for exact role vocabulary. Accurate alignment improves discoverability without misrepresenting your background.",
        })
    else:
        suggestions.append({
            "category": "Important Keywords to Add",
            "priority": "Low",
            "title": "Maintain consistent acronym and full-term phrasing",
            "what_to_change": "Your resume reflects most high-weight terms from this posting. Double-check acronyms alongside full spellings where relevant.",
            "why": "Consistent terminology ensures search queries capture both abbreviated and spelled-out forms.",
        })

    # 2. Technical Skills to Highlight
    if matched_tech:
        extra = f" If you genuinely have hands-on experience with {', '.join(missing_tech[:3])}, list them clearly." if missing_tech else ""
        suggestions.append({
            "category": "Technical Skills to Highlight",
            "priority": "High" if missing_tech else "Medium",
            "title": "Surface your strongest matched technical skills near the top",
            "what_to_change": (
                f"Highlight {', '.join(matched_tech[:6])} prominently in your Skills section and reinforce them inside "
                f"concrete experience or project bullets.{extra}"
            ),
            "why": "Reviewers scan the top third of a resume first. Backing listed skills with real bullet evidence signals applied proficiency.",
        })
    else:
        suggestions.append({
            "category": "Technical Skills to Highlight",
            "priority": "High",
            "title": "Add a structured, role-aligned Skills section",
            "what_to_change": "Group your verified languages, frameworks, tools, and platforms into clear categories. Never list tools you have not genuinely used.",
            "why": "A scannable Skills section helps recruiters and parsing software verify baseline technical fit quickly.",
        })

    # 3. Experience Section Improvements
    if stats["quantified_count"] < 3 or stats["action_verbs_count"] < 5:
        suggestions.append({
            "category": "Experience Section Improvements",
            "priority": "High",
            "title": "Quantify real outcomes and lead with strong action verbs",
            "what_to_change": (
                f"Detected {stats['quantified_count']} measurable metric(s) and {stats['action_verbs_count']} strong action verb(s). "
                "Rewrite task-only bullets using: Action Verb + Technical Scope + Verified Outcome (only using real figures you can defend)."
            ),
            "why": "Concrete metrics (latency cut, accuracy gained, users served, hours saved) separate high-impact contributions from passive duties.",
        })
    else:
        suggestions.append({
            "category": "Experience Section Improvements",
            "priority": "Medium",
            "title": "Reorder bullets to mirror the posting's top priorities",
            "what_to_change": "Lead each role with the accomplishments closest to the target job's core responsibilities, and trim unrelated older details.",
            "why": "Leading with relevant outcomes elevates perceived role fit in the first few seconds of review.",
        })

    # 4. Project Description Improvements
    has_projects = "Projects" in stats["present_sections"]
    suggestions.append({
        "category": "Project Description Improvements",
        "priority": "High" if not has_projects else ("Medium" if missing_tech else "Low"),
        "title": "Connect projects to exact tools, challenges, and measurable results" if has_projects else "Add a concise Projects section showcasing real work",
        "what_to_change": (
            f"State the problem solved, stack used, and verified result for each project."
            + (f" If you build new portfolio projects to address gaps like {', '.join(missing_tech[:3])}, document real architecture and test results." if missing_tech else "")
            if has_projects
            else "Include 2–3 genuine academic, open-source, or personal projects detailing the goal, tools used, your role, and outcome."
        ),
        "why": "Concrete projects offer trustworthy proof of execution, especially when closing experience gaps.",
    })

    # 5. Professional Summary Improvements
    has_summary = "Summary" in stats["present_sections"]
    top_stack = ", ".join(matched_tech[:3]) if matched_tech else "your core capabilities"
    suggestions.append({
        "category": "Professional Summary Improvements",
        "priority": "High" if (not has_summary or cosine_sim < 0.35) else "Medium",
        "title": "Tailor your opening summary directly to this posting" if has_summary else "Add a concise 2–3 line professional summary at the top",
        "what_to_change": (
            f"Reframe your opening summary to reflect your real experience level, top matched skills ({top_stack}), "
            "and the specific problem domain highlighted in this role. Never claim titles or years you do not hold."
        ),
        "why": "A crisp tailored summary establishes immediate relevance before a reviewer dives into individual bullets.",
    })

    # 6. Formatting and Readability Suggestions
    issues: list[str] = []
    if stats["word_count"] < 200:
        issues.append("resume is quite short (under 200 words), which may omit key context")
    elif stats["word_count"] > 1100:
        issues.append("resume exceeds 1,100 words; tighten lower-relevance bullets for quicker reading")
    if stats["missing_sections"]:
        issues.append(f"standard section heading(s) not detected: {', '.join(stats['missing_sections'])}")

    suggestions.append({
        "category": "Formatting and Readability Suggestions",
        "priority": "Medium" if issues else "Low",
        "title": "Standardize layout and document length" if issues else "Maintain clean single-column ATS-friendly formatting",
        "what_to_change": (
            f"Address these checks: {'; '.join(issues)}. Use a single-column layout, standard fonts, plain bullets, and text-selectable PDF or DOCX exports."
            if issues
            else "Keep your single-column hierarchy, consistent date format, and text-selectable layout free of graphics containing embedded text."
        ),
        "why": "Clean structure prevents text-extraction glitches and keeps the resume effortless to scan.",
    })

    # 7. Missing Job-Related Information
    missing_info: list[str] = []
    if stats["jd_years"] is not None and stats["resume_years"] is None:
        missing_info.append(
            f"posting requests {stats['jd_years']}+ years of experience, but no explicit total years figure was found in your resume"
        )
    if stats["jd_degrees"] and not stats["resume_degrees"]:
        missing_info.append(
            f"posting mentions {' / '.join(stats['jd_degrees'])}, with no matching degree wording detected"
        )
    if re.search(r"\b(portfolio|github|linkedin|publication|certification)\b", job_description, flags=re.IGNORECASE):
        missing_info.append(
            "posting references supporting credentials (portfolio, GitHub, LinkedIn, certifications, or publications)—add yours if applicable"
        )

    suggestions.append({
        "category": "Missing Job-Related Information",
        "priority": "High" if missing_info else "Low",
        "title": "Clarify missing factual qualifications" if missing_info else "Verify dates, location, and supporting links are complete",
        "what_to_change": (
            f"Review these items: {'; '.join(missing_info)}. Only add accurate, verifiable facts."
            if missing_info
            else "Double-check month/year employment dates, work-eligibility or location details, and working GitHub/LinkedIn/portfolio links."
        ),
        "why": "Missing factual details can screen out qualified candidates when reviewers cannot confirm baseline criteria quickly.",
    })

    return suggestions


def build_final_recommendation(analysis: Dict[str, Any]) -> Dict[str, Any]:
    """Generate final match assessment and prioritized pre-application steps."""
    tier = analysis["tier"]
    missing_skills = analysis["missing_skills"]
    missing_keywords = analysis["missing_keywords"]
    quantified = analysis["stats"]["quantified_count"]

    priorities: list[str] = []
    if missing_skills:
        top_names = ", ".join(s["name"] for s in missing_skills[:3])
        priorities.append(f"Address key missing skills honestly: learn or clearly document {top_names}.")
    if missing_keywords:
        priorities.append(f"Incorporate genuinely applicable phrasing ({', '.join(missing_keywords[:3])}) into existing bullets.")
    if quantified < 3:
        priorities.append("Strengthen experience bullets with verified numbers (scale, time saved, accuracy, or percentage impact).")
    if not priorities:
        priorities.append("Fine-tune your top summary and bullet order to mirror this role's top priorities before submitting.")

    headlines = {
        "Strong Match": "You are well positioned to apply now.",
        "Good Match": "Apply after a quick round of targeted tailoring.",
        "Moderate Match": "Close key gaps and clarify your relevant experience first.",
        "Low Match": "Substantial tailoring or upskilling is recommended before applying.",
    }

    label = tier["recommendation"]
    return {
        "assessment": label,
        "headline": headlines[label],
        "summary": tier["summary"],
        "priorities": priorities,
    }
