import { useState } from "react";
import { getCurrentPost } from "../lib/contentScript";
import { analyzePost, generateComments, ApiError } from "../lib/api";
import type { ExtractedPost, PostAnalysisResult, GeneratedCommentResult } from "../lib/types";
import AnalysisCard from "./AnalysisCard";
import CommentCard from "./CommentCard";

type Status = "idle" | "reading" | "analyzing" | "generating" | "done" | "error";

export default function AnalyzeTab() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [post, setPost] = useState<ExtractedPost | null>(null);
  const [postHash, setPostHash] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PostAnalysisResult | null>(null);
  const [comments, setComments] = useState<GeneratedCommentResult[]>([]);

  async function runFullPipeline() {
    setError(null);
    setComments([]);
    setAnalysis(null);

    try {
      setStatus("reading");
      const currentPost = await getCurrentPost();
      setPost(currentPost);

      setStatus("analyzing");
      const { postHash: hash, analysis: result } = await analyzePost(currentPost);
      setPostHash(hash);
      setAnalysis(result);

      setStatus("generating");
      const generated = await generateComments({
        postHash: hash,
        post: currentPost,
        analysis: result,
      });
      setComments(generated.comments);
      setStatus("done");
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong");
      setStatus("error");
    }
  }

  async function handleRegenerate() {
    if (!post || !postHash || !analysis) return;
    setError(null);
    setStatus("generating");
    try {
      const generated = await generateComments({ postHash, post, analysis });
      setComments(generated.comments);
      setStatus("done");
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong");
      setStatus("error");
    }
  }

  const isBusy = status === "reading" || status === "analyzing" || status === "generating";

  return (
    <div className="flex flex-col gap-4 p-4">
      <button
        onClick={runFullPipeline}
        disabled={isBusy}
        className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {status === "reading" && "Reading post..."}
        {status === "analyzing" && "Analyzing..."}
        {status === "generating" && "Writing comments..."}
        {(status === "idle" || status === "done" || status === "error") && "Analyze Current Post"}
      </button>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {analysis && <AnalysisCard analysis={analysis} />}

      {comments.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Comment Suggestions</h3>
            <button
              onClick={handleRegenerate}
              disabled={isBusy}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Regenerate
            </button>
          </div>
          {comments.map((c, i) => (
            <CommentCard key={i} result={c} />
          ))}
        </div>
      )}
    </div>
  );
}
