import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, RotateCcw, FileSearch } from 'lucide-react';
import { ResumeUploadCard } from './components/ResumeUploadCard';
import { JobDescriptionCard } from './components/JobDescriptionCard';
import { AtsScoreGauge } from './components/AtsScoreGauge';
import { SkillsSections } from './components/SkillsSections';
import { SuggestionsSection } from './components/SuggestionsSection';
import { JobMatchAnalysis } from './components/JobMatchAnalysis';
import { FinalRecommendation } from './components/FinalRecommendation';
import type { AnalysisResult } from './types/analysis';

const PROGRESS_MESSAGES = [
  'Extracting text from your uploaded resume...',
  'Cleaning and tokenizing resume and job description...',
  'Matching technical and soft skills against requirements...',
  'Computing TF-IDF cosine similarity and keyword coverage...',
  'Generating personalized improvement suggestions...',
];

export default function App() {
  // Strictly session-only in-memory React state (no localStorage, sessionStorage, or cookies).
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressIndex, setProgressIndex] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const resultsRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isAnalyzing) return;
    setProgressIndex(0);
    const interval = window.setInterval(() => {
      setProgressIndex((prev) =>
        prev < PROGRESS_MESSAGES.length - 1 ? prev + 1 : prev
      );
    }, 650);
    return () => window.clearInterval(interval);
  }, [isAnalyzing]);

  useEffect(() => {
    // Cleanup any in-flight request when unmounting
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const hasSessionData = Boolean(
    resumeFile || jobDescription.length > 0 || result || fileError || jdError || analysisError
  );

  const handleFileSelect = (file: File) => {
    setResumeFile(file);
    setFileError(null);
    setAnalysisError(null);
  };

  const handleFileRemove = () => {
    setResumeFile(null);
    setFileError(null);
    setAnalysisError(null);
    setResult(null);
  };

  const handleFileValidationError = (message: string) => {
    setFileError(message);
  };

  const handleJdChange = (value: string) => {
    setJobDescription(value);
    if (jdError && value.trim().length >= 20) {
      setJdError(null);
    }
    if (analysisError) {
      setAnalysisError(null);
    }
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsAnalyzing(false);
    setResumeFile(null);
    setJobDescription('');
    setFileError(null);
    setJdError(null);
    setAnalysisError(null);
    setResult(null);
    setProgressIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyze = async () => {
    if (isAnalyzing) return;

    let hasError = false;
    setAnalysisError(null);

    if (!resumeFile) {
      setFileError('Please upload your resume in PDF or DOCX format before analyzing.');
      hasError = true;
    } else {
      setFileError(null);
    }

    const trimmedJd = jobDescription.trim();
    if (!trimmedJd) {
      setJdError('Please paste the job description before analyzing.');
      hasError = true;
    } else if (trimmedJd.length < 20) {
      setJdError('Please paste a more complete job description (at least 20 characters).');
      hasError = true;
    } else {
      setJdError(null);
    }

    if (hasError || !resumeFile) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      formData.append('jobDescription', trimmedJd);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
        cache: 'no-store',
        signal: controller.signal,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Unable to analyze your resume right now. Please try again.'
        );
      }

      setResult(data as AnalysisResult);

      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during analysis. Please try again.'
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setIsAnalyzing(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Minimal single-row utility header */}
      <header className="w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
              <FileSearch className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900">
              AI Resume Analyzer
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            disabled={!hasSessionData && !isAnalyzing}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium text-slate-600 ring-1 ring-slate-200 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Analysis
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        {/* 1 & 2. Heading and Subtitle */}
        <section className="mx-auto max-w-2xl text-center">
          <h1
            className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            AI Resume Analyzer
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Analyze your resume against any job description and discover how to improve your chances of getting shortlisted.
          </p>
        </section>

        {/* 3 & 4. Input Section (Upload Resume + Job Description) */}
        <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-2">
          <ResumeUploadCard
            file={resumeFile}
            error={fileError}
            disabled={isAnalyzing}
            onFileSelect={handleFileSelect}
            onFileRemove={handleFileRemove}
            onValidationError={handleFileValidationError}
          />
          <JobDescriptionCard
            value={jobDescription}
            error={jdError}
            disabled={isAnalyzing}
            onChange={handleJdChange}
          />
        </div>

        {/* 5. Analyze Button */}
        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isAnalyzing}
            aria-busy={isAnalyzing}
            className="inline-flex min-h-[54px] w-full max-w-md items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-8 py-3.5 font-display text-base font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:from-blue-700 hover:to-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Analyzing Resume...</span>
              </>
            ) : (
              <span>Analyze Resume</span>
            )}
          </button>

          {isAnalyzing && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 text-sm font-medium text-blue-700"
            >
              {PROGRESS_MESSAGES[progressIndex]}
            </p>
          )}

          {analysisError && !isAnalyzing && (
            <div
              role="alert"
              className="mt-4 flex w-full max-w-xl items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{analysisError}</span>
            </div>
          )}

          {!isAnalyzing && !result && !analysisError && (
            <p className="mt-3 text-xs text-slate-500">
              Temporary session only — uploaded resumes and results are processed in memory and never saved permanently.
            </p>
          )}
        </div>

        {/* 6–11. Results Section (Appears BELOW inputs on the SAME PAGE) */}
        {result && !isAnalyzing && (
          <div
            ref={resultsRef}
            aria-label="Resume analysis results"
            className="mt-14 space-y-8 scroll-mt-6"
          >
            {/* 6. ATS Score */}
            <AtsScoreGauge result={result} />

            {/* 7 & 8. Matched Skills + Missing Skills */}
            <SkillsSections
              matchedSkills={result.matchedSkills}
              missingSkills={result.missingSkills}
            />

            {/* 9. Resume Improvement Suggestions */}
            <SuggestionsSection suggestions={result.suggestions} />

            {/* 10. Job Match Analysis */}
            <JobMatchAnalysis result={result} />

            {/* 11. Final Recommendation */}
            <FinalRecommendation result={result} onReset={handleReset} />
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-xs leading-relaxed text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            AI Resume Analyzer — Scores are transparent estimates (50% skills, 30% keywords &amp; TF-IDF, 20% experience).
          </p>
          <p>No database, browser storage, or cookies used for resume data.</p>
        </div>
      </footer>
    </div>
  );
}
