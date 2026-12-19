import { heading, eyebrow } from "../design-system/styles";

export default function Title({
  label,
  title,
  description,
}: {
  label?: string;
  title: string;
  description?: string;
}) {
  return (
    <div>
      {label && <p className={`${eyebrow} mb-3`}>{label}</p>}
      <h1 className={heading}>{title}</h1>
      {description && (
        <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">{description}</p>
      )}
    </div>
  );
}
