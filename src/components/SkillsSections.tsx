import { AlertTriangle, BookOpen, CheckCircle2 } from 'lucide-react';
import type { ExtractedSkill, MissingSkillDetail } from '../types/analysis';

interface SkillsSectionsProps {
  matchedSkills: ExtractedSkill[];
  missingSkills: MissingSkillDetail[];
}

export function SkillsSections({ matchedSkills, missingSkills }: SkillsSectionsProps) {
  return (
    <div className="space-y-8">
      {/* Matched Skills */}
      <section
        aria-labelledby="matched-skills-heading"
        className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-200/80"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="matched-skills-heading"
              className="font-display text-xl font-bold tracking-tight text-slate-900"
            >
              Skills You Already Have
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Verified skills detected in both your resume and the job description.
            </p>
          </div>
          <span className="font-mono text-sm font-medium tabular-nums text-emerald-700">
            {matchedSkills.length} matched
          </span>
        </div>

        {matchedSkills.length > 0 ? (
          <ul className="flex flex-wrap gap-2.5" aria-label="Matched skills">
            {matchedSkills.map((skill) => (
              <li
                key={skill.name}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200/80"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>{skill.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-600">
            No standardized skills from the job description were directly matched in your resume text. Check the keyword and skill improvement recommendations below.
          </p>
        )}
      </section>

      {/* Missing Skills */}
      <section
        aria-labelledby="missing-skills-heading"
        className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-200/80"
      >
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="missing-skills-heading"
              className="font-display text-xl font-bold tracking-tight text-slate-900"
            >
              Skills You Need to Improve
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Job-relevant skills not found in your resume. We never assume you hold a skill unless it appears in your document.
            </p>
          </div>
          <span className="font-mono text-sm font-medium tabular-nums text-orange-700">
            {missingSkills.length} missing
          </span>
        </div>

        {missingSkills.length > 0 ? (
          <>
            <ul className="mb-6 flex flex-wrap gap-2.5" aria-label="Missing skills">
              {missingSkills.map((skill) => {
                const isHigh = skill.importance === 'High';
                return (
                  <li
                    key={skill.name}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ${
                      isHigh
                        ? 'bg-red-50 text-red-800 ring-red-200/80'
                        : 'bg-orange-50 text-orange-800 ring-orange-200/80'
                    }`}
                  >
                    <AlertTriangle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isHigh ? 'text-red-600' : 'text-orange-600'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{skill.name}</span>
                  </li>
                );
              })}
            </ul>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {missingSkills.map((skill) => (
                <div key={`detail-${skill.name}`} className="py-5 first:pt-5 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {skill.name}
                    </h3>
                    <span className="text-xs font-medium text-slate-500">
                      {skill.category} ·{' '}
                      <span
                        className={
                          skill.importance === 'High'
                            ? 'text-red-700 font-semibold'
                            : 'text-orange-700 font-semibold'
                        }
                      >
                        {skill.importance} priority
                      </span>
                    </span>
                  </div>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        Why it matters for this job
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {skill.whyItMatters}
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <BookOpen className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                        <span>Suggested learning direction</span>
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {skill.learningDirection}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-emerald-700">
            Every standardized skill detected in this job description was also found in your resume.
          </p>
        )}
      </section>
    </div>
  );
}
