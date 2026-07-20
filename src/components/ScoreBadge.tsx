interface Props {
  score: number;
}

function tone(score: number): string {
  if (score >= 70) return 'bg-emerald-100 text-emerald-800 ring-emerald-200';
  if (score >= 45) return 'bg-amber-100 text-amber-800 ring-amber-200';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
}

export default function ScoreBadge({ score }: Props) {
  return (
    <span
      title="Opportunity score (0–100): weighted blend of profit margin, demand, ratings, shipping time and competition"
      className={`inline-flex min-w-[2.75rem] items-center justify-center rounded-full px-2 py-1 text-xs font-bold ring-1 ${tone(score)}`}
    >
      {Math.round(score)}
    </span>
  );
}
