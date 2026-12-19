import { ShieldCheck } from 'lucide-react';
import type { ImprovementSuggestion } from '../types/analysis';

interface SuggestionsSectionProps {
  suggestions: ImprovementSuggestion[];
}

export function SuggestionsSection({ suggestions }: SuggestionsSectionProps) {
  return (
    <section
      aria-labelledby="suggestions-heading"
      className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-200/80"
    >
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2
            id="suggestions-heading"
            className="font-display text-xl font-bold tracking-tight text-slate-900"
          >
            How to Improve Your Resume
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Targeted edits tailored to your uploaded resume and this job description.
          </p>
        </div>
        <span className="font-mono text-sm font-medium tabular-nums text-slate-500">
          {suggestions.length} action areas
        </span>
      </div>

      <ol className="divide-y divide-slate-100">
        {suggestions.map((item, idx) => {
          const priorityColor =
            item.priority === 'High'
              ? 'text-red-700'
              : item.priority === 'Medium'
              ? 'text-blue-700'
              : 'text-slate-600';

          return (
            <li key={item.id} className="py-5 first:pt-2 last:pb-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-400">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {item.category}
                  </h3>
                </div>
                <span className={`text-xs font-semibold ${priorityColor}`}>
                  {item.priority} priority
                </span>
              </div>

              <p className="mt-2 pl-7 text-sm font-medium text-slate-800">
                {item.title}
              </p>

              <div className="mt-3 grid gap-4 pl-7 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">What to change</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {item.whatToChange}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Why it matters</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {item.why}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex items-start gap-2.5 border-t border-slate-100 pt-5 text-xs leading-relaxed text-slate-600">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
        <p>
          Honesty safeguard: Only add skills, keywords, metrics, or responsibilities that genuinely reflect your real experience. Do not fabricate achievements or claim tools you have not used.
        </p>
      </div>
    </section>
  );
}
