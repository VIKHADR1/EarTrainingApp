export default function Resonance({ active = false }: { active?: boolean }) {
  return (
    <svg viewBox="0 0 800 360" className="h-full w-full" aria-hidden="true" fill="none">
      <path
        d="M24 180h752M400 16v328"
        stroke="var(--color-mist)"
        strokeOpacity=".32"
        strokeDasharray="3 7"
      />
      <g
        style={{
          transformOrigin: "400px 180px",
          animation: active ? "signal .95s ease-in-out infinite" : undefined,
        }}
      >
        {Array.from({ length: 30 }, (_, i) => {
          const d = Array.from({ length: 145 }, (_, j) => {
            const t = (j * Math.PI) / 72,
              phase = i * 0.104;
            const x = 400 + (86 + i * 8.5) * Math.cos(t) + 31 * Math.cos(3 * t + phase);
            const y = 180 + (32 + i * 3.7) * Math.sin(t + phase) + 22 * Math.sin(3 * t);
            return `${j ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
          }).join(" ");
          return (
            <path
              key={i}
              d={`${d}Z`}
              stroke={i % 5 === 0 ? "var(--color-stage-ink)" : "var(--color-mist)"}
              strokeWidth={i % 5 === 0 ? 1.6 : 1}
              opacity={0.26 + i * 0.018}
            />
          );
        })}
      </g>
      <circle cx="400" cy="180" r="4" fill="var(--color-stage-ink)" />
      <path d="M24 173v14m752-14v14" stroke="var(--color-mist)" />
    </svg>
  );
}
