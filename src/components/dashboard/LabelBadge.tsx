import type { PostLabel } from "@/lib/twitter-analytics";

const LABEL_STYLES: Record<PostLabel, string> = {
  "Viral Post": "bg-chart-4/15 text-chart-4 border-chart-4/30",
  "High-Quality Post": "bg-chart-2/15 text-chart-2 border-chart-2/30",
  "Conversation Bomb": "bg-chart-5/15 text-chart-5 border-chart-5/30",
  "Underexposed Gem": "bg-primary/15 text-primary border-primary/30",
  "Utility Post": "bg-chart-3/15 text-chart-3 border-chart-3/30",
  "Regular Post": "bg-muted text-muted-foreground border-border",
};

export function LabelBadge({ label, title }: { label: PostLabel; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${LABEL_STYLES[label]}`}
    >
      {label}
    </span>
  );
}
