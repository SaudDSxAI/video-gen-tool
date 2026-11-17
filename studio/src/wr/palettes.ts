export type WPal = {
  id: string; name: string; bg: string; ground: string; groundLine: string;
  body: string; bodyDark: string; frame: string; accent: string; glow: string; led: string; solar: string; liquid: string; text: string; envI: number;
  crop: string; weed: string; weedDead: string; soil: string;
};
export const WPALS: Record<string, WPal> = {
  A: { id: "A", name: "Fresh Field", bg: "#DDEBD2", ground: "#8DB36A", groundLine: "#7BA35A", body: "#F2F4EF", bodyDark: "#2B3A2F", frame: "#323B36", accent: "#2FA84F", glow: "#00C8A0", led: "#FFF4C2", solar: "#12305C", liquid: "#9BE86B", text: "#15301E", envI: 0.95,
    crop: "#2F8F3E", weed: "#6FD04C", weedDead: "#7A5A2E", soil: "#6B4A2E" },
  B: { id: "B", name: "Neon Night", bg: "#070B09", ground: "#16231A", groundLine: "#1D3024", body: "#171C19", bodyDark: "#0C0F0D", frame: "#242B27", accent: "#79FF4D", glow: "#FFB020", led: "#E8FFD0", solar: "#0A2A55", liquid: "#A6FF5C", text: "#EAFBE0", envI: 0.55,
    crop: "#1F7A3A", weed: "#9CFF5A", weedDead: "#7A4A18", soil: "#2A1E15" },
  C: { id: "C", name: "Farm Classic", bg: "#FBF3D4", ground: "#9C7A4B", groundLine: "#8B6C41", body: "#2E7D32", bodyDark: "#1E4D22", frame: "#3A3D3B", accent: "#FFD400", glow: "#FF7A00", led: "#FFFBE0", solar: "#12305C", liquid: "#B7F04A", text: "#17361A", envI: 0.9,
    crop: "#3E9B3E", weed: "#8BD43E", weedDead: "#7A4F24", soil: "#6B4A2E" },
};
