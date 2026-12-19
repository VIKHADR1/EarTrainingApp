export default function Wave({ active = false }: { active?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-20 items-center justify-center gap-[4px] overflow-hidden"
    >
      {Array.from({ length: 49 }, (_, i) => (
        <span
          key={i}
          className="w-[4px] shrink rounded-full bg-current"
          style={{
            height: 5 + Math.abs(Math.sin(i * 1.5)) * (12 + 48 * Math.exp(-((i - 24) ** 2) / 145)),
            opacity: 0.35 + Math.abs(Math.cos(i)) * 0.6,
            animation: active
              ? `signal ${0.38 + (i % 8) * 0.1}s ease-in-out ${i * -0.03}s infinite`
              : undefined,
          }}
        />
      ))}
    </div>
  );
}
