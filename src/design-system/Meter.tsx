export default function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-1.5 overflow-hidden rounded-full bg-wash"
    >
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-400"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
