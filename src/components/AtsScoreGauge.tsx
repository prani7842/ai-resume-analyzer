import { useEffect, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import type { AnalysisResult } from '../types/analysis';

interface AtsScoreGaugeProps {
  result: AnalysisResult;
}

export function AtsScoreGauge({ result }: AtsScoreGaugeProps) {
  const { atsScore, tier, scoreExplanation, breakdown } = result;
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAnimatedScore(atsScore);
      return;
    }
    const timer = window.setTimeout(() => {
      setAnimatedScore(atsScore);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [atsScore]);

  const size = 212;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (animatedScore / 100) * circumference;

  const TierIcon =
    tier.key === 'strong'
      ? CheckCircle2
      : tier.key === 'good'
      ? Info
      : tier.key === 'needs_improvement'
      ? AlertTriangle
      : XCircle;

  const breakdownRows = [
    {
      label: 'Skills Matching',
      weightLabel: `${Math.round(breakdown.weights.skills * 100)}% weight`,
      score: breakdown.skillsScore,
      contribution: breakdown.skillsContribution,
      barColor: '#2563EB',
    },
    {
      label: 'Keyword Coverage & TF-IDF',
      weightLabel: `${Math.round(breakdown.weights.keywords * 100)}% weight`,
      score: breakdown.keywordCoverageScore,
      contribution: breakdown.keywordsContribution,
      barColor: '#6D28D9',
    },
    {
      label: 'Experience & Qualifications',
      weightLabel: `${Math.round(breakdown.weights.experience * 100)}% weight`,
      score: breakdown.experienceScore,
      contribution: breakdown.experienceContribution,
      barColor: '#0D9488',
    },
  ];

  return (
    <section
      aria-labelledby="ats-score-heading"
      className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-200/80"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
        <h2
          id="ats-score-heading"
          className="font-display text-xl font-bold tracking-tight text-slate-900"
        >
          ATS Compatibility Score
        </h2>
        <span className="text-xs font-medium text-slate-500">
          {result.fileName} · {result.fileType}
        </span>
      </div>

      <div className="grid items-center gap-8 md:grid-cols-[240px_1fr]">
        <div className="flex flex-col items-center justify-center">
          <div className="relative flex h-[212px] w-[212px] items-center justify-center">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90"
              role="img"
              aria-label={`ATS compatibility score: ${atsScore} out of 100, ${tier.label}`}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={tier.colorHex}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 700ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="font-mono text-5xl font-semibold tracking-tight text-slate-900 tabular-nums"
                data-testid="ats-score-value"
              >
                {atsScore}
              </span>
              <span className="mt-0.5 font-mono text-sm font-medium text-slate-400 tabular-nums">
                / 100
              </span>
            </div>
          </div>

          <div
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold"
            style={{ color: tier.colorHex }}
          >
            <TierIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{tier.label}</span>
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <p className="max-w-2xl text-base leading-relaxed text-slate-700 [text-wrap:pretty]">
            {scoreExplanation}
          </p>

          <div className="mt-6 space-y-5">
            {breakdownRows.map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium text-slate-900">{row.label}</span>
                    <span className="text-xs text-slate-500">{row.weightLabel}</span>
                  </div>
                  <div className="font-mono text-sm tabular-nums text-slate-700">
                    <span className="font-semibold text-slate-900">{row.score}%</span>
                    <span className="ml-2 text-xs text-slate-500">
                      (+{row.contribution.toFixed(1)} pts)
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${Math.max(0, Math.min(100, row.score))}%`,
                      backgroundColor: row.barColor,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs leading-relaxed text-slate-500">
            {result.methodologyNote}
          </p>
        </div>
      </div>

      {/* Color-band reference legend */}
      <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
          <span className="font-mono tabular-nums">0–39</span>
          <span>Low Match</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" aria-hidden="true" />
          <span className="font-mono tabular-nums">40–59</span>
          <span>Needs Improvement</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
          <span className="font-mono tabular-nums">60–79</span>
          <span>Good Match</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
          <span className="font-mono tabular-nums">80–100</span>
          <span>Strong Match</span>
        </div>
      </div>
    </section>
  );
}
