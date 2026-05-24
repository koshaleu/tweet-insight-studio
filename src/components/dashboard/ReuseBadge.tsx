interface Props {
  recommendation: string;
}

const STYLE_BY_RECO: { match: RegExp; cls: string }[] = [
  { match: /newsletter|carousel|linkedin/i, cls: "bg-chart-3/15 text-chart-3 border-chart-3/30" },
  { match: /short post|hook/i, cls: "bg-chart-4/15 text-chart-4 border-chart-4/30" },
  { match: /debate/i, cls: "bg-chart-5/15 text-chart-5 border-chart-5/30" },
  { match: /repost|expand/i, cls: "bg-primary/15 text-primary border-primary/30" },
  { match: /observe/i, cls: "bg-warning/15 text-warning border-warning/30" },
];

export function ReuseBadge({ recommendation }: Props) {
  const style =
    STYLE_BY_RECO.find((s) => s.match.test(recommendation))?.cls ??
    "bg-muted text-muted-foreground border-border";
  return (
    <span
      title="Reuse recommendation: how to repurpose this post based on the signal it received."
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium ${style}`}
    >
      {recommendation}
    </span>
  );
}
