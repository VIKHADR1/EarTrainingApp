import type { ReactNode } from "react";
import Logo from "../design-system/Logo";
import Icon from "../design-system/Icon";
import { wrap } from "../design-system/styles";

const nav = [
  ["dashboard", "Overview", "home"],
  ["tracks", "Tracks", "chord"],
  ["absolute", "Absolute Pitch", "target"],
  ["progress", "Progress", "chart"],
  ["settings", "Settings", "settings"],
];
export default function Shell({
  children,
  page,
  go,
}: {
  children: ReactNode;
  page: string;
  go: (p: string) => void;
}) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className={`${wrap} flex min-h-[70px] items-center justify-between gap-5`}>
          <Logo onClick={() => go("landing")} />
          <nav
            aria-label="Practice navigation"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-panel px-1 pt-1 pb-[max(.25rem,env(safe-area-inset-bottom))] md:static md:flex md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0 lg:gap-2"
          >
            {nav.map(([id, label, icon]) => (
              <button
                key={id}
                aria-current={page === id ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-full px-0.5 py-1 text-center text-sm font-medium leading-tight wrap-anywhere transition md:flex-row md:gap-2 md:px-3 lg:px-4 ${page === id ? "bg-wash text-ink" : "text-muted hover:bg-wash"}`}
                onClick={() => go(id)}
              >
                <Icon name={icon} size={17} />
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className={`${wrap} pt-8 pb-28 sm:pt-11 md:pb-14`}>{children}</main>
    </div>
  );
}
