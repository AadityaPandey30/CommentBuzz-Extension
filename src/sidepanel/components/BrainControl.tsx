import { useEffect, useState } from "react";
import { getBrainDigest, refreshBrainDigest, brainDashboardUrl, ApiError } from "../lib/api";

export default function BrainControl() {
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    getBrainDigest()
      .then((digest) => setPendingCount(digest.pendingInsightCount))
      .catch(() => setPendingCount(null));
  }, []);

  async function handleUpdateBrain() {
    setUpdating(true);
    setMessage(null);
    try {
      const result = await refreshBrainDigest();
      setPendingCount(result.pendingInsightCount);
      setMessage(`Updated with ${result.processedCount} post${result.processedCount === 1 ? "" : "s"}.`);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Failed to update brain");
    } finally {
      setUpdating(false);
      setTimeout(() => setMessage(null), 3000);
    }
  }

  return (
    <div className="ml-auto flex items-center gap-2 px-2">
      {message && <span className="text-xs text-slate-400">{message}</span>}
      <button
        onClick={handleUpdateBrain}
        disabled={updating || !pendingCount}
        title={
          pendingCount
            ? `${pendingCount} newly analyzed post${pendingCount === 1 ? "" : "s"} not yet in the brain`
            : "Nothing new to fold in yet"
        }
        className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
      >
        {updating ? "Updating..." : pendingCount ? `Update Brain (${pendingCount})` : "Update Brain"}
      </button>
      <a
        href={brainDashboardUrl()}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-brand-600 underline underline-offset-2"
      >
        View Brain
      </a>
    </div>
  );
}
