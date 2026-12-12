"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { localInputValueToUtcIso, nowToLocalInputValue } from "@/lib/format";
import { useToast } from "@/providers/ToastProvider";

interface CreateMeetingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateMeetingDialog({
  open,
  onOpenChange,
}: CreateMeetingDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState(() => nowToLocalInputValue());
  const [durationMinutes, setDurationMinutes] = useState("15");
  const [language, setLanguage] = useState("English (Global)");
  const [participants, setParticipants] = useState<string[]>(["Aditya Kundlas"]);
  const [newParticipant, setNewParticipant] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMeetingDate(nowToLocalInputValue());
      setErrorMsg(null);
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => {
      const mins = Math.max(0, Number.parseInt(durationMinutes || "0", 10) || 0);
      const validParticipants = participants
        .map((name) => name.trim())
        .filter(Boolean)
        .map((name) => ({ name }));

      return api.createMeeting({
        title: title.trim(),
        meeting_date: localInputValueToUtcIso(meetingDate),
        duration_ms: mins * 60 * 1000,
        language,
        participants: validParticipants,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      showToast("Meeting created successfully.", "success");
      onOpenChange(false);
      setTitle("");
      router.push(`/meetings/${created.id}`);
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : "Failed to create meeting.";
      setErrorMsg(msg);
    },
  });

  const handleAddParticipant = () => {
    const cleaned = newParticipant.trim();
    if (!cleaned) return;
    if (!participants.includes(cleaned)) {
      setParticipants((prev) => [...prev, cleaned]);
    }
    setNewParticipant("");
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Create Manual Meeting"
      description="Create an empty meeting workspace to add notes, action items, or transcript lines."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErrorMsg(null);
          if (!title.trim()) {
            setErrorMsg("Meeting title is required.");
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
            placeholder="e.g. Backend Architecture Sync"
            className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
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
              Duration (min)
            </label>
            <input
              type="number"
              min={0}
              max={600}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="h-9 w-full rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
            />
          </div>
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

        <div>
          <label className="block text-xs font-medium text-ff-textSecondary mb-1">
            Participants
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newParticipant}
              onChange={(e) => setNewParticipant(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddParticipant();
                }
              }}
              placeholder="Add participant name"
              className="h-9 flex-1 rounded-md border border-ff-border px-3 text-[13px] focus:border-ff-accent focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddParticipant}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-ff-border px-3 text-xs font-medium text-ff-textSecondary hover:bg-ff-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {participants.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {participants.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ff-accentSoft px-2.5 py-1 text-xs font-medium text-ff-accent"
                >
                  {name}
                  <button
                    type="button"
                    onClick={() =>
                      setParticipants((prev) => prev.filter((p) => p !== name))
                    }
                    aria-label={`Remove ${name}`}
                    className="hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-ff-border">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-9 rounded-md border border-ff-border px-3.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="h-9 rounded-md bg-ff-accent px-4 text-[13px] font-medium text-white hover:bg-ff-accentHover disabled:opacity-60"
          >
            {mutation.isPending ? "Creating..." : "Create Meeting"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
