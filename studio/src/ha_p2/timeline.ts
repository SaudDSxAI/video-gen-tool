import { STAGE } from "./layout";
/* voice-driven timeline (seconds). Voice clips l01..l07 (atempo 1.08) are placed one after another with 0.3 s gaps. */
export const VD = [3.6417, 3.7824, 4.7477, 5.043];          // l04..l07 (atempo 1.08). l01-l03 are in the Intro; the 3D build has NO voice
export const VS: number[] = []; { let t = STAGE[4][1] + 1.0; VD.forEach((d) => { VS.push(t); t += d + 0.3; }); }
const V = VS;
export const S4E = STAGE[4][1];
// finale events are pinned to the words: "...turns on" (l04, l05), "switches on" (l06), "four bulbs ... and a fan" (l07)
export const SM = { a: V[0] - 0.3, sp0: V[0] + 0.15, sp1: V[0] + 1.5, on: V[0] + 2.9, off: V[0] + 4.4 };
export const HT = { a: V[1] - 0.1, pill: V[1] + 2.4, on: V[1] + 3.0, off: V[1] + 4.6 };
export const DK = { a: V[2] + 0.1, on: V[2] + 3.3, off: V[2] + 4.9 };
export const BULB_ON = [V[3] + 1.7, V[3] + 1.95, V[3] + 2.2, V[3] + 2.45];
export const FAN_ON = V[3] + 3.0, ALL_OFF = V[3] + 4.5;
export const END_T = ALL_OFF + 2.6;
