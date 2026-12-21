// Share the same curved lines across the cover, daily practice and player.
export default function SoundRibbon() {
  return (
    <svg
      aria-hidden="true"
      className="sound-ribbon"
      viewBox="0 0 1000 400"
      fill="none"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          stroke="currentColor"
          strokeWidth="1.25"
          d={`M0 204 C95 ${204 - i * 1.25},135 ${38 + i * 13},230 ${160 + i * 5} S355 ${425 - i * 12},495 ${200 - i} S655 ${220 + i * 14},748 ${206 + i * 2} C840 ${83 + i * 9},895 ${-18 + i * 12},1000 ${177 - i * 1.25}`}
        />
      ))}
    </svg>
  );
}
