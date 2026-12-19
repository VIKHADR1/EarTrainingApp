import type { ReactNode } from "react";
import Logo from "../design-system/Logo";
import Icon from "../design-system/Icon";
import { subtle, wrap } from "../design-system/styles";

export default function Frame({
  children,
  go,
  theme,
  toggle,
}: {
  children: ReactNode;
  go: (p: string) => void;
  theme: string;
  toggle: () => void;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className={`${wrap} flex min-h-[72px] items-center justify-between`}>
          <Logo onClick={() => go("landing")} />
          <button aria-label="Toggle color theme" className={`${subtle} w-11`} onClick={toggle}>
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}
