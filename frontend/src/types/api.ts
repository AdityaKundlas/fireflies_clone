export type SourceType = "seeded" | "imported" | "manual";
export type ActionItemStatus = "pending" | "completed";
export type GenerationMethod = "seeded" | "mock" | "manual" | "LLM";
export type MeetingSortOption = "newest" | "oldest" | "duration_desc" | "title_asc";

export interface Participant {
  id: number;
  meeting_id: number;
  name: string;
  email: string | null;
  avatar_color: string | null;
  role: string | null;
}

export interface SourceLinkedPoint {
  text: string;
  source_segment_id: number | null;
  timestamp_ms: number | null;
}

export interface Summary {
  id: number;
  meeting_id: number;
  overview: string;
  key_points: SourceLinkedPoint[];
  decisions: SourceLinkedPoint[];
  generation_method: GenerationMethod;
  updated_at: string;
}

export interface Chapter {
  id: number;
  meeting_id: number;
  title: string;
  description: string | null;
  start_ms: number;
  end_ms: number;
}

export interface ActionItem {
  id: number;
  meeting_id: number;
  assignee_id: number | null;
  assignee_name: string | null;
  assignee_avatar_color: string | null;
  source_segment_id: number | null;
  source_start_ms: number | null;
  description: string;
  status: ActionItemStatus;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Bookmark {
  id: number;
  meeting_id: number;
  segment_id: number;
  start_ms: number | null;
  speaker_name: string | null;
  segment_text: string | null;
  note: string | null;
  created_at: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: number;
  participant_id: number;
  speaker_name: string;
  speaker_avatar_color: string | null;
  speaker_role: string | null;
  start_ms: number;
  end_ms: number;
  sequence_number: number;
  text: string;
}

export interface TranscriptListResponse {
  meeting_id: number;
  segments: TranscriptSegment[];
  total: number;
}

export interface MeetingListItem {
  id: number;
  title: string;
  meeting_date: string;
  duration_ms: number;
  media_url: string | null;
  source_type: SourceType;
  language: string | null;
  participants: Participant[];
  action_items_count: number;
  pending_action_items_count: number;
  summary_preview: string;
  created_at: string;
  updated_at: string;
}

export interface MeetingListResponse {
  items: MeetingListItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface MeetingDetail {
  id: number;
  title: string;
  meeting_date: string;
  duration_ms: number;
  media_url: string | null;
  source_type: SourceType;
  language: string | null;
  participants: Participant[];
  summary: Summary | null;
  chapters: Chapter[];
  action_items: ActionItem[];
  bookmarks: Bookmark[];
  segments_count: number;
  created_at: string;
  updated_at: string;
}

export interface ImportPreviewResponse {
  title: string;
  language: string;
  duration_ms: number;
  estimated_timestamps: boolean;
  participants: string[];
  segments: {
    speaker: string;
    start_ms: number;
    end_ms: number;
    text: string;
  }[];
}

export interface MeetingQueryParams {
  q?: string;
  participant?: string;
  date_from?: string;
  date_to?: string;
  source_type?: SourceType;
  sort?: MeetingSortOption;
  page?: number;
  limit?: number;
}

export interface GlobalSearchResultItem {
  meeting_id: number;
  meeting_title: string;
  meeting_date: string;
  segment_id: number;
  speaker_name: string;
  speaker_avatar_color: string | null;
  start_ms: number;
  text: string;
  rank: number;
}

export interface GlobalSearchResponse {
  query: string;
  engine: "fts5" | "like";
  results: GlobalSearchResultItem[];
  total: number;
}

export type AnswerMode = "llm" | "transcript_fallback";

export interface AskHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskRequest {
  question: string;
  history?: AskHistoryTurn[];
}

export interface AskCitation {
  meeting_id?: number | null;
  meeting_title?: string | null;
  segment_id: number;
  sequence_number: number;
  speaker_name: string;
  start_ms: number;
  quote: string;
}

export interface AskResponse {
  meeting_id: number | null;
  question: string;
  answer: string;
  answer_mode: AnswerMode;
  provider_label: string;
  grounded: boolean;
  fallback_reason: string | null;
  citations: AskCitation[];
}
