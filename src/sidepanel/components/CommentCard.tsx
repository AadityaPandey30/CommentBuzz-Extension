import { useState } from "react";
import type { GeneratedCommentResult } from "../lib/types";

function scoreColor(score: number): string {
  if (score >= 80) return "bg-green-100 text-green-700";
  if (score >= 60) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export default function CommentCard({ result }: { result: GeneratedCommentResult }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(result.comment);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
          {result.theme || result.strategy}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${scoreColor(result.score.overall)}`}>
          {result.score.overall}/100
        </span>
      </div>

      <p className="mb-3 text-sm leading-relaxed text-slate-800">{result.comment}</p>

      <div className="mb-3 grid grid-cols-5 gap-1 text-center text-[10px] text-slate-500">
        <ScoreCell label="Relevance" value={result.score.relevance} />
        <ScoreCell label="Original" value={result.score.originality} />
        <ScoreCell label="Value" value={result.score.valueAdded} />
        <ScoreCell label="Authentic" value={result.score.authenticity} />
        <ScoreCell label="Reply" value={result.score.replyLikelihood} />
      </div>

      <button
        onClick={handleCopy}
        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
      >
        {copied ? "Copied!" : "Copy comment"}
      </button>
    </div>
  );
}

function ScoreCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="font-semibold text-slate-700">{value}</span>
      <span>{label}</span>
    </div>
  );
}
