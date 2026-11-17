export type Pal = {
  id: string; name: string;
  bg: string; floor: string; floorLine: string; wall: string; sofa: string; shelf: string; rug: string; plant: string; pot: string;
  clean: string; dirt: string[]; accent: string; hi: string; board: string; text: string; envI: number;
};
export const PALS: Record<string, Pal> = {
  A: { id: "A", name: "Warm Home", bg: "#F3EDE4", floor: "#D6BC95", floorLine: "#C8AB82", wall: "#FFFFFF", sofa: "#4F6D7A", shelf: "#8A6A48", rug: "#E9DDCB", plant: "#3E8E5A", pot: "#C8693E",
    clean: "#EBD7B6", dirt: ["#4A3A2A", "#6B5A44", "#2E2E2E", "#8C7B5E"], accent: "#FF3B30", hi: "#12B5A3", board: "#12794F", text: "#1A1A1A", envI: 0.9 },
  B: { id: "B", name: "Night Lab", bg: "#0B0F15", floor: "#1B222C", floorLine: "#232C38", wall: "#2B3544", sofa: "#3D4C68", shelf: "#54413A", rug: "#273140", plant: "#2E7D55", pot: "#B5543A",
    clean: "#303D4E", dirt: ["#9A8260", "#7B6A58", "#CDB88F", "#8A7A60"], accent: "#B9F23C", hi: "#FF6B57", board: "#0E5A45", text: "#F2F5F7", envI: 0.55 },
  C: { id: "C", name: "Studio Blue", bg: "#E7EBF2", floor: "#C8D1DE", floorLine: "#B9C4D3", wall: "#F8FAFD", sofa: "#F28C38", shelf: "#7E8CA6", rug: "#DCE3EC", plant: "#3F9460", pot: "#F2F2F2",
    clean: "#E6ECF4", dirt: ["#5A4636", "#3C3C3C", "#7C6A52", "#9A5B3A"], accent: "#2F6BFF", hi: "#FF7A1A", board: "#1F6F5C", text: "#12161C", envI: 0.85 },
};
