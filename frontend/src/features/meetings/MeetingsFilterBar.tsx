"use client";

import { Calendar, Filter, ListFilter, Search, SlidersHorizontal, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getLocalDateDaysAgo } from "@/lib/format";
import type { MeetingSortOption, SourceType } from "@/types/api";

export type ScopeTab = "hosted" | "shared";

interface MeetingsFilterBarProps {
  scopeTab: ScopeTab;
  onScopeTabChange: (tab: ScopeTab) => void;
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  participant: string;
  onParticipantChange: (val: string) => void;
  dateFrom: string;
  dateTo: string;
  onDateRangeChange: (from?: string, to?: string) => void;
  sourceType: SourceType | "";
  onSourceTypeChange: (val: SourceType | "") => void;
  sort: MeetingSortOption;
  onSortChange: (val: MeetingSortOption) => void;
  onClearAll: () => void;
}

type FilterPane = "participant" | "date" | "source" | "sort";

export function MeetingsFilterBar({
  scopeTab,
  onScopeTabChange,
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
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [activePane, setActivePane] = useState<FilterPane>("participant");
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPopoverOpen(false);
      }
    }
    if (popoverOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [popoverOpen]);

  const activeFilterCount =
    (participant ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (sourceType ? 1 : 0) +
    (sort !== "newest" ? 1 : 0);

  return (
    <div className="border-b border-ff-borderSubtle bg-white px-4 sm:px-5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Hosted by me | Shared with me segmented control matching live app */}
          <div className="inline-flex rounded-lg border border-ff-border bg-ff-subtle p-0.5">
            <button
              type="button"
              onClick={() => onScopeTabChange("hosted")}
              className={`rounded-md px-2 xl:px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
                scopeTab === "hosted"
                  ? "bg-white font-medium text-ff-text shadow-ff-card"
                  : "font-normal text-ff-textMuted hover:text-ff-text"
              }`}
            >
              <span className="hidden xl:inline">Hosted by me</span>
              <span className="xl:hidden">Hosted</span>
            </button>
            <button
              type="button"
              onClick={() => onScopeTabChange("shared")}
              className={`rounded-md px-2 xl:px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
                scopeTab === "shared"
                  ? "bg-white font-medium text-ff-text shadow-ff-card"
                  : "font-normal text-ff-textMuted hover:text-ff-text"
              }`}
            >
              <span className="hidden xl:inline">Shared with me</span>
              <span className="xl:hidden">Shared</span>
            </button>
          </div>

          <div className="hidden xl:block h-4 w-px bg-ff-borderSubtle" />

          {/* Two-Pane Filters Popover Trigger (icon-only below xl to stay single-row at half-screen) */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              aria-label="Filters"
              title="Filters"
              onClick={() => setPopoverOpen((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2 xl:px-2.5 text-xs font-normal transition-colors ${
                popoverOpen || activeFilterCount > 0
                  ? "border-ff-accentBorder bg-ff-accentSoft text-ff-accent"
                  : "border-ff-border bg-white text-ff-textSecondary hover:bg-ff-hover"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-ff-accent px-1.5 py-0.2 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {popoverOpen && (
              <div className="fixed sm:absolute left-16 sm:left-0 top-48 sm:top-10 z-40 flex w-[calc(100vw-5rem)] sm:w-[392px] sm:max-w-[calc(100vw-6rem)] flex-col sm:flex-row overflow-hidden rounded-xl border border-ff-border bg-white shadow-ff-popover">
                <div className="flex w-full sm:w-36 shrink-0 flex-col justify-between border-b sm:border-b-0 sm:border-r border-ff-border bg-ff-subtle p-2">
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

                <div className="flex-1 p-4">
                  {activePane === "participant" && (
                    <div className="space-y-2.5">
                      <label className="block text-xs font-medium text-ff-text">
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
                        {["Aditya", "Rahul", "Priya", "Sneha", "Karan", "Meera"].map(
                          (name) => (
                            <button
                              key={name}
                              type="button"
                              onClick={() =>
                                onParticipantChange(participant === name ? "" : name)
                              }
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                                participant.toLowerCase() === name.toLowerCase()
                                  ? "border-ff-accent bg-ff-accentSoft text-ff-accent"
                                  : "border-ff-border text-ff-textSecondary hover:bg-ff-hover"
                              }`}
                            >
                              {name}
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {activePane === "date" && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-ff-text">Date Range</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onDateRangeChange("", "")}
                          className="rounded-md border border-ff-border px-2 py-1.5 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Any Time
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getLocalDateDaysAgo(7), "")}
                          className="rounded-md border border-ff-border px-2 py-1.5 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 7 Days
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getLocalDateDaysAgo(14), "")}
                          className="rounded-md border border-ff-border px-2 py-1.5 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 14 Days
                        </button>
                        <button
                          type="button"
                          onClick={() => onDateRangeChange(getLocalDateDaysAgo(30), "")}
                          className="rounded-md border border-ff-border px-2 py-1.5 text-xs text-ff-textSecondary hover:bg-ff-hover"
                        >
                          Last 30 Days
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="mb-1 block text-[11px] text-ff-textMuted">
                            From
                          </label>
                          <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => onDateRangeChange(e.target.value, undefined)}
                            className="h-8 w-full rounded-md border border-ff-border px-2 text-xs focus:border-ff-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-ff-textMuted">
                            To
                          </label>
                          <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => onDateRangeChange(undefined, e.target.value)}
                            className="h-8 w-full rounded-md border border-ff-border px-2 text-xs focus:border-ff-accent focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activePane === "source" && (
                    <div className="space-y-1.5">
                      <p className="mb-2 text-xs font-medium text-ff-text">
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
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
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
                      <p className="mb-2 text-xs font-medium text-ff-text">Sort By</p>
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
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs ${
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

        {/* Compact Title Search: icon toggle below xl, inline box at xl+ matching live Fireflies */}
        {!searchExpanded && !searchInput && (
          <button
            type="button"
            onClick={() => setSearchExpanded(true)}
            aria-label="Open meeting search"
            title="Search meetings by title"
            className="flex xl:hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border border-ff-border bg-white text-ff-textSecondary hover:bg-ff-hover hover:text-ff-text"
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        )}

        <div
          className={`relative ${
            searchExpanded || searchInput ? "w-full sm:w-44 xl:w-56" : "hidden xl:block xl:w-56"
          }`}
        >
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ff-textMuted" />
          <input
            type="text"
            autoFocus={searchExpanded && !searchInput}
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            onBlur={() => {
              if (!searchInput) setSearchExpanded(false);
            }}
            placeholder="Search meetings..."
            aria-label="Search meetings"
            className="h-8 w-full rounded-md border border-ff-border bg-white pl-8 pr-7 text-[13px] text-ff-text placeholder:text-ff-textMuted focus:border-ff-accent focus:outline-none"
          />
          {(searchInput || searchExpanded) && (
            <button
              type="button"
              onClick={() => {
                onSearchInputChange("");
                setSearchExpanded(false);
              }}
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
