import { BoardId } from "./theme";
type R = [number, number, number, number];
/** ar = width / height of the cut-out PNG. Rects are normalised (0..1) on the photo. */
export const BOARDS: Record<BoardId, { ar: number; chip: R; digital?: R; analog?: R }> = {
  uno: { ar: 1.434, chip: [0.468, 0.595, 0.475, 0.215], digital: [0.31, 0.0, 0.63, 0.14], analog: [0.745, 0.82, 0.215, 0.18] },
  mega: { ar: 2.0298, chip: [0.465, 0.33, 0.14, 0.3], digital: [0.885, 0.02, 0.1, 0.88], analog: [0.52, 0.83, 0.41, 0.17] },
  esp32: { ar: 0.5073, chip: [0.195, 0.115, 0.64, 0.335] },
  pico2: { ar: 1.4313, chip: [0.4, 0.37, 0.2, 0.21] },
  stm32: { ar: 0.8553, chip: [0.41, 0.61, 0.17, 0.18] },
};
