import { ArrowRight, CheckCircle2, Info, AlertTriangle, XCircle } from 'lucide-react';
import type { AnalysisResult } from '../types/analysis';

interface FinalRecommendationProps {
  result: AnalysisResult;
  onReset: () => void;
}

export function FinalRecommendation({ result, onReset }: FinalRecommendationProps) {
  const { finalRecommendation, tier } = result;

  const Icon =
    tier.key === 'strong'
      ? CheckCircle2
      : tier.key === 'good'
      ? Info
      : tier.key === 'needs_improvement'
      ? AlertTriangle
      : XCircle;

  const surfaceTint =
    tier.key === 'strong'
      ? 'bg-emerald-50/70 ring-emerald-200/80'
      : tier.key === 'good'
      ? 'bg-blue-50/70 ring-blue-200/80'
      : tier.key === 'needs_improvement'
      ? 'bg-orange-50/70 ring-orange-200/80'
      : 'bg-red-50/70 ring-red-200/80';

  return (
    <section
      aria-labelledby="final-recommendation-heading"
      className={`rounded-2xl p-6 sm:p-8 ring-1 ${surfaceTint}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: tier.colorHex }}>
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Final Recommendation · {finalRecommendation.assessment}</span>
          </div>
          <h2
            id="final-recommendation-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            {finalRecommendation.headline}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {finalRecommendation.summary}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-lg bg-white px-5 py-2 text-sm font-medium text-slate-800 shadow-xs ring-1 ring-slate-300 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Analyze Another Resume
        </button>
      </div>

      <div className="mt-6 border-t border-slate-900/10 pt-5">
        <h3 className="text-xs font-semibold text-slate-600">
          What to prioritize before applying
        </h3>
        <ul className="mt-3 space-y-2.5">
          {finalRecommendation.priorities.map((priority) => (
            <li key={priority} className="flex items-start gap-2.5 text-sm text-slate-800">
              <ArrowRight
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: tier.colorHex }}
                aria-hidden="true"
              />
              <span>{priority}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
