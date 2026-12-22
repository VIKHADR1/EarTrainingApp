import { useEffect, useRef, useState } from "react";
import { apiOrigin } from "../api/client";
import { primary, subtle } from "./styles";

export default function ConnectionDialog({
  connecting,
  failed,
  sessionChanged,
  onRetry,
  onBack,
}: {
  connecting: boolean;
  failed: boolean;
  sessionChanged?: boolean;
  onRetry: () => void;
  onBack?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    // Avoid flashing a loading screen during ordinary, fast requests.
    const open = window.setTimeout(() => dialog.showModal(), connecting ? 0 : 500);
    const message = window.setTimeout(() => setSlow(true), 4500);
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(message);
      dialog.close();
    };
  }, [connecting]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="connection-title"
      onCancel={(event) => {
        event.preventDefault();
        onBack?.();
      }}
      className="m-auto w-[min(90vw,24rem)] rounded-3xl bg-panel p-8 text-center text-ink shadow-xl backdrop:bg-stage/35 backdrop:backdrop-blur-sm"
    >
      {!failed && (
        <div
          aria-hidden="true"
          className="relative mx-auto mb-5 flex size-16 items-center justify-center gap-1 text-accent"
        >
          <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-wash border-t-current" />
          {[10, 20, 28, 16, 10].map((height, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-current"
              style={{
                height,
                animation: `signal .65s ease-in-out ${-i * 0.12}s infinite`,
              }}
            />
          ))}
        </div>
      )}
      <div role="status">
        <h2 id="connection-title" className="text-xl font-bold tracking-tight">
          {sessionChanged
            ? "Your session changed"
            : failed
              ? "Couldn’t connect to Aural"
              : connecting
                ? "Connecting to Aural…"
                : "Loading…"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted">
          {sessionChanged
            ? "Refresh the page to continue. You may need to sign in again."
            : failed
              ? "Check your connection and try again."
              : connecting || slow
                ? "The practice server may be waking up. This can take a minute."
                : "Waiting for the practice server."}
        </p>
      </div>
      {failed && (
        <div className="mt-5">
          <button className={primary} onClick={onRetry}>
            {sessionChanged ? "Refresh" : "Try again"}
          </button>
          {apiOrigin && !sessionChanged && (
            <a className="mt-3 block text-sm text-accent underline" href={apiOrigin}>
              Open the backup site
            </a>
          )}
        </div>
      )}
      {onBack && (
        <button className={subtle + " mt-3"} onClick={onBack}>
          Keep browsing
        </button>
      )}
    </dialog>
  );
}
