import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, SEC_START as L, TOTAL, VOICE_END, WORDS, sf, wordAt as w } from "./common";
import { s1Times } from "./Scenes1";
import { s2Times } from "./Scenes1";
import { s3Times } from "./Scenes2";
import { s4Times } from "./Scenes3";
import { s5Times, fireTimes } from "./Scenes4";
import { s6Times } from "./Scenes5";
import { s7Times } from "./Scenes6";
import { s8Times } from "./Scenes7";
import { partTimes, trayAt } from "./Build";

/* ------------------------------------------------------------------
   SOUND for the weed-robot video.
   Every sfx file was measured: peak is -3 dBFS in all of them, mean level differs.
   - cue(at, file, peakDb, len): a short sound, `peakDb` = wanted PEAK level in dBFS
   - bed(at, file, meanDb, len): a quiet ambience, `meanDb` = wanted AVERAGE level in dBFS
   The voice sits at about -22 LUFS here; the final loudness is set after the render.
------------------------------------------------------------------ */
const MEAN: Record<string, number> = {
  forest_birds_1: -27.6, forest_birds_2: -22.4, wind_1: -16.7, wind_gust_1: -20.0, crowd_murmur_1: -22.9, machine_hum_1: -13.4, electric_hum_2: -14.4,
  insects_night_1: -17.6, gears_mechanism_1: -27.8, motor_whir_2: -18.1, water_flow_1: -27.0, space_ambience_1: -11.8, server_hum_1: -13.7,
};
type Cue = { at: number; file: string; db: number; len: number; bed?: { fi: number; fo: number } };
const cue = (at: number, file: string, db = -24, len = 1.2): Cue => ({ at, file, db, len });
const bed = (at: number, file: string, meanDb: number, len: number, fi = 1.2, fo = 1.5): Cue => ({ at, file, db: meanDb, len, bed: { fi, fo } });

const buildCues = (): Cue[] => {
  const k1 = s1Times(), k2 = s2Times(), k3 = s3Times(), k4 = s4Times(), k5 = s5Times(), k6 = s6Times(), k7 = s7Times(), k8 = s8Times();
  const pt = partTimes(), ta = trayAt();
  const out: Cue[] = [];
  const add = (...c: Cue[]) => out.push(...c);

  /* ---- section changes: a soft slide (NOT a whoosh) ---- */
  [3, 4, 5, 6, 7, 8].forEach((n) => add(cue(L(n) - 0.25, "ui_slide_in_3", -27, 0.5)));

  /* ---- 1 hook ---- */
  add(
    bed(0, "forest_birds_1", -45, k1.isnt + 1.6, 0.8, 1.2),                                           // quiet dawn at the start
    cue(k1.find - 0.02, "scan_beep_1", -27, 0.3),
    cue(k1.only + 0.52, "water_drip_2", -19, 0.5),                                                   // the drop lands on the weed
    cue(k1.isnt - 0.2, "riser_short_3", -27, 0.9),
    cue(k1.isnt - 0.15, "whoosh_fast", -19, 0.45),                                                   // WHOOSH #1: photo -> blueprint
    cue(k1.concept, "ui_pop_3", -25, 0.3),
    cue(k1.lets, "ui_confirm_3", -26, 0.5),
  );

  /* ---- 2 the problem ---- */
  add(
    cue(k2.compete - 0.05, "ui_slide_in_1", -27, 0.7),
    cue(k2.water, "water_drip_2", -26, 0.5), cue(k2.sun, "magic_sparkle_1", -29, 0.9), cue(k2.food, "ui_pop_2", -27, 0.3),
    cue(k2.harvest, "downlifter_2", -24, 0.8),
    cue(k2.removing - 0.4, "ui_slide_in_1", -27, 0.7),
    cue(k2.time, "clock_tick_1", -27, 1.4), cue(k2.labour, "ui_pop_3", -25, 0.3), cue(k2.killer, "ui_pop_4", -25, 0.3),
    cue(k2.spraying - 0.1, "steam_hiss_2", -28, 1.5), cue(k2.wastes, "ui_pop_2", -27, 0.3), cue(k2.affect, "error_buzz_1", -29, 0.5),
    cue(k2.what - 0.1, "swish_fast_3", -27, 0.35),
    cue(k2.find, "scan_beep_1", -27, 0.3), cue(k2.treat, "water_drip_1", -24, 0.4),
    cue(k2.researchers + 0.25, "impact_soft_1", -22, 0.3),
    cue(k2.our - 0.1, "ui_slide_in_3", -26, 0.4), cue(k2.solar - 0.2, "magic_sparkle_2", -24, 1.4), cue(k2.self - 0.1, "ui_pop_3", -25, 0.3),
    cue(k2.self + 0.5, "lock_snap_1", -22, 0.4),
  );

  /* ---- 3 the body ---- */
  add(
    cue(pt.chassis, "lock_snap_3", -24, 0.4), cue(pt.wheels, "lock_snap_2", -24, 0.3), cue(pt.solar, "lock_snap_3", -24, 0.4),
    cue(pt.battery, "lock_snap_2", -24, 0.3), cue(pt.tank, "lock_snap_3", -24, 0.4),
    cue(k3.solar + 0.3, "magic_sparkle_2", -27, 1.3),
    cue(k3.battery + 0.3, "power_up_2", -29, 2.0),
    cue(k3.wheel, "motor_whir_3", -28, 0.9), cue(k3.computer, "ui_pop_4", -26, 0.3), cue(k3.cameras, "camera_shutter_2", -26, 0.3),
    cue(k3.lights, "electric_zap_1", -28, 0.5), cue(k3.sprayers, "water_drip_1", -26, 0.4),
    cue(k3.backup, "ui_confirm_2", -26, 0.8),
    cue(k3.clouds, "wind_gust_1", -36, 2.0), cue(k3.low, "alarm_beep_1", -28, 0.6),
    cue(k3.parks, "motor_whir_3", -26, 1.3), cue(k3.sunny, "magic_sparkle_2", -27, 1.3), cue(k3.panels, "power_up_2", -29, 2.2),
    cue(k3.message, "message_send_2", -23, 1.0), cue(k3.phone + 0.3, "notification_ping_2", -23, 1.3),
    cue(k3.tank, "ui_pop_3", -26, 0.3), cue(k3.lasts, "ui_confirm_3", -26, 0.5),
    cue(k3.edge, "motor_whir_3", -27, 1.2), cue(k3.refills, "lock_snap_1", -22, 0.4),
  );
  (Object.keys(ta) as (keyof typeof ta)[]).forEach((key) => { if (ta[key] !== undefined && key !== "solar") add(cue(ta[key]!, "ui_pop_1", -29, 0.25)); });
  add(cue(ta.solar!, "ui_pop_1", -29, 0.25));

  /* ---- 4 the brain and the eyes ---- */
  add(
    cue(pt.computer, "lock_snap_3", -24, 0.4),
    cue(k4.computer + 0.4, "scifi_interface_2", -27, 0.5), cue(k4.drain, "power_down_2", -31, 1.4),
    cue(k4.model, "data_blips_2", -29, 2.2),
    cue(pt.cams, "camera_shutter_1", -24, 0.4), cue(k4.cameras + 0.4, "camera_shutter_2", -26, 0.3), cue(k4.down, "scan_beep_2", -27, 0.3),
    cue(k4.tell, "ui_pop_4", -26, 0.3), cue(k4.hard, "error_buzz_1", -31, 0.5), cue(k4.same, "ui_pop_2", -27, 0.3),
    cue(k4.sunlight, "magic_sparkle_1", -29, 0.9), cue(k4.shakes, "glitch_3", -27, 0.6),
    cue(pt.leds, "lock_snap_2", -24, 0.3), cue(k4.led, "electric_zap_1", -26, 0.5), cue(k4.flash, "camera_shutter_1", -22, 0.4),
    cue(k4.steadier, "success_chime_2", -24, 0.8), cue(k4.cover, "lock_snap_1", -23, 0.4), cue(k4.glare, "ui_pop_3", -27, 0.3),
    cue(k4.combines, "scifi_interface_2", -26, 0.5), cue(k4.position, "radar_ping_2", -28, 1.4), cue(k4.exactly, "scan_beep_3", -25, 0.4),
    cue(k4.weed, "lock_snap_1", -21, 0.4),
  );

  /* ---- 5 the sprayer ---- */
  add(
    cue(k5.bar, "swish_fast_1", -27, 0.4), cue(k5.nozzles - 0.2, "ui_confirm_4", -29, 0.3),
    cue(pt.nozzles, "lock_snap_3", -24, 0.4),
    ...Array.from({ length: 9 }).map((_, i) => cue(k5.nozzles - 0.2 + i * 0.13 + 0.25, "tick", -27, 0.12)),
    cue(k5.motor, "motor_whir_3", -26, 1.3), cue(k5.direction, "robot_servo_1", -25, 0.9), cue(k5.angle, "robot_servo_3", -25, 1.3),
    cue(k5.up, "robot_servo_2", -22, 1.0), cue(k5.lower, "robot_servo_1", -25, 0.9), cue(k5.exact, "water_drip_1", -23, 0.4), cue(k5.higher, "robot_servo_3", -25, 1.3),
    cue(k5.twenty, "data_blips_1", -29, 2.2),
    cue(k5.windy - 0.3, "wind_gust_1", -38, 5.0),
    cue(k5.cut - 0.1, "downlifter_2", -25, 0.8),
  );
  const drips = ["water_drip_2", "water_drip_1", "water_drip_3"];
  fireTimes().forEach((t, i) => add(cue(t, drips[i % 3], i % 3 === 2 ? -21 : -24, 0.5)));

  /* ---- 6 driving itself ---- */
  add(
    cue(k6.person, "ui_pop_4", -26, 0.3), cue(k6.person + 0.8, "lock_snap_1", -23, 0.4),
    cue(k6.map, "radar_ping_2", -28, 1.4), cue(k6.once, "switch_click_1", -24, 0.3), cue(k6.plans, "ui_confirm_3", -26, 0.5),
    cue(k6.drives, "motor_whir_3", -26, 1.3), cue(k6.neat, "success_chime_2", -25, 0.8),
    cue(k6.electric, "electric_zap_1", -28, 0.5), cue(k6.wheel, "motor_whir_3", -27, 1.0),
    cue(k6.flexible, "gears_mechanism_1", -33, 2.5), cue(k6.uneven, "ui_pop_2", -27, 0.3),
    cue(k6.rtk, "radar_ping_1", -27, 2.4), cue(pt.gps, "lock_snap_3", -24, 0.4), cue(k6.accurate, "scan_beep_2", -26, 0.3), cue(k6.cm, "scan_beep_3", -25, 0.4),
    cue(k6.motion, "robot_servo_3", -28, 1.0), cue(k6.turn, "ui_pop_2", -28, 0.3), cue(k6.tilt, "ui_pop_4", -28, 0.3),
    cue(k6.ahead, "radar_ping_2", -28, 1.4), cue(k6.lidar, "laser_2", -25, 0.95), cue(pt.lidar, "lock_snap_2", -24, 0.3),
    cue(k6.radar, "radar_ping_1", -26, 2.4), cue(pt.radar, "lock_snap_3", -24, 0.4),
    cue(k6.depth, "camera_shutter_2", -27, 0.3), cue(k6.shape, "ui_pop_3", -27, 0.3),
    cue(k6.thermal, "scifi_interface_1", -26, 0.5), cue(k6.heat, "magic_sparkle_1", -30, 0.9), cue(k6.animal, "ui_pop_4", -27, 0.3),
    cue(k6.way, "ui_pop_2", -28, 0.3), cue(k6.slows, "power_down_2", -31, 1.2), cue(k6.steers, "swish_fast_3", -27, 0.35), cue(k6.stops, "lock_snap_1", -22, 0.4),
    cue(k6.close, "alarm_beep_1", -29, 0.6), cue(k6.off, "power_down_1", -29, 1.6),
    cue(k6.unreliable, "error_buzz_1", -31, 0.6), cue(k6.breaks, "glitch_3", -27, 0.6), cue(k6.pauses, "lock_snap_2", -24, 0.3),
    cue(k6.alerts, "notification_ping_3", -24, 0.4), cue(k6.alerts + 0.45, "notification_ping_3", -24, 0.4),
    cue(k6.testing + 0.1, "impact_soft_1", -21, 0.3),
  );

  /* ---- 7 other fields ---- */
  add(
    cue(k7.rows - 0.3, "ui_slide_in_1", -27, 0.7), cue(k7.between, "ui_pop_2", -27, 0.3), cue(k7.targets, "scan_beep_2", -26, 0.3),
    cue(k7.look - 0.3, "ui_slide_in_1", -27, 0.7), cue(k7.special, "ui_pop_3", -27, 0.3), cue(k7.training, "data_blips_4", -31, 1.6), cue(k7.exact, "scan_beep_3", -26, 0.4), cue(k7.ground, "robot_servo_1", -27, 0.8),
    cue(k7.sports - 0.3, "ui_slide_in_1", -27, 0.7), cue(k7.wide, "swish_fast_3", -28, 0.35), cue(k7.soft, "ui_pop_4", -27, 0.3),
    bed(k7.sports - 0.2, "crowd_murmur_1", -47, 9.5, 1.5, 2.5),
    cue(k7.orchards - 0.3, "ui_slide_in_1", -27, 0.7), cue(k7.narrower, "swish_fast_1", -28, 0.35), cue(k7.leaves, "ui_pop_2", -28, 0.3),
    bed(k7.orchards - 0.2, "forest_birds_2", -46, 10.5, 1.5, 2.5),
    cue(k7.bigger, "ui_confirm_2", -26, 0.8), cue(k7.charge, "power_up_2", -30, 2.2),
    cue(k7.tall - 0.3, "ui_slide_in_1", -27, 0.7), cue(k7.raised, "robot_servo_3", -27, 1.2), cue(k7.drives, "motor_whir_3", -27, 1.2), cue(k7.touching, "ui_pop_3", -27, 0.3),
    cue(k7.core, "ui_pop_1", -27, 0.3), cue(k7.only, "ui_pop_2", -27, 0.3), cue(k7.body, "ui_pop_3", -26, 0.3), cue(k7.sensors, "ui_pop_4", -26, 0.3),
    cue(k7.aitrain, "ui_pop_1", -26, 0.3), cue(k7.layout, "ui_pop_2", -26, 0.3), cue(k7.match, "success_chime_2", -23, 0.8),
  );

  /* ---- 8 limits and the question ---- */
  add(
    cue(k8.chall - 0.1, "downlifter_1", -27, 1.0),
    cue(k8.wind, "wind_gust_1", -36, 3.0), cue(k8.droplets, "water_drip_3", -22, 0.4), cue(k8.nozzles, "ui_pop_2", -27, 0.3), cue(k8.clog, "error_buzz_1", -31, 0.5),
    cue(k8.ai, "ui_pop_4", -27, 0.3), cue(k8.mis, "glitch_3", -27, 0.6),
    cue(k8.some, "ui_pop_2", -27, 0.3), cue(k8.more, "ui_pop_3", -27, 0.3), cue(k8.treatment, "ui_pop_4", -27, 0.3),
    cue(k8.resist, "scan_beep_2", -27, 0.3), cue(k8.manage, "ui_confirm_3", -27, 0.5),
    cue(k8.most - 0.1, "ui_slide_in_3", -26, 0.4), cue(k8.joining, "lock_snap_3", -24, 0.4), cue(k8.testing, "lock_snap_2", -24, 0.3),
    cue(k8.but - 0.1, "ui_slide_in_1", -26, 0.7),
    cue(k8.solar, "ui_pop_1", -27, 0.3), cue(k8.precise, "ui_pop_2", -27, 0.3), cue(k8.machine, "ui_pop_3", -26, 0.3), cue(k8.obstacle, "ui_pop_4", -26, 0.3), cue(k8.targeted, "ui_pop_1", -25, 0.3),
    cue(k8.shown, "success_chime_1", -26, 2.4),
    // the payoff: riser peaks exactly on "together", ONE big hit (whoosh #2), then a soft shimmer
    cue(k8.together - 2.5, "riser_long_1", -27, 2.8),
    cue(k8.together - 0.05, "whoosh_hit_3", -17, 3.0),
    cue(k8.together, "reveal_shimmer_1", -26, 1.7),
    cue(k8.comments, "message_send_1", -24, 0.5), cue(k8.follow, "notification_ping_3", -24, 0.4),
  );
  return out.filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
};

const SFX_BOOST = 2;   // dB, all short sounds
const fadeFrames = Math.round(0.05 * FPS);
const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = c.bed ? Math.pow(10, (c.db - MEAN[c.file]) / 20) : Math.pow(10, (c.db + 3 + SFX_BOOST) / 20);
  const vol = (f: number) => {
    if (c.bed) return g * interpolate(f, [0, c.bed.fi * FPS, dur - c.bed.fo * FPS, dur], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return g * Math.min(1, Math.max(0, (dur - f) / fadeFrames));
  };
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`weedbot/sfx/${c.file}.wav`)} volume={vol} loop={!!c.bed} />
    </Sequence>
  );
};

/* ---------------- music: 3 acts, ducked under the voice ---------------- */
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => {
    const last = s[s.length - 1];
    if (last && wd.start - last.b < 0.5) last.b = Math.max(last.b, wd.end);
    else s.push({ a: wd.start, b: wd.end });
  });
  return s;
})();
const duckAt = (t: number) => {
  let d = 0;
  for (const g of SEGS) {
    if (t < g.a - 0.3) break;
    if (t > g.b + 0.5) continue;
    d = Math.max(d, interpolate(t, [g.a - 0.25, g.a + 0.05, Math.max(g.b, g.a + 0.1), Math.max(g.b, g.a + 0.1) + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const MUSIC_UNDER = 0.095, MUSIC_GAP = 0.19;
const ACTS = [
  { file: "music_a", from: 0, to: L(5) + 1.5, fi: 1.5 },
  { file: "music_b", from: L(5) - 1.5, to: L(7) + 1.5, fi: 3 },
  { file: "music_c", from: L(7) - 1.5, to: VOICE_END + 3.4, fi: 3 },
];
const END_T = TOTAL / FPS;
const moment = (t: number) => {
  const k8 = s8Times();
  const dip = 1 - 0.55 * interpolate(t, [k8.exciting - 0.4, k8.exciting + 0.2, k8.together - 0.35, k8.together - 0.1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const swell = 1 + 1.4 * interpolate(t, [k8.together - 0.1, k8.together + 0.4, k8.together + 2.8, k8.together + 4.5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const k5 = s5Times();
  const entry = 1 + 0.5 * interpolate(t, [k5.sprayer - 0.5, k5.sprayer + 0.5, k5.sprayer + 3, k5.sprayer + 5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return dip * swell * entry;
};
const actVolume = (a: (typeof ACTS)[number]) => (f: number) => {
  const t = a.from + f / FPS;
  const lvl = MUSIC_GAP - (MUSIC_GAP - MUSIC_UNDER) * duckAt(t);
  const isLast = a.file === "music_c";
  const env = interpolate(t, [a.from, a.from + a.fi, a.to - 3, a.to], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tail = isLast ? interpolate(t, [VOICE_END + 0.2, END_T - 0.1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return lvl * moment(t) * env * tail;
};

export const WeedBotSound: React.FC = () => {
  const cues = React.useMemo(buildCues, []);
  return (
    <>
      <Audio src={staticFile("weedbot/voice.wav")} />
      {ACTS.map((a) => (
        <Sequence key={a.file} from={sf(a.from)} durationInFrames={sf(a.to - a.from) + 2} layout="none">
          <Audio src={staticFile(`weedbot/${a.file}.mp3`)} volume={actVolume(a)} />
        </Sequence>
      ))}
      {cues.map((c, i) => <CueAudio key={i} c={c} />)}
    </>
  );
};
export const soundCueList = buildCues;
