const FILLED_BY_LEVEL: Record<string, number> = {
  untrained: 0,
  trained: 1,
  expert: 2,
  master: 3,
  legendary: 4,
};

export function ProficiencyCells({ level }: { level: string }) {
  const filled = FILLED_BY_LEVEL[level] ?? 0;
  return (
    <span
      className="inline-flex items-center gap-[3px] flex-shrink-0"
      aria-label={`Владение: ${filled} из 4`}
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 rounded-[2px] border border-foreground/60 ${
            i < filled ? "bg-foreground" : "bg-transparent"
          }`}
        />
      ))}
    </span>
  );
}
