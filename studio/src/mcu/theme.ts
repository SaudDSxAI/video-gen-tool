/* Luxury theme. One meaning per colour. */
export const theme = {
  bg: "#0B0D12",
  panel: "#141824",
  text: "#F5F0E6",
  textSoft: "#A39E93",
  line: "#3A3427",
  gold: "#D4B16A",
  caution: "#E3A23B",
  boards: {
    uno: "#2E9E7B",
    mega: "#3B6FC9",
    esp32: "#8E6BD1",
    pico2: "#C0364F",
    stm32: "#C98562",
  },
} as const;
export type BoardId = keyof typeof theme.boards;
export const BOARD_ORDER: BoardId[] = ["uno", "mega", "esp32", "pico2", "stm32"];
