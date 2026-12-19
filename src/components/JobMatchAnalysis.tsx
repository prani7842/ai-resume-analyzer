import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, CircleAlert, Info, MinusCircle } from 'lucide-react';
import type { AnalysisResult } from '../types/analysis';

interface JobMatchAnalysisProps {
  result: AnalysisResult;
}

export function JobMatchAnalysis({ result }: JobMatchAnalysisProps) {
  const {
    breakdown,
    matchedSkills,
    missingSkills,
    missingKeywords,
    categoryBreakdown,
    experienceObservations,
    resumeStats,
  } = result;

  const relevancePercent = Math.round(breakdown.cosineSimilarity * 100);
  const totalSkills = matchedSkills.length + missingSkills.length;
  const skillCoverageText =
    totalSkills > 0 ? `${matchedSkills.length}/${totalSkills}` : 'N/A';

  const SHORT_CATEGORY_LABELS: Record<string, string> = {
    'Programming Languages': 'Languages',
    'Frameworks & Libraries': 'Frameworks',
    'Data & Machine Learning': 'Data & ML',
    'Cloud & DevOps': 'Cloud & DevOps',
    Databases: 'Databases',
    'Tools & Methodologies': 'Tools & Methods',
    'Design & Product': 'Design & Product',
    'Soft Skills': 'Soft Skills',
  };

  const chartData = categoryBreakdown.map((item) => ({
    name: SHORT_CATEGORY_LABELS[item.category] ?? item.category,
    fullCategory: item.category,
    Matched: item.matched,
    Missing: item.missing,
    matchPercentage: item.matchPercentage,
  }));

  const stats = [
    {
      label: 'Resume Relevance',
      value: `${relevancePercent}%`,
      sub: 'TF-IDF cosine similarity',
    },
    {
      label: 'Required Skills Matched',
      value: skillCoverageText,
      sub: `${breakdown.skillsScore}% coverage`,
    },
    {
      label: 'Missing Skills',
      value: String(missingSkills.length),
      sub: missingSkills.length === 0 ? 'No major skill gaps' : 'Review details above',
    },
    {
      label: 'Resume Length',
      value: `${resumeStats.wordCount.toLocaleString()}`,
      sub: 'Extracted words',
    },
  ];

  return (
    <section
      aria-labelledby="job-match-heading"
      className="rounded-2xl bg-white p-6 sm:p-8 shadow-sm ring-1 ring-slate-200/80"
    >
      <div className="mb-6 border-b border-slate-100 pb-4">
        <h2
          id="job-match-heading"
          className="font-display text-xl font-bold tracking-tight text-slate-900"
        >
          Job Match Analysis
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Quantitative comparison of text similarity, skill categories, missing keywords, and experience signals.
        </p>
      </div>

      {/* Key metrics strip — clean hairline separation, no nested card boxes */}
      <dl className="grid grid-cols-2 gap-6 border-b border-slate-100 pb-6 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt className="text-xs font-medium text-slate-500">{stat.label}</dt>
            <dd className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {stat.value}
            </dd>
            <p className="mt-0.5 text-xs text-slate-500">{stat.sub}</p>
          </div>
        ))}
      </dl>

      {/* Visual Chart: Skill Category Coverage */}
      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Skill Coverage by Category
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Comparison of matched vs. missing skills detected from the job description.
          </p>

          {chartData.length > 0 ? (
            <div className="mt-4 h-[270px] w-full" data-testid="category-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    tick={{ fontSize: 12, fill: '#334155' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F1F5F9' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#0F172A',
                    }}
                    labelFormatter={(_label, payload) =>
                      String(payload?.[0]?.payload?.fullCategory ?? _label)
                    }
                  />
                  <Bar dataKey="Matched" stackId="a" fill="#16A34A" radius={[0, 0, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="Missing" stackId="a" fill="#EA580C" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 flex h-[200px] items-center justify-center rounded-xl bg-slate-50 px-6 text-center text-sm text-slate-500">
              No categorized skills were extracted from this job description to plot.
            </div>
          )}

          <div className="mt-2 flex items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#16A34A]" aria-hidden="true" />
              Matched
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#EA580C]" aria-hidden="true" />
              Missing
            </span>
          </div>
        </div>

        {/* Missing Keywords + Experience Observations */}
        <div className="flex flex-col gap-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Important Keywords Missing
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              High-weight terms from the job description absent from your resume.
            </p>
            {missingKeywords.length > 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {missingKeywords.slice(0, 14).join(' · ')}
              </p>
            ) : (
              <p className="mt-3 text-sm text-emerald-700">
                All top weighted keywords from the job description appear in your resume.
              </p>
            )}
          </div>

          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Relevant Experience Observations
            </h3>
            <ul className="mt-3 space-y-3">
              {experienceObservations.map((obs) => {
                const Icon =
                  obs.status === 'met'
                    ? CheckCircle2
                    : obs.status === 'partial'
                    ? CircleAlert
                    : obs.status === 'gap'
                    ? MinusCircle
                    : Info;
                const iconClass =
                  obs.status === 'met'
                    ? 'text-emerald-600'
                    : obs.status === 'partial'
                    ? 'text-orange-600'
                    : obs.status === 'gap'
                    ? 'text-red-600'
                    : 'text-blue-600';

                return (
                  <li key={obs.label} className="flex items-start gap-2.5 text-sm">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
                    <div>
                      <span className="font-semibold text-slate-900">{obs.label}: </span>
                      <span className="text-slate-700">{obs.detail}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
