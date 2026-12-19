export type ScoreTierKey = 'low' | 'needs_improvement' | 'good' | 'strong';

export type SkillCategory =
  | 'Programming Languages'
  | 'Frameworks & Libraries'
  | 'Data & Machine Learning'
  | 'Cloud & DevOps'
  | 'Databases'
  | 'Tools & Methodologies'
  | 'Design & Product'
  | 'Soft Skills';

export interface SkillDefinition {
  name: string;
  aliases: string[];
  category: SkillCategory;
  kind: 'technical' | 'soft';
  whyItMatters: string;
  learningDirection: string;
}

export interface ExtractedSkill {
  name: string;
  category: SkillCategory;
  kind: 'technical' | 'soft';
}

export interface MissingSkillDetail extends ExtractedSkill {
  importance: 'High' | 'Medium';
  whyItMatters: string;
  learningDirection: string;
}

export interface ScoringWeights {
  skills: number;
  keywords: number;
  experience: number;
}

export interface ScoreBreakdown {
  skillsScore: number;
  keywordCoverageScore: number;
  experienceScore: number;
  cosineSimilarity: number; // 0 to 1
  keywordOverlapRatio: number; // 0 to 1
  weights: ScoringWeights;
  skillsContribution: number;
  keywordsContribution: number;
  experienceContribution: number;
}

export interface ImprovementSuggestion {
  id: string;
  category:
    | 'Important Keywords to Add'
    | 'Technical Skills to Highlight'
    | 'Experience Section Improvements'
    | 'Project Description Improvements'
    | 'Professional Summary Improvements'
    | 'Formatting and Readability Suggestions'
    | 'Missing Job-Related Information';
  priority: 'High' | 'Medium' | 'Low';
  title: string;
  whatToChange: string;
  why: string;
}

export interface ExperienceObservation {
  label: string;
  status: 'met' | 'partial' | 'gap' | 'info';
  detail: string;
}

export interface ResumeStats {
  wordCount: number;
  characterCount: number;
  detectedYearsExperience: number | null;
  requiredYearsExperience: number | null;
  quantifiedAchievementsCount: number;
  detectedSections: string[];
  missingStandardSections: string[];
  detectedDegrees: string[];
  requiredDegrees: string[];
}

export interface CategoryMatchStat {
  category: string;
  matched: number;
  missing: number;
  total: number;
  matchPercentage: number;
}

export interface AnalysisResult {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'PDF' | 'DOCX';
  atsScore: number;
  tier: {
    key: ScoreTierKey;
    label: string;
    recommendationLabel: 'Strong Match' | 'Good Match' | 'Moderate Match' | 'Low Match';
    colorHex: string;
    summary: string;
  };
  scoreExplanation: string;
  breakdown: ScoreBreakdown;
  matchedSkills: ExtractedSkill[];
  missingSkills: MissingSkillDetail[];
  extraResumeSkills: ExtractedSkill[];
  matchedKeywords: string[];
  missingKeywords: string[];
  categoryBreakdown: CategoryMatchStat[];
  suggestions: ImprovementSuggestion[];
  experienceObservations: ExperienceObservation[];
  resumeStats: ResumeStats;
  finalRecommendation: {
    assessment: 'Strong Match' | 'Good Match' | 'Moderate Match' | 'Low Match';
    headline: string;
    summary: string;
    priorities: string[];
  };
  methodologyNote: string;
}
