const paths: Record<string, string> = {
  chevron: "m6 9 6 6 6-6",
  speaker: "M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q7 7 0 14",
  muted: "M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  beamed: "M8 5l12-2v13a3 2 0 1 1-1-1.5V8L9 10v8a3 2 0 1 1-1-1.5Z",
  quaver: "M12 17V3q2 4 7 4v5q-5-.5-7-4M12 17a4 3 0 1 1-8 0 4 3 0 0 1 8 0Z",
  wave: "M2 12h3l3-7 4 14 4-13 3 6h3",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  back: "M20 12H5m6-6-6 6 6 6",
  down: "M12 4v15m-6-6 6 6 6-6",
  head: "M3 14v-2a9 9 0 0 1 18 0v2M3 14v3a2 2 0 0 0 2 2h2v-7H5a2 2 0 0 0-2 2Zm18 0v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2Z",
  note: "M9 18V5l11-2v13M9 9l11-2M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0Zm11-2a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z",
  interval:
    "M3 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm13-12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0ZM9 15l6-6",
  chord: "m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5",
  progression: "M3 18v-4h5v4H3Zm7-5V9h5v4h-5Zm7-5V4h4v4h-4Z",
  target:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-5 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
  play: "m9 5 11 7-11 7Z",
  pause: "M9 5v14m6-14v14",
  replay: "M4 11a8 8 0 1 1 1 6M4 5v6h6",
  home: "m3 11 9-8 9 8v9h-6v-6H9v6H3Z",
  chart: "M4 4v16h16M8 15l4-4 3 2 5-6",
  settings: "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2m12-7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
  check: "m5 12 4 4L19 6",
  close: "m6 6 12 12M18 6 6 18",
  bulb: "M9 18h6m-5 3h4M9 15c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7Z",
  lock: "M6 10h12v10H6Zm2 0V7a4 4 0 1 1 8 0v3",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2",
  fire: "M12 22c-6 0-8-4-7-8 .5-2 2-3 3-5 0 3 2 3 2 3 2-3 3-6 2-10 5 4 8 9 7 14-.5 4-3 6-7 6Z",
  keyboard: "M4 5h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V6q0-1 1-1ZM7.5 5v7h3V5m3 0v7h3V5M9 12v7m6-7v7",
  menu: "M4 6h16M4 12h16M4 18h16",
};
export default function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name] || paths.wave} />
    </svg>
  );
}
