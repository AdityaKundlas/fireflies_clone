"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import {
  isoUtcToLocalInputValue,
  localInputValueToUtcIso,
} from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";
import type { MeetingListItem } from "@/types/api";

interface EditMeetingDialogProps {
  meeting: MeetingListItem | null;
  onClose: () => void;
}

export function EditMeetingDialog({ meeting, onClose }: EditMeetingDialogProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [initialLocalDate, setInitialLocalDate] = useState("");
  const [language, setLanguage] = useState("English (Global)");
  const [participants, setParticipants] = useState<{ id?: number; name: string }[]>([]);
  const [newParticipant, setNewParticipant] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!meeting) return;
    const localVal = isoUtcToLocalInputValue(meeting.meeting_date);
    setTitle(meeting.title);
    setMeetingDate(localVal);
    setInitialLocalDate(localVal);
    setLanguage(meeting.language || "English (Global)");
    setParticipants(meeting.participants.map((p) => ({ id: p.id, name: p.name })));
    setErrorMsg(null);
  }, [meeting]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!meeting) throw new Error("No meeting selected");
      const dateChanged = meetingDate !== initialLocalDate;
      return api.updateMeeting(meeting.id, {
        title: title.trim(),
        ...(dateChanged
          ? { meeting_date: localInputValueToUtcIso(meetingDate) }
          : {}),
        language,
        participants: participants
          .filter((p) => p.name.trim())
          .map((p) => ({ id: p.id ?? null, name: p.name.trim() })),
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      queryClient.invalidateQueries({ queryKey: ["meeting", updated.id] });
      showToast("Meeting metadata updated.", "success");
      onClose();
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError ? err.message : "Failed to update meeting.");
    },
  });

  return (
    <Modal
      open={Boolean(meeting)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Edit Meeting Metadata"
      description="Participants with existing transcript segments cannot be removed."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErrorMsg(null);
          if (!title.trim()) {
            setErrorMsg("Meeting title cannot be empty.");
            return;
          }
          mutation.mutate();
        }}
        className="space-y-4"
      >
        {errorMsg && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-ff-textSecondary mb-1">
            Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-ff-textSecondary mb-1">
              Date &amp; Time
            </label>
            <input
              type="datetime-local"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ff-textSecondary mb-1">
              Language
            </label>
            <input
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ff-textSecondary mb-1">
            Participants
          </label>
          <div className="space-y-2 mb-2">
            {participants.map((p, idx) => (
              <div key={p.id ?? `new-${idx}`} className="flex items-center gap-2">
                <input
                  type="text"
                  value={p.name}
                  onChange={(e) =>
                    setParticipants((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      )
                    )
                  }
                  className="h-8 flex-1 rounded-md border border-ff-border px-2.5 text-xs focus:border-ff-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setParticipants((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded p-1.5 text-ff-textMuted hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove ${p.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newParticipant}
              onChange={(e) => setNewParticipant(e.target.value)}
              placeholder="Add new participant"
              className="h-8 flex-1 rounded-md border border-ff-border px-2.5 text-xs focus:border-ff-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const cleaned = newParticipant.trim();
                if (!cleaned) return;
                setParticipants((prev) => [...prev, { name: cleaned }]);
                setNewParticipant("");
              }}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-ff-border px-2.5 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-ff-border">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-ff-border px-3.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="h-9 rounded-md bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover disabled:opacity-60"
          >
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
