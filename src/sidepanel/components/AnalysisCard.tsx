import type { PostAnalysisResult } from "../lib/types";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] uppercase tracking-wide text-slate-400">{label}</span>
      <span className="text-sm text-slate-800">{value}</span>
    </div>
  );
}

export default function AnalysisCard({ analysis }: { analysis: PostAnalysisResult }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">AI Analysis</h3>
        <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-medium text-white">
          {analysis.recommendedStrategy.replace(/_/g, " ")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Row label="Topic" value={analysis.mainTopic} />
        <Row label="Subtopic" value={analysis.subtopic} />
        <Row label="Tone" value={analysis.tone} />
        <Row label="Emotion" value={analysis.emotion} />
        <Row label="Intent" value={analysis.intent} />
        <Row label="Audience" value={analysis.targetAudience} />
      </div>

      <div className="mt-3 flex flex-col gap-2">
        <Row label="Hook" value={analysis.hook} />
        <Row label="Why it performs well" value={analysis.whyItPerformsWell} />
        <Row
          label="Invites discussion"
          value={analysis.invitesDiscussion ? "Yes" : "No"}
        />
        <Row label="What would add value" value={analysis.valuableResponseDescription} />
      </div>
    </div>
  );
}
