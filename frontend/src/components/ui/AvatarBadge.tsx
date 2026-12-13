import { getInitials } from "@/lib/format";

interface AvatarBadgeProps {
  name: string;
  color?: string | null;
  size?: "xs" | "sm" | "md";
  shape?: "square" | "circle";
}

export function AvatarBadge({
  name,
  color,
  size = "md",
  shape = "square",
}: AvatarBadgeProps) {
  const dims =
    size === "xs"
      ? "h-5 w-5 text-[10px]"
      : size === "sm"
      ? "h-6 w-6 text-[11px]"
      : "h-7 w-7 text-[11px]";

  const radius = shape === "circle" ? "rounded-full" : "rounded-[6px]";

  return (
    <span
      title={name}
      style={{ backgroundColor: color || "#6938EF" }}
      className={`inline-flex shrink-0 items-center justify-center font-semibold text-white select-none ${radius} ${dims}`}
    >
      {getInitials(name)}
    </span>
  );
}
