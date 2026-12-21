import { useState, type ReactNode } from "react";
import type { Settings } from "../api/client";
import { field, primary, secondary, subtle } from "../design-system/styles";
import SoundRibbon from "../design-system/SoundRibbon";
import Avatar from "../design-system/Avatar";
import Title from "../design-system/Title";

async function thumbnail(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error();
  const image = await createImageBitmap(file);
  try {
    const edge = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#d3e5fa";
    ctx.fillRect(0, 0, 160, 160);
    ctx.drawImage(
      image,
      (image.width - edge) / 2,
      (image.height - edge) / 2,
      edge,
      edge,
      0,
      0,
      160,
      160,
    );
    for (const quality of [0.88, 0.72, 0.48, 0.3]) {
      const encoded = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (encoded.length <= 22000) return encoded;
    }
    throw Error();
  } finally {
    image.close();
  }
}

export default function Profile({
  profile,
  save,
  busy,
  children,
}: {
  profile: Settings;
  save: (profile: Settings) => void;
  busy: boolean;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState(profile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  function change(fields: Partial<Settings>) {
    setDraft((prev) => ({ ...prev, ...fields }));
  }
  async function upload(file: File) {
    setLoading(true);
    setError("");
    try {
      change({ avatar: await thumbnail(file) });
    } catch {
      setError("Choose a readable JPG, PNG or WebP image up to 8 MB.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <Title title="Your profile" />
      <div className="profile-layout">
        <section className="surface identity">
          <SoundRibbon />
          <Avatar name={draft.name || profile.name} avatar={draft.avatar} />
          <h2>{draft.name || profile.name}</h2>
          {draft.username && <p>@{draft.username}</p>}
          <label className={secondary + " relative mt-6 overflow-hidden"}>
            Choose photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="absolute inset-0 cursor-pointer opacity-0"
              disabled={loading || busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(file);
              }}
            />
          </label>
          {draft.avatar && (
            <button
              disabled={loading || busy}
              className={subtle}
              onClick={() => change({ avatar: "" })}
            >
              Remove photo
            </button>
          )}
          <small>
            JPG, PNG or WebP · Up to 8 MB
            <br />
            Cropped to the center when uploaded.
            <br />
            Upload only an image you own or have permission to use.
          </small>
          {error && <p role="alert">{error}</p>}
        </section>
        <form
          className="surface grid min-w-0 gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.name.trim())
              save({
                ...profile,
                name: draft.name.trim(),
                username: draft.username,
                bio: draft.bio?.trim(),
                avatar: draft.avatar,
              });
          }}
        >
          <h2>Personal details</h2>
          <label>
            Display name
            <input
              required
              maxLength={80}
              className={field}
              autoComplete="name"
              value={draft.name}
              onChange={(e) => change({ name: e.target.value })}
            />
          </label>
          <label>
            Username
            <input
              className={field}
              autoCapitalize="none"
              autoComplete="nickname"
              pattern="[A-Za-z0-9_]{3,24}"
              maxLength={24}
              value={draft.username ?? ""}
              onChange={(e) => change({ username: e.target.value })}
              aria-describedby="username-help"
            />
            <small id="username-help">
              Optional · 3–24 letters, numbers or underscores. Clearing your username makes it
              available to others.
            </small>
          </label>
          <label>
            About me
            <textarea
              className={field + " py-3"}
              rows={3}
              placeholder="What are you learning to play?"
              value={draft.bio ?? ""}
              maxLength={160}
              onChange={(e) => change({ bio: e.target.value })}
            />
            <small>{draft.bio?.length ?? 0} / 160</small>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className={primary} disabled={busy || loading || !draft.name.trim()}>
              Save profile
            </button>
            <button
              type="button"
              className={subtle}
              disabled={busy || loading}
              onClick={() => {
                setDraft(profile);
                setError("");
              }}
            >
              Revert changes
            </button>
          </div>
        </form>
        <section className="surface min-w-0">
          <h2>Sign-in & security</h2>
          <p className="mt-2 text-sm break-all text-muted">{profile.email}</p>
          {children}
        </section>
      </div>
    </>
  );
}
