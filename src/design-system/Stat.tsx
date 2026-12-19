import Icon from "../design-system/Icon";

export default function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-sm text-muted">
        {icon && <Icon name={icon} size={17} />} {label}
      </p>
      <p className="mt-2 text-3xl font-semibold tracking-[-.055em]">{value}</p>
    </div>
  );
}
