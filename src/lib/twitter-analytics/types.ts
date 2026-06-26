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
  user?: {
    screen_name?: string;
    name?: string;
    core?: { screen_name?: string; name?: string };
  } | null;
  [key: string]: unknown;
}

export interface MediaItem {
  type: "photo" | "video" | "gif";
  thumb_url: string;
  display_url?: string;
  width?: number;
  height?: number;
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
  media: MediaItem[];
  is_quote_status: boolean;
  text_length: number;
  word_count: number;
  has_bookmark_data: boolean;
  account_handle: string;
  account_name: string;
}

export type PostLabel =
  | "Viral Post"
  | "High-Quality Post"
  | "Conversation Bomb"
  | "Underexposed Gem"
  | "Utility Post"
  | "Regular Post";

export interface ScoreComponent {
  name: string;
  rawValue: number;
  percentile: number;
  weight: number;
  enabled: boolean;
  note?: string;
}

export interface ScoreBreakdown {
  scoreName: string;
  finalScore: number;
  components: ScoreComponent[];
}

export interface ContentClassification {
  hookType: string;
  contentJob: string;
  formatType: string;
}

export interface ScoredPost extends NormalizedPost, ContentClassification {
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

  // adjusted (Bayesian-smoothed) rates used for percentile scoring
  adj_like_rate: number;
  adj_reply_rate: number;
  adj_retweet_rate: number;
  adj_quote_rate: number;
  adj_bookmark_rate: number;
  adj_engagement_rate: number;
  adj_weighted_engagement_rate: number;
  adj_conversation_rate: number;
  adj_amplification_rate: number;

  like_rate_score: number;
  reply_rate_score: number;
  retweet_rate_score: number;
  quote_rate_score: number;
  bookmark_rate_score: number;
  engagement_rate_score: number;
  weighted_engagement_rate_score: number;
  conversation_rate_score: number;
  amplification_rate_score: number;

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
  label_reason: string;
  reuse_recommendation: string;

  breakdowns: Record<string, ScoreBreakdown>;
}

export interface DistributionStats {
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  p95: number;
  p99: number;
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
  bookmark_nonzero_coverage: number;
  bookmark_reliable: boolean;
  posts_with_valid_views: number;
  posts_with_valid_dates: number;
  posts_with_bookmark_data: number;
  posts_with_bookmark_gt_zero: number;
  duplicates_removed: number;
  detected_accounts: { handle: string; name: string; count: number }[];
  languages: { lang: string; count: number }[];
  distributions: Record<string, DistributionStats>;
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
  account: string | "all";
  media: "all" | "with" | "without";
  quote: "all" | "quote" | "original";
  minViews: number;
  labels: PostLabel[]; // empty = all
  reliableOnly: boolean;
  hookType: string | "all";
  formatType: string | "all";
  search: string;
}
