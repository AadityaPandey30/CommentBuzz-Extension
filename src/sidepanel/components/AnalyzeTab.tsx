import { useState } from "react";
import { getCurrentPost } from "../lib/contentScript";
import { analyzePost, generateComments, ApiError } from "../lib/api";
import type { ExtractedPost, PostAnalysisResult, GeneratedCommentResult } from "../lib/types";
import AnalysisCard from "./AnalysisCard";
import CommentCard from "./CommentCard";

type AnalyzeStatus = "idle" | "reading" | "analyzing" | "done" | "error";
type CommentStatus = "idle" | "generating" | "done" | "error";

export default function AnalyzeTab() {
  const [analyzeStatus, setAnalyzeStatus] = useState<AnalyzeStatus>("idle");
  const [commentStatus, setCommentStatus] = useState<CommentStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [post, setPost] = useState<ExtractedPost | null>(null);
  const [postHash, setPostHash] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PostAnalysisResult | null>(null);
  const [comments, setComments] = useState<GeneratedCommentResult[]>([]);

  async function handleAnalyze() {
    setError(null);
    setCommentError(null);
    setComments([]);
    setAnalysis(null);
    setCommentStatus("idle");

    try {
      setAnalyzeStatus("reading");
      const currentPost = await getCurrentPost();
      setPost(currentPost);

      setAnalyzeStatus("analyzing");
      const { postHash: hash, analysis: result } = await analyzePost(currentPost);
      setPostHash(hash);
      setAnalysis(result);
      setAnalyzeStatus("done");
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong");
      setAnalyzeStatus("error");
    }
  }

  async function handleGenerateComments() {
    if (!post || !postHash || !analysis) return;
    setCommentError(null);
    setCommentStatus("generating");
    try {
      const generated = await generateComments({ postHash, post, analysis });
      setComments(generated.comments);
      setCommentStatus("done");
    } catch (err) {
      setCommentError(err instanceof ApiError || err instanceof Error ? err.message : "Something went wrong");
      setCommentStatus("error");
    }
  }

  const isAnalyzing = analyzeStatus === "reading" || analyzeStatus === "analyzing";
  const isGeneratingComments = commentStatus === "generating";

  return (
    <div className="flex flex-col gap-4 p-4">
      <button
        onClick={handleAnalyze}
        disabled={isAnalyzing}
        className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {analyzeStatus === "reading" && "Reading post..."}
        {analyzeStatus === "analyzing" && "Analyzing..."}
        {(analyzeStatus === "idle" || analyzeStatus === "done" || analyzeStatus === "error") &&
          "Analyze Current Post"}
      </button>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {analysis && (
        <>
          <AnalysisCard analysis={analysis} />

          <button
            onClick={handleGenerateComments}
            disabled={isGeneratingComments}
            className="rounded-lg border border-brand-600 px-3 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-60"
          >
            {isGeneratingComments
              ? "Writing comments..."
              : comments.length > 0
                ? "Regenerate Comments"
                : "Generate Comments"}
          </button>

          {commentError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{commentError}</p>
          )}
        </>
      )}

      {comments.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Comment Suggestions</h3>
          {comments.map((c, i) => (
            <CommentCard key={i} result={c} />
          ))}
        </div>
      )}
    </div>
  );
}
