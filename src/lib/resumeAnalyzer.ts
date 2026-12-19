import type {
  AnalysisResult,
  CategoryMatchStat,
  ExperienceObservation,
  ExtractedSkill,
  ImprovementSuggestion,
  MissingSkillDetail,
  ResumeStats,
  ScoreBreakdown,
  ScoreTierKey,
  ScoringWeights,
  SkillDefinition,
} from '../types/analysis';
import { SKILL_TAXONOMY } from './skillTaxonomy';

export const DEFAULT_WEIGHTS: ScoringWeights = {
  skills: 0.5,
  keywords: 0.3,
  experience: 0.2,
};

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'both', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'doing', 'done', 'during', 'each', 'either',
  'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
  'it', 'its', 'itself', 'just', 'may', 'me', 'might', 'more', 'most', 'must', 'my',
  'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or',
  'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should',
  'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves',
  'then', 'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under',
  'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'will', 'with', 'would', 'you', 'your', 'yours',
  'yourself', 'about', 'above', 'across', 'after', 'again', 'against', 'all', 'also',
  'any', 'because', 'before', 'below', 'between', 'beyond', 'equal', 'opportunity',
  'employer', 'applicants', 'including', 'within', 'without', 'ability', 'strong',
  'excellent', 'great', 'good', 'looking', 'seeking', 'join', 'team', 'company',
  'role', 'position', 'job', 'description', 'responsibilities', 'requirements',
  'qualifications', 'preferred', 'required', 'plus', 'bonus', 'work', 'working',
  'years', 'year', 'experience', 'experienced', 'using', 'used', 'knowledge', 'skills',
  'skill', 'etc', 'well', 'high', 'new', 'help', 'make', 'day', 'like', 'one', 'two',
  'three', 'four', 'five', 'per', 'via', 'who', 'what', 'benefits', 'salary', 'remote',
  'hybrid', 'office', 'full', 'time', 'part', 'gender', 'race', 'religion', 'status',
  'disability', 'veteran', 'inclusive', 'diversity', 'culture', 'environment',
  'candidates', 'candidate', 'ideal', 'successful', 'passionate', 'driven', 'ensure',
  'support', 'build', 'develop', 'create', 'manage', 'maintain', 'deliver', 'across',
  'hiring', 'hire', 'seeking', 'degree', 'equivalent', 'bachelor', 'master', 'phd',
  'computer', 'science', 'related', 'field', 'minimum', 'must', 'nice', 'responsibilities',
]);

const ACTION_VERBS = [
  'achieved', 'architected', 'automated', 'built', 'created', 'delivered', 'deployed',
  'designed', 'developed', 'engineered', 'established', 'executed', 'expanded',
  'generated', 'implemented', 'improved', 'increased', 'launched', 'led', 'migrated',
  'optimized', 'orchestrated', 'reduced', 'refactored', 'resolved', 'scaled',
  'shipped', 'simplified', 'spearheaded', 'streamlined', 'tested', 'transformed',
];

const STANDARD_SECTIONS: Array<{ label: string; patterns: RegExp[] }> = [
  { label: 'Summary', patterns: [/\b(summary|profile|objective|about me)\b/i] },
  { label: 'Skills', patterns: [/\b(skills|technical skills|core competencies|technologies)\b/i] },
  { label: 'Experience', patterns: [/\b(experience|employment|work history|career history)\b/i] },
  { label: 'Projects', patterns: [/\b(projects|selected projects|key projects|portfolio)\b/i] },
  { label: 'Education', patterns: [/\b(education|academic|university|qualifications)\b/i] },
];

const DEGREE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "PhD / Doctorate", regex: /\b(ph\.?d\.?|doctorate|doctoral|doctor of)\b/i },
  { label: "Master's Degree", regex: /\b(master(?:'?s)?|m\.?s\.?c?\.?|m\.?tech\.?|mba|m\.?eng\.?)\b/i },
  { label: "Bachelor's Degree", regex: /\b(bachelor(?:'?s)?|b\.?s\.?c?\.?|b\.?a\.?|b\.?tech\.?|b\.?e\.?|b\.?eng\.?|undergraduate degree)\b/i },
];

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function cleanText(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, ' ')
    .replace(/[^\x20-\x7E\n+#./-]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function tokenize(text: string): string[] {
  const normalized = cleanText(text).toLowerCase();
  const rawTokens = normalized
    .replace(/[^a-z0-9+#./-]/g, ' ')
    .split(/\s+/)
    .map((tok) => tok.replace(/^[./-]+|[./-]+$/g, ''));

  return rawTokens.filter(
    (tok) => tok.length >= 2 && !/^\d+[+]?$/.test(tok) && !STOP_WORDS.has(tok)
  );
}

function buildBigrams(tokens: string[]): string[] {
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i += 1) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

function aliasMatchesText(normalizedText: string, alias: string): boolean {
  const escaped = escapeRegExp(alias.toLowerCase());
  // Use non-alphanumeric boundaries so C++, C#, Node.js, CI/CD match properly
  // and Java never falsely matches JavaScript.
  const pattern = new RegExp(`(^|[^a-z0-9+#.])${escaped}($|[^a-z0-9+#])`, 'i');
  return pattern.test(normalizedText);
}

export function extractSkillsFromText(
  text: string,
  taxonomy: SkillDefinition[] = SKILL_TAXONOMY
): SkillDefinition[] {
  const normalized = ` ${cleanText(text).toLowerCase()} `;
  const found: SkillDefinition[] = [];
  const seen = new Set<string>();

  for (const skill of taxonomy) {
    if (seen.has(skill.name)) continue;
    const matched = skill.aliases.some((alias) => {
      // Special guard for ultra-short alias "py" or "ts" to avoid matching inside odd tokens
      if (alias === 'py' || alias === 'ts') {
        const strict = new RegExp(`(^|[\\s,;/()])${escapeRegExp(alias)}($|[\\s,;/()])`, 'i');
        return strict.test(normalized);
      }
      return aliasMatchesText(normalized, alias);
    });
    if (matched) {
      seen.add(skill.name);
      found.push(skill);
    }
  }
  return found;
}

export function computeTfIdfCosineSimilarity(docA: string, docB: string): {
  cosineSimilarity: number;
  topDocBTerms: string[];
  matchedTerms: string[];
  missingTerms: string[];
} {
  const tokensA = tokenize(docA);
  const tokensB = tokenize(docB);

  const featuresA = [...tokensA, ...buildBigrams(tokensA)];
  const featuresB = [...tokensB, ...buildBigrams(tokensB)];

  if (featuresA.length === 0 || featuresB.length === 0) {
    return {
      cosineSimilarity: 0,
      topDocBTerms: [],
      matchedTerms: [],
      missingTerms: [],
    };
  }

  const tfA = new Map<string, number>();
  const tfB = new Map<string, number>();

  for (const term of featuresA) {
    tfA.set(term, (tfA.get(term) ?? 0) + 1);
  }
  for (const term of featuresB) {
    tfB.set(term, (tfB.get(term) ?? 0) + 1);
  }

  const vocab = new Set<string>([...tfA.keys(), ...tfB.keys()]);
  const docCount = 2;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  const docBScores: Array<{ term: string; score: number; rawFreq: number }> = [];

  for (const term of vocab) {
    const countA = tfA.get(term) ?? 0;
    const countB = tfB.get(term) ?? 0;
    const df = (countA > 0 ? 1 : 0) + (countB > 0 ? 1 : 0);
    // Smoothed IDF matching sklearn's default TfidfVectorizer(smooth_idf=True)
    const idf = Math.log((1 + docCount) / (1 + df)) + 1;

    // Sublinear term frequency dampening for longer resumes/JDs
    const wA = countA > 0 ? (1 + Math.log(countA)) * idf : 0;
    const wB = countB > 0 ? (1 + Math.log(countB)) * idf : 0;

    dot += wA * wB;
    normA += wA * wA;
    normB += wB * wB;

    if (countB > 0) {
      const isBigram = term.includes(' ');
      // Exclude one-off noisy bigrams from surfaced keyword lists while keeping TF-IDF vectors intact
      const isMeaningfulTerm = !isBigram || countB >= 2;
      if (isMeaningfulTerm) {
        const relevanceBoost = isBigram ? 1.2 : 1.0;
        docBScores.push({ term, score: (1 + Math.log(countB)) * relevanceBoost, rawFreq: countB });
      }
    }
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  const cosineSimilarity = denom > 0 ? Math.min(1, Math.max(0, dot / denom)) : 0;

  // Pick meaningful top JD keywords (deduplicating noisy bigrams)
  const sortedTerms = docBScores
    .filter(({ term }) => term.length >= 3 && !term.startsWith('.') && !term.endsWith('.'))
    .sort((a, b) => b.score - a.score || b.rawFreq - a.rawFreq || a.term.localeCompare(b.term));

  const topDocBTerms: string[] = [];
  for (const item of sortedTerms) {
    if (topDocBTerms.length >= 24) break;
    if (topDocBTerms.includes(item.term)) continue;
    // Skip redundant bigrams if both words already captured individually? Keep high-freq bigrams.
    topDocBTerms.push(item.term);
  }

  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (const term of topDocBTerms) {
    if (tfA.has(term)) {
      matchedTerms.push(term);
    } else {
      missingTerms.push(term);
    }
  }

  return {
    cosineSimilarity,
    topDocBTerms,
    matchedTerms,
    missingTerms,
  };
}

export function extractYearsExperience(text: string): number | null {
  const regex = /(\d{1,2})\s*\+?\s*(?:to\s*\d{1,2}\s*)?(?:years?|yrs?)(?:\s+of)?\s+(?:relevant\s+|professional\s+|hands-on\s+|industry\s+|software\s+|practical\s+)?experience/gi;
  let maxYears: number | null = null;
  let match: RegExpExecArray | null = null;

  while ((match = regex.exec(text)) !== null) {
    const val = Number.parseInt(match[1], 10);
    if (Number.isFinite(val) && val >= 0 && val <= 40) {
      if (maxYears === null || val > maxYears) {
        maxYears = val;
      }
    }
  }

  if (maxYears !== null) return maxYears;

  // Secondary check: minimum pattern like "3+ years"
  const shortRegex = /(\d{1,2})\+\s*(?:years?|yrs?)/gi;
  while ((match = shortRegex.exec(text)) !== null) {
    const val = Number.parseInt(match[1], 10);
    if (Number.isFinite(val) && val >= 0 && val <= 35) {
      if (maxYears === null || val > maxYears) {
        maxYears = val;
      }
    }
  }

  return maxYears;
}

export function extractDegrees(text: string): string[] {
  return DEGREE_PATTERNS.filter((d) => d.regex.test(text)).map((d) => d.label);
}

function countQuantifiedAchievements(text: string): number {
  const matches = text.match(
    /(?:\b\d+(?:\.\d+)?%|\$\s?\d[\d,]*(?:\.\d+)?[kKmMbB]?|\b\d{1,3}(?:,\d{3})+\b|\b\d+\s?(?:x|X)\b|\b(?:increased|reduced|improved|saved|grew|boosted|cut|served|handled|processed)\b[^.\n]{0,30}\d+)/gi
  );
  return matches ? matches.length : 0;
}

function detectActionVerbCount(text: string): number {
  const lower = text.toLowerCase();
  return ACTION_VERBS.filter((verb) => new RegExp(`\\b${verb}\\b`).test(lower)).length;
}

function detectSections(text: string): { present: string[]; missing: string[] } {
  const present: string[] = [];
  const missing: string[] = [];
  for (const section of STANDARD_SECTIONS) {
    if (section.patterns.some((p) => p.test(text))) {
      present.push(section.label);
    } else {
      missing.push(section.label);
    }
  }
  return { present, missing };
}

export function getScoreTier(score: number): {
  key: ScoreTierKey;
  label: string;
  recommendationLabel: 'Strong Match' | 'Good Match' | 'Moderate Match' | 'Low Match';
  colorHex: string;
  summary: string;
} {
  if (score >= 80) {
    return {
      key: 'strong',
      label: 'Strong Match',
      recommendationLabel: 'Strong Match',
      colorHex: '#16A34A',
      summary: 'Your resume aligns closely with the target role’s core skills, keywords, and experience expectations.',
    };
  }
  if (score >= 60) {
    return {
      key: 'good',
      label: 'Good Match',
      recommendationLabel: 'Good Match',
      colorHex: '#2563EB',
      summary: 'Your resume covers a solid share of the role requirements, with targeted edits likely to lift shortlist odds.',
    };
  }
  if (score >= 40) {
    return {
      key: 'needs_improvement',
      label: 'Needs Improvement',
      recommendationLabel: 'Moderate Match',
      colorHex: '#EA580C',
      summary: 'There is partial overlap with the job description, but notable skill or keyword gaps should be addressed before applying.',
    };
  }
  return {
    key: 'low',
    label: 'Low Match',
    recommendationLabel: 'Low Match',
    colorHex: '#DC2626',
    summary: 'Your resume currently shows limited overlap with this role. Focus on aligning genuine experience or building core missing skills.',
  };
}

function buildCategoryBreakdown(
  jdSkills: SkillDefinition[],
  matchedSet: Set<string>
): CategoryMatchStat[] {
  const map = new Map<string, { matched: number; missing: number }>();

  for (const skill of jdSkills) {
    const entry = map.get(skill.category) ?? { matched: 0, missing: 0 };
    if (matchedSet.has(skill.name)) {
      entry.matched += 1;
    } else {
      entry.missing += 1;
    }
    map.set(skill.category, entry);
  }

  return Array.from(map.entries())
    .map(([category, counts]) => {
      const total = counts.matched + counts.missing;
      return {
        category,
        matched: counts.matched,
        missing: counts.missing,
        total,
        matchPercentage: total > 0 ? Math.round((counts.matched / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total || b.matchPercentage - a.matchPercentage);
}

function buildSuggestions(params: {
  matchedSkills: ExtractedSkill[];
  missingSkills: MissingSkillDetail[];
  missingKeywords: string[];
  resumeStats: ResumeStats;
  experienceScore: number;
  actionVerbCount: number;
  cosineSimilarity: number;
  jobDescriptionText: string;
}): ImprovementSuggestion[] {
  const {
    matchedSkills,
    missingSkills,
    missingKeywords,
    resumeStats,
    actionVerbCount,
    cosineSimilarity,
    jobDescriptionText,
  } = params;

  const suggestions: ImprovementSuggestion[] = [];

  // 1. Important Keywords to Add
  if (missingKeywords.length > 0) {
    const topKw = missingKeywords.slice(0, 6).join(', ');
    suggestions.push({
      id: 'kw-add',
      category: 'Important Keywords to Add',
      priority: missingKeywords.length >= 6 ? 'High' : 'Medium',
      title: 'Incorporate missing role terminology where genuinely applicable',
      whatToChange: `Review these terms from the job description that were not detected in your resume: ${topKw}. Add only those that accurately reflect your real work or coursework.`,
      why: 'Both recruiters and ATS search filters scan for exact role vocabulary. Including accurate phrasing improves keyword coverage without misrepresenting your background.',
    });
  } else {
    suggestions.push({
      id: 'kw-strong',
      category: 'Important Keywords to Add',
      priority: 'Low',
      title: 'Maintain strong keyword consistency',
      whatToChange: 'Your resume already reflects most of the high-priority phrases from the job description. Double-check acronyms and full spellings (e.g., "Natural Language Processing (NLP)").',
      why: 'Consistent terminology ensures search queries catch both abbreviated and spelled-out forms of your expertise.',
    });
  }

  // 2. Technical Skills to Highlight
  const matchedTech = matchedSkills.filter((s) => s.kind === 'technical').map((s) => s.name);
  const missingTech = missingSkills.filter((s) => s.kind === 'technical').map((s) => s.name);
  if (matchedTech.length > 0) {
    suggestions.push({
      id: 'tech-highlight',
      category: 'Technical Skills to Highlight',
      priority: missingTech.length > 0 ? 'High' : 'Medium',
      title: 'Move your strongest matched technical skills near the top',
      whatToChange: `Feature ${matchedTech.slice(0, 6).join(', ')} prominently in your Skills section and reinforce each one inside a concrete work or project bullet.${missingTech.length > 0 ? ` If you genuinely have hands-on familiarity with ${missingTech.slice(0, 3).join(', ')}, verify they are listed clearly.` : ''}`,
      why: 'Recruiters typically scan the top third of a resume first. Pairing skills with proof in experience bullets signals applied proficiency rather than keyword stuffing.',
    });
  } else {
    suggestions.push({
      id: 'tech-add',
      category: 'Technical Skills to Highlight',
      priority: 'High',
      title: 'Organize a dedicated, role-aligned Skills section',
      whatToChange: 'Group your genuine technical tools, languages, and platforms into clear categories (e.g., Languages, Frameworks, Cloud, Data). Avoid claiming skills you have not actually used.',
      why: 'An explicit Skills section makes it easy for hiring managers and parsing software to verify core qualifications immediately.',
    });
  }

  // 3. Experience Section Improvements
  if (resumeStats.quantifiedAchievementsCount < 3 || actionVerbCount < 5) {
    suggestions.push({
      id: 'exp-impact',
      category: 'Experience Section Improvements',
      priority: 'High',
      title: 'Quantify outcomes and open bullets with strong action verbs',
      whatToChange: `Only ${resumeStats.quantifiedAchievementsCount} measurable metric${resumeStats.quantifiedAchievementsCount === 1 ? '' : 's'} and ${actionVerbCount} strong action verb${actionVerbCount === 1 ? '' : 's'} were detected. Rewrite task-based bullets using the formula: Action Verb + Technical Scope + Verified Outcome (only using real figures you can defend in an interview).`,
      why: 'Concrete results (latency reduced, accuracy improved, hours saved, users served) help reviewers distinguish high-impact contributors from passive responsibility lists.',
    });
  } else {
    suggestions.push({
      id: 'exp-refine',
      category: 'Experience Section Improvements',
      priority: 'Medium',
      title: 'Tailor bullet order to mirror the job description priorities',
      whatToChange: 'Place your bullets that directly match the top responsibilities listed in this job posting first under each role, while trimming unrelated older tasks.',
      why: 'Leading with the most relevant accomplishments raises perceived fit within seconds of a reviewer opening your resume.',
    });
  }

  // 4. Project Description Improvements
  const hasProjectsSection = resumeStats.detectedSections.includes('Projects');
  if (!hasProjectsSection || missingTech.length > 0) {
    suggestions.push({
      id: 'proj-detail',
      category: 'Project Description Improvements',
      priority: !hasProjectsSection ? 'High' : 'Medium',
      title: hasProjectsSection
        ? 'Connect project bullets to role-relevant technologies and outcomes'
        : 'Add a focused Projects section with real deliverables',
      whatToChange: hasProjectsSection
        ? `Clarify the exact stack, problem solved, and measurable result for each project. If you build new portfolio projects to close gaps such as ${missingTech.slice(0, 3).join(', ') || 'missing requirements'}, document real architecture choices and test results.`
        : 'Include 2–3 genuine academic, open-source, or personal projects stating the goal, tools used, your specific contribution, and the outcome or link.',
      why: 'Detailed projects provide credible proof of execution, especially when closing experience gaps or transitioning into a role.',
    });
  } else {
    suggestions.push({
      id: 'proj-polish',
      category: 'Project Description Improvements',
      priority: 'Low',
      title: 'Keep project descriptions concise and outcome-driven',
      whatToChange: 'Limit each project to 2–3 sharp bullets highlighting the real technical challenge, tools used, and verification results.',
      why: 'Concise technical storytelling improves readability and gives interviewers clear talking points.',
    });
  }

  // 5. Professional Summary Improvements
  const hasSummary = resumeStats.detectedSections.includes('Summary');
  suggestions.push({
    id: 'summary-tailor',
    category: 'Professional Summary Improvements',
    priority: !hasSummary || cosineSimilarity < 0.35 ? 'High' : 'Medium',
    title: hasSummary
      ? 'Align your professional summary to this specific posting'
      : 'Add a crisp 2–3 line professional summary at the top',
    whatToChange: hasSummary
      ? `Revise your opening summary so it names your genuine experience level, top 2–3 matched skills (${matchedTech.slice(0, 3).join(', ') || 'your core stack'}), and the specific problem domain highlighted in this role.`
      : `Write a concise summary above your Skills or Experience section referencing your real background and strongest relevant skills (${matchedTech.slice(0, 3).join(', ') || 'verified capabilities'}). Do not claim titles or years you do not hold.`,
    why: 'A tailored summary sets immediate context for your fit before the reader scans individual bullets.',
  });

  // 6. Formatting and Readability Suggestions
  const formattingIssues: string[] = [];
  if (resumeStats.wordCount < 200) {
    formattingIssues.push('your resume appears quite brief (under 200 words), which may omit valuable technical context');
  } else if (resumeStats.wordCount > 1100) {
    formattingIssues.push('your resume is lengthy (over 1,100 words); tighten older or lower-relevance bullets for quicker scanning');
  }
  if (resumeStats.missingStandardSections.length > 0) {
    formattingIssues.push(`standard section heading(s) not detected: ${resumeStats.missingStandardSections.join(', ')}`);
  }
  suggestions.push({
    id: 'format-clean',
    category: 'Formatting and Readability Suggestions',
    priority: formattingIssues.length > 0 ? 'Medium' : 'Low',
    title: formattingIssues.length > 0
      ? 'Standardize structure and document length'
      : 'Preserve clean, ATS-friendly single-column formatting',
    whatToChange:
      formattingIssues.length > 0
        ? `Address these structural checks: ${formattingIssues.join('; ')}. Stick to a single-column layout with standard fonts, plain bullet points, and text-selectable PDF or DOCX exports.`
        : 'Continue using a clean single-column layout with clear headings, consistent date formatting, and zero text embedded inside graphics or complex tables.',
    why: 'Simple hierarchy prevents parsing errors and makes the document effortless for hiring managers to scan quickly.',
  });

  // 7. Missing Job-Related Information
  const missingInfoItems: string[] = [];
  if (
    resumeStats.requiredYearsExperience !== null &&
    resumeStats.detectedYearsExperience === null
  ) {
    missingInfoItems.push(
      `the job asks for ${resumeStats.requiredYearsExperience}+ years of experience, but no explicit total years of experience statement was detected in your resume`
    );
  }
  if (
    resumeStats.requiredDegrees.length > 0 &&
    resumeStats.detectedDegrees.length === 0
  ) {
    missingInfoItems.push(
      `the posting references ${resumeStats.requiredDegrees.join(' / ')}, and no matching degree wording was found in your resume`
    );
  }
  if (/\b(portfolio|github|linkedin|publication|certification)\b/i.test(jobDescriptionText)) {
    missingInfoItems.push(
      'the posting mentions supporting credentials (such as GitHub, portfolio links, certifications, or publications)—include yours if you have them'
    );
  }

  suggestions.push({
    id: 'info-missing',
    category: 'Missing Job-Related Information',
    priority: missingInfoItems.length > 0 ? 'High' : 'Low',
    title:
      missingInfoItems.length > 0
        ? 'Clarify missing qualification details honestly'
        : 'Verify contact details, dates, and role context are complete',
    whatToChange:
      missingInfoItems.length > 0
        ? `Review these items: ${missingInfoItems.join('; ')}. Include only accurate, verifiable information (never invent credentials or dates).`
        : 'Confirm your resume lists consistent employment dates (month/year), location or remote eligibility, and relevant links (GitHub, portfolio, or LinkedIn) so recruiters can evaluate your profile smoothly.',
    why: 'Missing factual details can cause qualified candidates to be screened out simply because reviewers cannot confirm baseline eligibility.',
  });

  return suggestions;
}

export function analyzeResumeAgainstJob(input: {
  resumeText: string;
  jobDescriptionText: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: 'PDF' | 'DOCX';
  weights?: ScoringWeights;
}): AnalysisResult {
  const weights = input.weights ?? DEFAULT_WEIGHTS;
  const cleanedResume = cleanText(input.resumeText);
  const cleanedJd = cleanText(input.jobDescriptionText);

  const resumeSkillsAll = extractSkillsFromText(cleanedResume);
  const jdSkillsAll = extractSkillsFromText(cleanedJd);

  const resumeSkillNames = new Set(resumeSkillsAll.map((s) => s.name));
  const jdSkillNames = new Set(jdSkillsAll.map((s) => s.name));

  const matchedSkills: ExtractedSkill[] = jdSkillsAll
    .filter((s) => resumeSkillNames.has(s.name))
    .map(({ name, category, kind }) => ({ name, category, kind }));

  const missingSkills: MissingSkillDetail[] = jdSkillsAll
    .filter((s) => !resumeSkillNames.has(s.name))
    .map((skill) => {
      // Determine importance based on frequency in JD
      const escapedHits = skill.aliases.reduce((acc, alias) => {
        const rx = new RegExp(`(^|[^a-z0-9+#.])${escapeRegExp(alias.toLowerCase())}($|[^a-z0-9+#])`, 'gi');
        const m = cleanedJd.match(rx);
        return acc + (m ? m.length : 0);
      }, 0);
      const importance: 'High' | 'Medium' =
        skill.kind === 'technical' || escapedHits >= 2 ? 'High' : 'Medium';

      return {
        name: skill.name,
        category: skill.category,
        kind: skill.kind,
        importance,
        whyItMatters: skill.whyItMatters,
        learningDirection: skill.learningDirection,
      };
    })
    .sort((a, b) => (a.importance === b.importance ? a.name.localeCompare(b.name) : a.importance === 'High' ? -1 : 1));

  const extraResumeSkills: ExtractedSkill[] = resumeSkillsAll
    .filter((s) => !jdSkillNames.has(s.name))
    .map(({ name, category, kind }) => ({ name, category, kind }));

  // TF-IDF & Cosine Similarity
  const { cosineSimilarity, matchedTerms, missingTerms } = computeTfIdfCosineSimilarity(
    cleanedResume,
    cleanedJd
  );
  const totalTopTerms = matchedTerms.length + missingTerms.length;
  const keywordOverlapRatio = totalTopTerms > 0 ? matchedTerms.length / totalTopTerms : 0;

  // Component 1: Skills Match Score (50%)
  const skillsScoreRaw =
    jdSkillsAll.length > 0
      ? (matchedSkills.length / jdSkillsAll.length) * 100
      : keywordOverlapRatio * 100;
  const skillsScore = Math.round(Math.min(100, Math.max(0, skillsScoreRaw)));

  // Component 2: Keyword Coverage + TF-IDF Cosine Similarity (30%)
  // Combine direct top-term coverage (55%) with scaled cosine similarity (45%).
  // Note: TF-IDF cosine similarity between natural-language resume & JD typically tops ~0.65-0.75.
  const normalizedCosine = Math.min(1, cosineSimilarity / 0.65);
  const keywordCoverageScore = Math.round(
    Math.min(100, Math.max(0, (keywordOverlapRatio * 0.55 + normalizedCosine * 0.45) * 100))
  );

  // Component 3: Experience & Qualifications (20%)
  const resumeYears = extractYearsExperience(cleanedResume);
  const jdYears = extractYearsExperience(cleanedJd);
  const resumeDegrees = extractDegrees(cleanedResume);
  const jdDegrees = extractDegrees(cleanedJd);
  const quantifiedCount = countQuantifiedAchievements(cleanedResume);
  const actionVerbCount = detectActionVerbCount(cleanedResume);
  const { present: detectedSections, missing: missingStandardSections } =
    detectSections(cleanedResume);

  let expPoints = 0;

  // Years fit (up to 40 pts of experience component)
  if (jdYears === null) {
    expPoints += resumeYears !== null ? 36 : 28;
  } else if (resumeYears === null) {
    expPoints += 16;
  } else if (resumeYears >= jdYears) {
    expPoints += 40;
  } else {
    expPoints += Math.round((resumeYears / Math.max(1, jdYears)) * 34);
  }

  // Degree fit (up to 25 pts)
  const degreeRank: Record<string, number> = {
    "Bachelor's Degree": 1,
    "Master's Degree": 2,
    "PhD / Doctorate": 3,
  };
  const maxResumeDeg = Math.max(0, ...resumeDegrees.map((d) => degreeRank[d] ?? 0));
  const minJdDeg = jdDegrees.length > 0 ? Math.min(...jdDegrees.map((d) => degreeRank[d] ?? 0)) : 0;
  if (minJdDeg === 0) {
    expPoints += maxResumeDeg > 0 ? 25 : 20;
  } else if (maxResumeDeg >= minJdDeg) {
    expPoints += 25;
  } else if (maxResumeDeg > 0) {
    expPoints += 15;
  } else {
    expPoints += 8;
  }

  // Quantified achievements & action verbs (up to 20 pts)
  const impactPts = Math.min(12, quantifiedCount * 2.4) + Math.min(8, actionVerbCount * 1.1);
  expPoints += Math.round(impactPts);

  // Resume structural completeness (up to 15 pts)
  expPoints += Math.round((detectedSections.length / STANDARD_SECTIONS.length) * 15);

  const experienceScore = Math.round(Math.min(100, Math.max(0, expPoints)));

  // Normalize weights in case custom weights are supplied
  const weightSum = weights.skills + weights.keywords + weights.experience || 1;
  const normWeights: ScoringWeights = {
    skills: weights.skills / weightSum,
    keywords: weights.keywords / weightSum,
    experience: weights.experience / weightSum,
  };

  const skillsContribution = Math.round(skillsScore * normWeights.skills * 10) / 10;
  const keywordsContribution =
    Math.round(keywordCoverageScore * normWeights.keywords * 10) / 10;
  const experienceContribution =
    Math.round(experienceScore * normWeights.experience * 10) / 10;

  const atsScore = Math.round(
    Math.min(100, Math.max(0, skillsContribution + keywordsContribution + experienceContribution))
  );

  const tier = getScoreTier(atsScore);

  const wordCount = cleanedResume.split(/\s+/).filter(Boolean).length;
  const resumeStats: ResumeStats = {
    wordCount,
    characterCount: cleanedResume.length,
    detectedYearsExperience: resumeYears,
    requiredYearsExperience: jdYears,
    quantifiedAchievementsCount: quantifiedCount,
    detectedSections,
    missingStandardSections,
    detectedDegrees: resumeDegrees,
    requiredDegrees: jdDegrees,
  };

  const experienceObservations: ExperienceObservation[] = [];

  if (jdYears !== null) {
    if (resumeYears !== null && resumeYears >= jdYears) {
      experienceObservations.push({
        label: 'Years of Experience',
        status: 'met',
        detail: `Resume indicates approximately ${resumeYears}+ years, meeting the ${jdYears}+ year expectation in the job description.`,
      });
    } else if (resumeYears !== null) {
      experienceObservations.push({
        label: 'Years of Experience',
        status: 'partial',
        detail: `Resume indicates roughly ${resumeYears} year(s), compared with ${jdYears}+ years requested. Highlight project depth and measurable impact to bridge context.`,
      });
    } else {
      experienceObservations.push({
        label: 'Years of Experience',
        status: 'gap',
        detail: `The job description requests ${jdYears}+ years of experience, but no explicit total years figure was found in your resume text.`,
      });
    }
  } else {
    experienceObservations.push({
      label: 'Years of Experience',
      status: 'info',
      detail:
        resumeYears !== null
          ? `Resume indicates roughly ${resumeYears}+ years of experience; the job description does not specify a fixed year minimum.`
          : 'No fixed years-of-experience requirement was detected in the job description.',
    });
  }

  if (jdDegrees.length > 0) {
    if (maxResumeDeg >= minJdDeg) {
      experienceObservations.push({
        label: 'Education Alignment',
        status: 'met',
        detail: `Detected ${resumeDegrees.join(', ')}, aligning with the posting’s education criteria (${jdDegrees.join(', ')}).`,
      });
    } else {
      experienceObservations.push({
        label: 'Education Alignment',
        status: 'partial',
        detail: `The posting mentions ${jdDegrees.join(' / ')}, while your resume lists ${resumeDegrees.length ? resumeDegrees.join(', ') : 'no explicitly matched degree label'}.`,
      });
    }
  }

  experienceObservations.push({
    label: 'Measurable Impact',
    status: quantifiedCount >= 4 ? 'met' : quantifiedCount >= 1 ? 'partial' : 'gap',
    detail:
      quantifiedCount > 0
        ? `Detected ${quantifiedCount} quantified metric(s) or outcome statement(s) across your resume.`
        : 'No quantified metrics (%, $, counts, or scale figures) were detected. Adding real outcomes strengthens credibility.',
  });

  experienceObservations.push({
    label: 'Structure & Sections',
    status: missingStandardSections.length === 0 ? 'met' : 'partial',
    detail:
      missingStandardSections.length === 0
        ? `All standard ATS sections detected: ${detectedSections.join(', ')}.`
        : `Detected sections: ${detectedSections.join(', ') || 'None'}. Consider adding: ${missingStandardSections.join(', ')}.`,
  });

  const matchedSet = new Set(matchedSkills.map((s) => s.name));
  const categoryBreakdown = buildCategoryBreakdown(jdSkillsAll, matchedSet);

  const suggestions = buildSuggestions({
    matchedSkills,
    missingSkills,
    missingKeywords: missingTerms,
    resumeStats,
    experienceScore,
    actionVerbCount,
    cosineSimilarity,
    jobDescriptionText: cleanedJd,
  });

  const scoreExplanation =
    jdSkillsAll.length > 0
      ? `Your resume matched ${matchedSkills.length} of ${jdSkillsAll.length} extracted job skills (${skillsScore}%), achieved ${keywordCoverageScore}% on keyword coverage and TF-IDF similarity, and scored ${experienceScore}% on relevant experience and structure.`
      : `Because few standardized skills were explicitly listed in the job description, scoring leaned on TF-IDF keyword alignment (${keywordCoverageScore}%) and experience/structure checks (${experienceScore}%).`;

  const priorities: string[] = [];
  if (missingSkills.length > 0) {
    priorities.push(
      `Address top missing skills honestly: prioritize learning or clearly documenting ${missingSkills.slice(0, 3).map((s) => s.name).join(', ')}.`
    );
  }
  if (missingTerms.length > 0) {
    priorities.push(
      `Weave relevant missing phrasing (${missingTerms.slice(0, 3).join(', ')}) into existing bullets where it accurately reflects your work.`
    );
  }
  if (quantifiedCount < 3) {
    priorities.push(
      'Strengthen your experience bullets with verified numbers (scale, time saved, accuracy, or percentage impact).'
    );
  }
  if (priorities.length === 0) {
    priorities.push(
      'Tailor your top 2-line summary and bullet ordering specifically to this team’s priorities before submitting.'
    );
  }

  return {
    fileName: input.fileName,
    fileSizeBytes: input.fileSizeBytes,
    fileType: input.fileType,
    atsScore,
    tier,
    scoreExplanation,
    breakdown: {
      skillsScore,
      keywordCoverageScore,
      experienceScore,
      cosineSimilarity: Math.round(cosineSimilarity * 1000) / 1000,
      keywordOverlapRatio: Math.round(keywordOverlapRatio * 1000) / 1000,
      weights: normWeights,
      skillsContribution,
      keywordsContribution,
      experienceContribution,
    },
    matchedSkills,
    missingSkills,
    extraResumeSkills,
    matchedKeywords: matchedTerms.slice(0, 18),
    missingKeywords: missingTerms.slice(0, 18),
    categoryBreakdown,
    suggestions,
    experienceObservations,
    resumeStats,
    finalRecommendation: {
      assessment: tier.recommendationLabel,
      headline:
        tier.recommendationLabel === 'Strong Match'
          ? 'You are well positioned to apply now.'
          : tier.recommendationLabel === 'Good Match'
          ? 'Apply after a quick round of targeted tailoring.'
          : tier.recommendationLabel === 'Moderate Match'
          ? 'Close key gaps and clarify your relevant experience first.'
          : 'Substantial tailoring or upskilling is recommended before applying.',
      summary: tier.summary,
      priorities,
    },
    methodologyNote:
      'Scoring uses transparent, configurable estimates (50% skills matching, 30% TF-IDF & keyword coverage, 20% experience & qualifications). These weights are guidance tools and do not represent the proprietary formula of any commercial ATS vendor.',
  };
}
