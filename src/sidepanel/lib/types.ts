// Mirrors backend/types/domain.ts. Duplicated here rather than shared via a
// workspace package, since the extension and backend are independently
// built/deployed apps.

export type PostType = "text" | "image" | "carousel" | "video" | "unknown";

export interface ExtractedPost {
  author: string;
  authorHeadline: string;
  postText: string;
  hashtags: string[];
  postType: PostType;
  likes: number | null;
  comments: number | null;
}

export interface PositioningSettings {
  whoAmI: string;
  expertise: string;
  industry: string;
  goals: string;
  topics: string;
  tone: string;
  writingStyle: string;
  commentLength: string;
  customInstructions: string;
}

export interface PostAnalysisResult {
  mainTopic: string;
  subtopic: string;
  tone: string;
  emotion: string;
  intent: string;
  targetAudience: string;
  writingStyle: string;
  hook: string;
  whyItPerformsWell: string;
  invitesDiscussion: boolean;
  valuableResponseDescription: string;
  recommendedStrategy: string;
}

export interface CommentReasoning {
  authorGoal: string;
  whyPeopleEngage: string;
  missingPerspective: string;
  whatMakesAuthorReply: string;
  whatMakesMeInteresting: string;
}

export interface CommentScore {
  relevance: number;
  originality: number;
  valueAdded: number;
  authenticity: number;
  replyLikelihood: number;
  overall: number;
}

export interface GeneratedCommentResult {
  comment: string;
  strategy: string;
  theme: string;
  score: CommentScore;
}

export interface GenerateCommentsResponse {
  reasoning: CommentReasoning;
  comments: GeneratedCommentResult[];
}

export interface BrainDigestResponse {
  summaryText: string;
  patterns: string[];
  postsAnalyzedCount: number;
  updatedAt: string | null;
  pendingInsightCount: number;
}
