import { getInitials } from "@/lib/format";

interface AvatarBadgeProps {
  name: string;
  color?: string | null;
  size?: "sm" | "md";
}

export function AvatarBadge({ name, color, size = "md" }: AvatarBadgeProps) {
  const dims = size === "sm" ? "h-6 w-6 text-[10px]" : "h-7 w-7 text-[11px]";
  return (
    <span
      title={name}
      style={{ backgroundColor: color || "#6B4EFF" }}
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-semibold text-white select-none ${dims}`}
    >
      {getInitials(name)}
    </span>
  );
}
