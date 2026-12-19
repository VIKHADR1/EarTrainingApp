export default function Piano({
  selected = "",
  onNote,
}: {
  selected?: string;
  onNote?: (n: string) => void;
}) {
  const whites = ["C", "D", "E", "F", "G", "A", "B"];
  const blacks: Record<string, string> = { C: "C♯", D: "D♯", F: "F♯", G: "G♯", A: "A♯" };
  return (
    <div className="relative flex h-24 gap-0.5 rounded-lg bg-stage p-0.5">
      {whites.map((n, i) => (
        <div key={i} className="relative min-w-0 flex-1">
          <button
            aria-pressed={selected === n}
            onClick={() => onNote?.(n)}
            className={`flex h-full w-full items-end justify-center rounded-b-md pb-2 text-sm font-semibold focus-visible:outline-brand ${selected === n ? "bg-brand text-brand-ink" : "bg-stage-ink text-stage hover:bg-mist"}`}
          >
            {n}
          </button>
          {blacks[n] && (
            <button
              aria-label={blacks[n]}
              aria-pressed={selected === blacks[n]}
              onClick={() => onNote?.(blacks[n])}
              className={`absolute top-0 -right-[32%] z-10 h-[64%] w-[60%] rounded-b-md after:absolute after:inset-y-0 after:left-1/2 after:w-11 after:-translate-x-1/2 ring-1 ring-stage focus-visible:outline-brand ${selected === blacks[n] ? "bg-brand" : "bg-stage hover:bg-brand"}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
