export default function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="logo" aria-label="Aural home">
      <span aria-hidden="true">
        {[10, 20, 28, 16, 8].map((h) => (
          <i key={h} style={{ height: h }} />
        ))}
      </span>
      Aural
    </button>
  );
}
