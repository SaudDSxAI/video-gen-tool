import { clamp, eo, wordAt as w, prog } from "./common";
import type { PartKey } from "./Parts";

/** the moment each part gets added to the blueprint (tied to the spoken word) */
export const partTimes = (): Record<PartKey, number> => ({
  chassis: w(3, "body") - 0.1,
  wheels: w(3, "body") + 0.5,
  solar: w(3, "solar"),
  battery: w(3, "battery"),
  tank: w(3, "tank"),
  computer: w(4, "computer"),
  cams: w(4, "cameras"),
  leds: w(4, "led"),
  nozzles: w(5, "nozzles"),
  gps: w(6, "gps"),
  lidar: w(6, "lidar"),
  radar: w(6, "radar"),
});
export const partR = (t: number, pt = partTimes()): Partial<Record<PartKey, number>> => {
  const o: Partial<Record<PartKey, number>> = {};
  (Object.keys(pt) as PartKey[]).forEach((k) => { o[k] = prog(t, pt[k], pt[k] + (k === "chassis" ? 1.4 : k === "wheels" ? 1.1 : 1.0), eo); });
  return o;
};
export const trayAt = (): Partial<Record<PartKey, number>> => {
  const p = partTimes();
  return { solar: p.solar + 0.9, battery: p.battery + 0.9, tank: p.tank + 0.9, computer: p.computer + 0.9, cams: p.cams + 0.9, leds: p.leds + 0.9, nozzles: p.nozzles + 0.9, gps: p.gps + 0.9, lidar: p.lidar + 0.9, radar: p.radar + 0.9 };
};
export const bit = (t: number, a: number, d = 0.4) => clamp((t - a) / d);
