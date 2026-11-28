import { Platform } from "react-native";

// Design tokens copied 1:1 from the website (src/index.css :root).
export const C = {
  ink: "#0b0b12",
  inkSoft: "#1f2937",
  text: "#111827",
  muted: "#6b7280",
  line: "#e5e7eb",
  bg: "#ffffff",
  bgSoft: "#f7f7f8",
  accent: "#2563eb",
  ok: "#16a34a",
  okBg: "#f0fdf4",
  warn: "#b45309",
  warnBg: "#fffbeb",
  bad: "#dc2626",
  badBg: "#fef2f2",
  white: "#ffffff",
};

export const RADIUS = 16;

// Website: --serif Georgia for headings, --sans Inter/system for text.
export const SERIF = Platform.select({ ios: "Georgia", default: "serif" }) as string;

export const shadowCard = {
  shadowColor: "#0f172a",
  shadowOpacity: 0.08,
  shadowRadius: 15,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

export const COVERS: Record<string, { colors: [string, string, string]; locations: [number, number, number] }> = {
  Conference: { colors: ["#1e293b", "#334155", "#2563eb"], locations: [0, 0.45, 1] },
  Concert: { colors: ["#2b0f0a", "#7c2d12", "#f59e0b"], locations: [0, 0.5, 1] },
  Festival: { colors: ["#3b0764", "#9333ea", "#f472b6"], locations: [0, 0.55, 1] },
  Comedy: { colors: ["#18181b", "#7f1d1d", "#ef4444"], locations: [0, 0.55, 1] },
  Sports: { colors: ["#052e16", "#166534", "#84cc16"], locations: [0, 0.55, 1] },
  Education: { colors: ["#0c4a6e", "#0369a1", "#38bdf8"], locations: [0, 0.5, 1] },
  Other: { colors: ["#111827", "#374151", "#6b7280"], locations: [0, 0.55, 1] },
};
