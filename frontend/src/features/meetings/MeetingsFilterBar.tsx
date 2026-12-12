"use client";

import { Calendar, Filter, Search, SlidersHorizontal, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MeetingSortOption, SourceType } from "@/types/api";

interface MeetingsFilterBarProps {
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  participant: string;
  onParticipantChange: (val: string) => void;
  dateFrom: string;
  dateTo: string;
  onDateRangeChange: (from: string, to: string) => void;
  sourceType: SourceType | "";
  onSourceTypeChange: (val: SourceType | "") => void;
  sort: MeetingSortOption;
  onSortChange: (val: MeetingSortOption) => void;
  onClearAll: () => void;
}

type FilterPane = "participant" | "date" | "source" | "sort";

function getIsoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function MeetingsFilterBar({
  searchInput,
  onSearchInputChange,
  participant,
  onParticipantChange,
  dateFrom,
  dateTo,
  onDateRangeChange,
  sourceType,
  onSourceTypeChange,
  sort,
  onSortChange,
  onClearAll,
}: MeetingsFilterBarProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [activePane, setActivePane] = useState<FilterPane>("participant");
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    }
    if (popoverOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [popoverOpen]);

  const activeFilterCount =
    (participant ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (sourceType ? 1 : 0) +
    (sort !== "newest" ? 1 : 0);

  return (
    <div className="border-b border-ff-border bg-white px-3 sm:px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Source Pills */}
          <div className="inline-flex rounded-md border border-ff-border bg-ff-subtle p-0.5">
            {(
              [
                { value: "", label: "All" },
                { value: "seeded", label: "Recorded" },
                { value: "imported", label: "Uploads" },
                { value: "manual", label: "Manual" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => onSourceTypeChange(tab.value)}
                className={`rounded px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sourceType === tab.value
                    ? "bg-white text-ff-accent shadow-sm"
                    : "text-ff-textSecondary hover:text-ff-text"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Two-Pane Filters Popover Trigger */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                popoverOpen || activeFilterCount > 0
                  ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                  : "border-ff-border bg-white text-ff-textSecondary hover:bg-ff-hover"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-ff-accent px-1.5 py-0.2 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {popoverOpen && (
              <div className="fixed sm:absolute left-16 sm:left-0 top-36 sm:top-10 z-40 flex w-[calc(100vw-5rem)] sm:w-[430px] max-w-[calc(100vw-4.5rem)] flex-col sm:flex-row overflow-hidden rounded-lg border border-ff-border bg-white shadow-xl">
                <div className="w-full sm:w-36 shrink-0 border-b sm:border-b-0 sm:border-r border-ff-border bg-ff-subtle p-2 flex flex-col justify-between">
                  <div className="grid grid-cols-2 sm:grid-cols-1 gap-1 sm:space-y-0.5">
                    {(
                      [
                        { id: "participant", label: "Participants", icon: User },
                        { id: "date", label: "Date Range", icon: Calendar },
                        { id: "source", label: "Captured From", icon: Filter },
                        { id: "sort", label: "Sort Order", icon: SlidersHorizontal },
                      ] as const
                    ).map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActivePane(cat.id)}
                          className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium ${
                            activePane === cat.id
                              ? "bg-ff-accentSoft text-ff-accent"
                              : "text-ff-textSecondary hover:bg-ff-hover"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setPopoverOpen(false);
                    }}
                    className="mt-3 w-full rounded-md px-2 py-1.5 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Clear All Filters
                  </button>
                </div>

                <div className="flex-1 p-3.5">
                  {activePane === "participant" && (
                    <div className="space-y-2.5">
                      <label className="block text-xs font-semibold text-ff-text">
                        Filter by participant name
                      </label>
                      <input
                        type="text"
                        value={participant}
                        onChange={(e) => onParticipantChange(e.target.value)}
                        placeholder="e.g. Aditya, Rahul, Elena"
                        className="h-8 w-full rounded-md border border-ff-border px-2.5 text-xs focus:border-ff-accent focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {["Aditya", "Rahul", "Priya", "Sneha", "Karan", "Meera"].map((name) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() =>
                              onParticipantChange(participant === name ? "" : name)
                            }
                            className={`rounded-full border px-2 py-0.5 text-[11px] ${
                              participant.toLowerCase() === name.toLowerCase()
                                ? "border-ff-accent bg-ff-accentSoft text-ff-accent"
                                : "border-ff-border text-ff-textSecondary hover:bg-ff-hover"
                            }`}
                          >
                            {name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activePane === "date" && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-ff-text">Date Range</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDateRangeChange("", "")}
                          className="rounded border border-ff-border px-2 py-1 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Any Time
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getIsoDaysAgo(7), "")}
                          className="rounded border border-ff-border px-2 py-1 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 7 Days
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getIsoDaysAgo(14), "")}
                          className="rounded border border-ff-border px-2 py-1 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 14 Days
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getIsoDaysAgo(30), "")}
                          className="rounded border border-ff-border px-2 py-1 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 30 Days
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="block text-[11px] text-ff-textMuted mb-1">
                            From
                          </label>
                          <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => onDateRangeChange(e.target.value, dateTo)}
                            className="h-8 w-full rounded border border-ff-border px-2 text-xs focus:border-ff-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-ff-textMuted mb-1">
                            To
                          </label>
                          <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => onDateRangeChange(dateFrom, e.target.value)}
                            className="h-8 w-full rounded border border-ff-border px-2 text-xs focus:border-ff-accent focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activePane === "source" && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-ff-text mb-2">
                        Captured From
                      </p>
                      {(
                        [
                          { val: "", label: "All Sources" },
                          { val: "seeded", label: "Recorded Meetings" },
                          { val: "imported", label: "Uploaded / Imported" },
                          { val: "manual", label: "Created Manually" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => onSourceTypeChange(opt.val)}
                          className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs ${
                            sourceType === opt.val
                              ? "bg-ff-accentSoft font-medium text-ff-accent"
                              : "text-ff-textSecondary hover:bg-ff-hover"
                          }`}
                        >
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {activePane === "sort" && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-ff-text mb-2">Sort By</p>
                      {(
                        [
                          { val: "newest", label: "Newest first" },
                          { val: "oldest", label: "Oldest first" },
                          { val: "duration_desc", label: "Longest duration" },
                          { val: "title_asc", label: "Title (A–Z)" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => onSortChange(opt.val)}
                          className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs ${
                            sort === opt.val
                              ? "bg-ff-accentSoft font-medium text-ff-accent"
                              : "text-ff-textSecondary hover:bg-ff-hover"
                          }`}
                        >
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Inline Meeting Title Search */}
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Search meetings by title..."
            aria-label="Search meetings"
            className="h-8 w-full rounded-md border border-ff-border bg-ff-subtle pl-8 pr-7 text-[13px] text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:bg-white focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchInputChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ff-textMuted hover:text-ff-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Active Filter Chips */}
      {(participant || dateFrom || dateTo || sourceType || sort !== "newest") && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          {participant && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ff-accentSoft px-2.5 py-0.5 font-medium text-ff-accent">
              Participant: {participant}
              <button
                type="button"
                onClick={() => onParticipantChange("")}
                aria-label="Remove participant filter"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {(dateFrom || dateTo) && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ff-accentSoft px-2.5 py-0.5 font-medium text-ff-accent">
              Date: {dateFrom || "..."} to {dateTo || "..."}
              <button
                type="button"
                onClick={() => onDateRangeChange("", "")}
                aria-label="Remove date filter"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {sourceType && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ff-accentSoft px-2.5 py-0.5 font-medium text-ff-accent capitalize">
              Source: {sourceType}
              <button
                type="button"
                onClick={() => onSourceTypeChange("")}
                aria-label="Remove source filter"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {sort !== "newest" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-ff-textSecondary">
              Sort: {sort}
              <button
                type="button"
                onClick={() => onSortChange("newest")}
                aria-label="Reset sort"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
