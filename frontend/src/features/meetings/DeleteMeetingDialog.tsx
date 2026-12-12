"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { api, ApiError } from "@/lib/api";
import { useToast } from "@/providers/ToastProvider";

interface DeleteMeetingDialogProps {
  meeting: { id: number; title: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteMeetingDialog({
  meeting,
  onClose,
  onDeleted,
}: DeleteMeetingDialogProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const mutation = useMutation({
    mutationFn: () => {
      if (!meeting) throw new Error("No meeting selected");
      return api.deleteMeeting(meeting.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      showToast("Meeting deleted permanently.", "success");
      onClose();
      onDeleted?.();
    },
    onError: (err) => {
      showToast(
        err instanceof ApiError ? err.message : "Failed to delete meeting.",
        "error"
      );
    },
  });

  return (
    <Modal
      open={Boolean(meeting)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Delete Meeting"
      description="This permanently deletes the meeting, transcript, summary, chapters, action items, and bookmarks."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-[13px] text-ff-textSecondary">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-ff-text">{meeting?.title}</span>?
          This action cannot be undone.
        </p>

        <div className="flex justify-end gap-2 pt-2 border-t border-ff-border">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-ff-border px-3.5 text-[13px] font-medium text-ff-textSecondary hover:bg-ff-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="h-9 rounded-md bg-red-600 px-4 text-[13px] font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {mutation.isPending ? "Deleting..." : "Delete Meeting"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
