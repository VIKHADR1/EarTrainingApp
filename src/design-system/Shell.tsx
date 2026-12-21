import type { ReactNode } from "react";
import Logo from "../design-system/Logo";
import Icon from "../design-system/Icon";

import Avatar from "./Avatar";
const nav = [
  ["dashboard", "Overview", "home"],
  ["tracks", "Tracks", "chord"],
  ["absolute", "Absolute Pitch", "target"],
  ["progress", "Progress", "chart"],
  ["settings", "Settings", "settings"],
];
export default function Shell({
  children,
  name,
  avatar,
  username,
  toggle,
  theme,
  page,
  go,
}: {
  children: ReactNode;
  name: string;
  avatar?: string;
  username?: string;
  toggle: () => void;
  theme: string;
  page: string;
  go: (p: string) => void;
}) {
  return (
    <div className="journey">
      <aside>
        <Logo onClick={() => go("landing")} />
        <nav aria-label="Practice navigation">
          {nav.map(([id, label, icon]) => (
            <button key={id} onClick={() => go(id)} aria-current={id === page ? "page" : undefined}>
              <Icon name={icon} size={21} />
              {label}
            </button>
          ))}
        </nav>
        <button className="account-link" onClick={() => go("profile")}>
          <Avatar name={name} avatar={avatar} />
          <div>
            <strong>{name}</strong>
            <small>{username ? "@" + username : "View profile"}</small>
          </div>
          <Icon name="arrow" size={16} />
        </button>
      </aside>
      <div className="study">
        <header>
          <Logo onClick={() => go("landing")} />

          <button aria-label="Toggle color theme" onClick={toggle}>
            <Icon key={theme} name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <button aria-label="View profile" onClick={() => go("profile")}>
            <Avatar name={name} avatar={avatar} />
          </button>
        </header>
        <main id="main-content" key={page} className={"screen-" + page}>
          {children}
        </main>
      </div>
    </div>
  );
}
