export interface RawPost {
  id_str?: string;
  created_at?: string;
  full_text?: string;
  url?: string;
  views_count?: string | number | null;
  favorite_count?: number | null;
  reply_count?: number | null;
  retweet_count?: number | null;
  quote_count?: number | null;
  bookmark_count?: number | null;
  is_quote_status?: boolean;
  lang?: string;
  entities?: { media?: unknown[] } | null;
  extended_entities?: { media?: unknown[] } | null;
  [key: string]: unknown;
}

export interface NormalizedPost {
  id: string;
  created_at: string;
  created_date: string; // YYYY-MM-DD
  created_ts: number;
  text: string;
  url: string;
  lang: string;
  views: number;
  likes: number;
  replies: number;
  retweets: number;
  quotes: number;
  bookmarks: number;
  has_media: boolean;
  media_count: number;
  is_quote_status: boolean;
  text_length: number;
  word_count: number;
}

export type PostLabel =
  | "Viral Post"
  | "High-Quality Post"
  | "Conversation Bomb"
  | "Underexposed Gem"
  | "Utility Post"
  | "Regular Post";

export interface ScoredPost extends NormalizedPost {
  total_engagement: number;
  weighted_engagement: number;
  engagement_rate: number;
  weighted_engagement_rate: number;
  like_rate: number;
  reply_rate: number;
  retweet_rate: number;
  quote_rate: number;
  bookmark_rate: number;
  amplification_rate: number;
  conversation_rate: number;

  like_rate_score: number;
  reply_rate_score: number;
  retweet_rate_score: number;
  quote_rate_score: number;
  bookmark_rate_score: number;
  engagement_rate_score: number;
  weighted_engagement_rate_score: number;

  reach_score: number;
  amplification_score: number;
  conversation_score: number;

  quality_score: number;
  overall_score: number;
  idea_quality_score: number;
  virality_score: number;

  is_statistically_reliable: boolean;
  primary_post_type: PostLabel;
  post_labels: PostLabel[];
}

export interface AnalyticsSummary {
  total_posts: number;
  date_min: string | null;
  date_max: string | null;
  total_views: number;
  total_likes: number;
  total_replies: number;
  total_retweets: number;
  total_quotes: number;
  total_bookmarks: number;
  median_views: number;
  median_engagement_rate: number;
  median_weighted_engagement_rate: number;
  bookmark_coverage: number;
  bookmark_reliable: boolean;
  warnings: string[];
}

export interface AnalyticsResult {
  posts: ScoredPost[];
  summary: AnalyticsSummary;
}

export interface Filters {
  dateFrom: string | null;
  dateTo: string | null;
  lang: string | "all";
  media: "all" | "with" | "without";
  quote: "all" | "quote" | "original";
  minViews: number;
  labels: PostLabel[]; // empty = all
  reliableOnly: boolean;
}
