"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckSquare, Edit3, Plus, Square, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { formatMsToTimestamp } from "@/lib/format";
import { usePlayback } from "@/features/playback/PlaybackContext";
import { findActiveSegment } from "@/features/playback/playbackUtils";
import { useToast } from "@/providers/ToastProvider";
import type {
  ActionItem,
  MeetingDetail,
  Participant,
  TranscriptSegment,
} from "@/types/api";

interface ActionItemsSectionProps {
  meetingId: number;
  participants: Participant[];
  actionItems: ActionItem[];
  segments: TranscriptSegment[];
  onJumpToSource: (segmentId: number | null, timestampMs: number | null) => void;
}

export function ActionItemsSection({
  meetingId,
  participants,
  actionItems,
  segments,
  onJumpToSource,
}: ActionItemsSectionProps) {
  const queryClient = useQueryClient();
  const { seekTo, currentTimeMs } = usePlayback();
  const { showToast } = useToast();

  const [adding, setAdding] = useState(false);
  const [newDesc, setNewDesc] = useState("");
  const [newAssigneeId, setNewAssigneeId] = useState<string>("");
  const [newDueDate, setNewDueDate] = useState("");
  const [linkCurrentSegment, setLinkCurrentSegment] = useState(true);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDesc, setEditDesc] = useState("");
  const [editAssigneeId, setEditAssigneeId] = useState<string>("");
  const [editDueDate, setEditDueDate] = useState("");

  const createMutation = useMutation({
    mutationFn: () => {
      const currentSeg = findActiveSegment(segments, currentTimeMs);
      return api.createActionItem(meetingId, {
        description: newDesc.trim(),
        assignee_id: newAssigneeId ? Number(newAssigneeId) : null,
        due_date: newDueDate || null,
        source_segment_id: linkCurrentSegment && currentSeg ? currentSeg.id : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      setNewDesc("");
      setNewAssigneeId("");
      setNewDueDate("");
      setAdding(false);
      showToast("Action item added.", "success");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to create action item.",
        "error"
      );
    },
  });

  // Optimistic toggle completion with rollback on error
  const toggleMutation = useMutation({
    mutationFn: (item: ActionItem) =>
      api.updateActionItem(item.id, {
        status: item.status === "completed" ? "pending" : "completed",
      }),
    onMutate: async (item) => {
      await queryClient.cancelQueries({ queryKey: ["meeting", meetingId] });
      const previous = queryClient.getQueryData<MeetingDetail>(["meeting", meetingId]);
      if (previous) {
        const nextStatus = item.status === "completed" ? "pending" : "completed";
        queryClient.setQueryData<MeetingDetail>(["meeting", meetingId], {
          ...previous,
          action_items: previous.action_items.map((a) =>
            a.id === item.id
              ? {
                  ...a,
                  status: nextStatus,
                  completed_at:
                    nextStatus === "completed" ? new Date().toISOString() : null,
                }
              : a
          ),
        });
      }
      return { previous };
    },
    onError: (err, _item, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["meeting", meetingId], context.previous);
      }
      showToast(
        err instanceof ApiError
          ? err.message
          : "Could not update task status. Reverted change.",
        "error"
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
    },
  });

  const editMutation = useMutation({
    mutationFn: (actionItemId: number) =>
      api.updateActionItem(actionItemId, {
        description: editDesc.trim(),
        assignee_id: editAssigneeId ? Number(editAssigneeId) : null,
        due_date: editDueDate || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      setEditingId(null);
      showToast("Action item updated.", "success");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to update action item.",
        "error"
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (actionItemId: number) => api.deleteActionItem(actionItemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting", meetingId] });
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      showToast("Action item deleted.", "info");
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to delete action item.",
        "error"
      );
    },
  });

  const pendingCount = actionItems.filter((a) => a.status === "pending").length;

  // Group tasks by assignee matching Fireflies 2:07 demo
  const groupedItems = useMemo(() => {
    const groups = new Map<string, ActionItem[]>();
    for (const item of actionItems) {
      const label = item.assignee_name || "Unassigned";
      const list = groups.get(label);
      if (list) list.push(item);
      else groups.set(label, [item]);
    }
    return Array.from(groups.entries()).map(([assignee, items]) => ({
      assignee,
      items,
    }));
  }, [actionItems]);

  return (
    <section className="space-y-4 border-t border-ff-borderSubtle pt-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-4 w-4 text-ff-accent" />
          <h2 className="text-[15px] font-semibold text-ff-text">
            Action Items
          </h2>
          <span className="text-xs text-ff-textMuted">
            ({pendingCount} open / {actionItems.length} total)
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAdding((prev) => !prev)}
          className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
        >
          <Plus className="h-3 w-3" />
          New Task
        </button>
      </div>

      {adding && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newDesc.trim()) return;
            createMutation.mutate();
          }}
          className="rounded-lg border border-ff-accentBorder bg-ff-accentSoft/40 p-3 space-y-2.5"
        >
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Describe the follow-up action item..."
            className="h-8 w-full rounded-md border border-ff-border bg-white px-2.5 text-xs focus:border-ff-accent focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={newAssigneeId}
              onChange={(e) => setNewAssigneeId(e.target.value)}
              className="h-7 rounded border border-ff-border bg-white px-2 text-xs focus:border-ff-accent focus:outline-none"
            >
              <option value="">Unassigned</option>
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
              className="h-7 rounded border border-ff-border bg-white px-2 text-xs focus:border-ff-accent focus:outline-none"
            />
            <label className="inline-flex items-center gap-1 text-[11px] text-ff-textSecondary">
              <input
                type="checkbox"
                checked={linkCurrentSegment}
                onChange={(e) => setLinkCurrentSegment(e.target.checked)}
                className="accent-ff-accent"
              />
              Link current timestamp
            </label>
            <div className="ml-auto flex gap-1.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-7 rounded border border-ff-border bg-white px-2.5 text-xs text-ff-textSecondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="h-7 rounded bg-ff-accent px-3 text-xs font-medium text-white hover:bg-ff-accentHover"
              >
                Add Task
              </button>
            </div>
          </div>
        </form>
      )}

      {actionItems.length === 0 ? (
        <p className="text-xs text-ff-textMuted">
          No action items recorded yet. Click New Task to add one.
        </p>
      ) : (
        <div className="space-y-4">
          {groupedItems.map((group) => (
            <div key={group.assignee} className="space-y-1.5">
              <h3 className="text-[13px] font-semibold text-ff-text">
                {group.assignee}
              </h3>

              <div className="space-y-1 pl-1">
                {group.items.map((item) => {
                  const isEditing = editingId === item.id;
                  const isDone = item.status === "completed";

                  if (isEditing) {
                    return (
                      <form
                        key={item.id}
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!editDesc.trim()) return;
                          editMutation.mutate(item.id);
                        }}
                        className="rounded-lg border border-ff-accentBorder bg-white p-3 space-y-2"
                      >
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="h-8 w-full rounded border border-ff-border px-2.5 text-xs focus:border-ff-accent focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={editAssigneeId}
                            onChange={(e) => setEditAssigneeId(e.target.value)}
                            className="h-7 rounded border border-ff-border bg-white px-2 text-xs"
                          >
                            <option value="">Unassigned</option>
                            {participants.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                          <input
                            type="date"
                            value={editDueDate}
                            onChange={(e) => setEditDueDate(e.target.value)}
                            className="h-7 rounded border border-ff-border bg-white px-2 text-xs"
                          />
                          <div className="ml-auto flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="h-7 rounded border border-ff-border px-2.5 text-xs text-ff-textSecondary"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={editMutation.isPending}
                              className="h-7 rounded bg-ff-accent px-3 text-xs font-medium text-white"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="group flex items-start justify-between gap-2 rounded-md px-2 py-1 hover:bg-ff-subtle transition-colors"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleMutation.mutate(item)}
                          aria-label={
                            isDone ? "Reopen action item" : "Complete action item"
                          }
                          className={`mt-1 shrink-0 ${
                            isDone
                              ? "text-emerald-600"
                              : "text-ff-textMuted hover:text-ff-accent"
                          }`}
                        >
                          {isDone ? (
                            <CheckSquare className="h-3.5 w-3.5" />
                          ) : (
                            <Square className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <div className="min-w-0 flex-1 text-[14px] leading-[1.6]">
                          <span
                            className={
                              isDone
                                ? "line-through text-ff-textMuted"
                                : "text-ff-textSecondary"
                            }
                          >
                            {item.description}
                          </span>
                          {item.due_date && (
                            <span className="ml-1.5 text-xs text-ff-textMuted">
                              · Due {item.due_date}
                            </span>
                          )}
                          {item.source_start_ms !== null && (
                            <button
                              type="button"
                              onClick={() => {
                                seekTo(item.source_start_ms!);
                                onJumpToSource(
                                  item.source_segment_id,
                                  item.source_start_ms
                                );
                              }}
                              className="ml-1.5 inline font-mono text-[12px] font-medium text-ff-timestamp hover:underline tabular-nums"
                            >
                              ({formatMsToTimestamp(item.source_start_ms)})
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditDesc(item.description);
                            setEditAssigneeId(
                              item.assignee_id ? String(item.assignee_id) : ""
                            );
                            setEditDueDate(item.due_date || "");
                          }}
                          aria-label="Edit action item"
                          className="rounded p-1 text-ff-textMuted hover:bg-ff-hover hover:text-ff-text"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(item.id)}
                          aria-label="Delete action item"
                          className="rounded p-1 text-ff-textMuted hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
