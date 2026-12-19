import Icon from "../design-system/Icon";

export default function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Aural home"
      className="inline-flex min-h-11 items-center gap-2 text-[27px] leading-none font-semibold tracking-[-.07em]"
    >
      <span className="grid size-8 place-items-center rounded-full bg-stage text-mist ring-1 ring-line">
        <Icon name="wave" size={20} />
      </span>
      aural
    </button>
  );
}
