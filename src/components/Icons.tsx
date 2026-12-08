import type { CSSProperties } from "react";

export type IconName =
  | "library"
  | "book"
  | "gear"
  | "search"
  | "more"
  | "play"
  | "pause"
  | "prev"
  | "next"
  | "chevronLeft"
  | "chevronRight"
  | "speaker"
  | "bookmark"
  | "share"
  | "check"
  | "trash"
  | "x"
  | "wifi"
  | "cellular"
  | "battery"
  | "droplet"
  | "sparkle";

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: CSSProperties;
};

const paths: Record<IconName, { d: string; fill?: boolean }[]> = {
  library: [
    { d: "M12 7.2C10.4 5.9 8 5.3 4.7 5.3v12.4c3.3 0 5.7.6 7.3 1.9 1.6-1.3 4-1.9 7.3-1.9V5.3c-3.3 0-5.7.6-7.3 1.9Z" },
    { d: "M12 7.2v12.4" },
  ],
  book: [
    { d: "M7 3.8h9.2A2.8 2.8 0 0 1 19 6.6v13.6H8.4A2.4 2.4 0 0 1 6 17.8V4.8a1 1 0 0 1 1-1Z" },
    { d: "M9.6 3.8v16.4" },
  ],
  gear: [
    { d: "M12 15.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z" },
    { d: "M19.4 14.8a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.3a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.4 1Z" },
  ],
  search: [
    { d: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z" },
    { d: "m16.3 16.3 4.2 4.2" },
  ],
  more: [
    { d: "M6 12h.01M12 12h.01M18 12h.01" },
  ],
  play: [{ d: "M8.5 5.2 18.4 12 8.5 18.8Z", fill: true }],
  pause: [
    { d: "M9 5.5v13M15 5.5v13" },
  ],
  prev: [{ d: "M15 6.5 8.5 12 15 17.5" }],
  next: [{ d: "M9 6.5 15.5 12 9 17.5" }],
  chevronLeft: [{ d: "M14.5 5.5 8 12l6.5 6.5" }],
  chevronRight: [{ d: "M9.5 5.5 16 12l-6.5 6.5" }],
  speaker: [
    { d: "M4 9.5h3l4-3.2v11.4l-4-3.2H4Z" },
    { d: "M15.5 8.7a4.5 4.5 0 0 1 0 6.6" },
    { d: "M18 6.2a8 8 0 0 1 0 11.6" },
  ],
  bookmark: [{ d: "M7 4.6h10v15.2l-5-3.7-5 3.7Z" }],
  sparkle: [
    { d: "M11 3.6l1.7 4.7 4.7 1.7-4.7 1.7L11 16.4 9.3 11.7 4.6 10l4.7-1.7Z" },
    { d: "M17.6 15.2l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" },
  ],
  share: [
    { d: "M12 15.5V3.6" },
    { d: "m8.2 7.2 3.8-3.6 3.8 3.6" },
    { d: "M5.5 13.2v5.4a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-5.4" },
  ],
  check: [{ d: "m5 12.6 4.4 4.4L19 7.4" }],
  trash: [
    { d: "M5.5 7.5h13" },
    { d: "M9.5 7.5V5.2h5v2.3" },
    { d: "M7 7.5 7.8 19a1.4 1.4 0 0 0 1.4 1.3h5.6a1.4 1.4 0 0 0 1.4-1.3l.8-11.5" },
  ],
  x: [{ d: "M6.5 6.5l11 11M17.5 6.5l-11 11" }],
  wifi: [
    { d: "M3.5 9.2a13 13 0 0 1 17 0" },
    { d: "M6.8 12.7a8.4 8.4 0 0 1 10.4 0" },
    { d: "M10 16a4 4 0 0 1 4 0" },
    { d: "M12 19.2h.01" },
  ],
  cellular: [
    { d: "M4 17v-3M8.7 17v-6M13.3 17V8M18 17V5" },
  ],
  battery: [
    { d: "M3.6 8.4h13.2a1.4 1.4 0 0 1 1.4 1.4v4.4a1.4 1.4 0 0 1-1.4 1.4H3.6Z" },
    { d: "M20.2 11v2" },
    { d: "M5.4 10.6h8.4v2.8H5.4Z", fill: true },
  ],
  droplet: [{ d: "M12 3.6s6 6.2 6 10a6 6 0 1 1-12 0c0-3.8 6-10 6-10Z" }],
};

export function Icon({
  name,
  size = 22,
  color = "currentColor",
  strokeWidth = 1.7,
  style,
}: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ pointerEvents: "none", ...style }}
      aria-hidden="true"
    >
      {paths[name].map((p, i) =>
        p.fill ? (
          <path key={i} d={p.d} fill={color} stroke="none" />
        ) : (
          <path key={i} d={p.d} />
        ),
      )}
    </svg>
  );
}
