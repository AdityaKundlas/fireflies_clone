import type {
  ActionItem,
  ActionItemStatus,
  AskRequest,
  AskResponse,
  Bookmark,
  Chapter,
  GlobalSearchResponse,
  ImportPreviewResponse,
  MeetingDetail,
  MeetingListResponse,
  MeetingQueryParams,
  SourceLinkedPoint,
  Summary,
  TranscriptListResponse,
  TranscriptSegment,
} from "@/types/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers = new Headers(init?.headers);
  if (!isFormData && !headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const detail =
      (data && typeof data.detail === "string" && data.detail) ||
      `Request failed with status ${response.status}`;
    const code = (data && typeof data.code === "string" && data.code) || "API_ERROR";
    throw new ApiError(detail, response.status, code);
  }

  return data as T;
}

export const api = {
  listMeetings(params: MeetingQueryParams = {}): Promise<MeetingListResponse> {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.participant) sp.set("participant", params.participant);
    if (params.date_from) sp.set("date_from", params.date_from);
    if (params.date_to) sp.set("date_to", params.date_to);
    if (params.source_type) sp.set("source_type", params.source_type);
    if (params.sort) sp.set("sort", params.sort);
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));
    const qs = sp.toString();
    return apiFetch<MeetingListResponse>(`/meetings${qs ? `?${qs}` : ""}`);
  },

  getMeeting(meetingId: number): Promise<MeetingDetail> {
    return apiFetch<MeetingDetail>(`/meetings/${meetingId}`);
  },

  createMeeting(payload: {
    title: string;
    meeting_date: string;
    duration_ms: number;
    language?: string;
    participants: { name: string; email?: string | null; role?: string | null }[];
  }): Promise<MeetingDetail> {
    return apiFetch<MeetingDetail>("/meetings", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateMeeting(
    meetingId: number,
    payload: {
      title?: string;
      meeting_date?: string;
      duration_ms?: number;
      language?: string;
      participants?: { id?: number | null; name: string; email?: string | null; role?: string | null }[];
    }
  ): Promise<MeetingDetail> {
    return apiFetch<MeetingDetail>(`/meetings/${meetingId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteMeeting(meetingId: number): Promise<void> {
    return apiFetch<void>(`/meetings/${meetingId}`, { method: "DELETE" });
  },

  previewImport(body: FormData | {
    title: string;
    language?: string;
    format: "txt" | "json";
    content: string;
  }): Promise<ImportPreviewResponse> {
    return apiFetch<ImportPreviewResponse>("/meetings/import/preview", {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  importMeeting(body: FormData | {
    title: string;
    meeting_date?: string;
    language?: string;
    format: "txt" | "json";
    content: string;
  }): Promise<MeetingDetail> {
    return apiFetch<MeetingDetail>("/meetings/import", {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },

  getTranscript(meetingId: number): Promise<TranscriptListResponse> {
    return apiFetch<TranscriptListResponse>(`/meetings/${meetingId}/transcript`);
  },

  updateSegment(
    meetingId: number,
    segmentId: number,
    payload: { text?: string; participant_id?: number }
  ): Promise<TranscriptSegment> {
    return apiFetch<TranscriptSegment>(`/meetings/${meetingId}/transcript/${segmentId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  updateSummary(
    meetingId: number,
    payload: {
      overview?: string;
      key_points?: SourceLinkedPoint[];
      decisions?: SourceLinkedPoint[];
    }
  ): Promise<Summary> {
    return apiFetch<Summary>(`/meetings/${meetingId}/summary`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  generateSummary(meetingId: number, force = false): Promise<Summary> {
    return apiFetch<Summary>(`/meetings/${meetingId}/summary/generate`, {
      method: "POST",
      body: JSON.stringify({ force }),
    });
  },

  createChapter(
    meetingId: number,
    payload: { title: string; description?: string | null; start_ms: number; end_ms: number }
  ): Promise<Chapter> {
    return apiFetch<Chapter>(`/meetings/${meetingId}/chapters`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteChapter(meetingId: number, chapterId: number): Promise<void> {
    return apiFetch<void>(`/meetings/${meetingId}/chapters/${chapterId}`, {
      method: "DELETE",
    });
  },

  createActionItem(
    meetingId: number,
    payload: {
      description: string;
      assignee_id?: number | null;
      source_segment_id?: number | null;
      due_date?: string | null;
    }
  ): Promise<ActionItem> {
    return apiFetch<ActionItem>(`/meetings/${meetingId}/action-items`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateActionItem(
    actionItemId: number,
    payload: {
      description?: string;
      assignee_id?: number | null;
      status?: ActionItemStatus;
      due_date?: string | null;
    }
  ): Promise<ActionItem> {
    return apiFetch<ActionItem>(`/action-items/${actionItemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  deleteActionItem(actionItemId: number): Promise<void> {
    return apiFetch<void>(`/action-items/${actionItemId}`, {
      method: "DELETE",
    });
  },

  globalSearch(q: string, limit = 30): Promise<GlobalSearchResponse> {
    const sp = new URLSearchParams({ q, limit: String(limit) });
    return apiFetch<GlobalSearchResponse>(`/search?${sp.toString()}`);
  },

  createBookmark(
    meetingId: number,
    payload: { segment_id: number; note?: string | null }
  ): Promise<Bookmark> {
    return apiFetch<Bookmark>(`/meetings/${meetingId}/bookmarks`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteBookmark(bookmarkId: number): Promise<void> {
    return apiFetch<void>(`/bookmarks/${bookmarkId}`, {
      method: "DELETE",
    });
  },

  getExportUrl(meetingId: number, format: "md" | "txt"): string {
    return `${API_BASE}/meetings/${meetingId}/export?format=${format}`;
  },

  askMeeting(meetingId: number, payload: AskRequest): Promise<AskResponse> {
    return apiFetch<AskResponse>(`/meetings/${meetingId}/ask`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  askWorkspace(payload: AskRequest): Promise<AskResponse> {
    return apiFetch<AskResponse>("/ask", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
