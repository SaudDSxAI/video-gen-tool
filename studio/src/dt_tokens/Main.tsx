import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import plan from "../../public/dt_tokens/plan.json";
import timeline from "../../public/dt_tokens/timeline.json";
import { itemGain, type Timeline } from "../studio_edit/audio";
const AE = timeline as Timeline;

export const TOKENS_TOTAL = Math.ceil(plan.TOTAL * 30);
// Palette E (Saud, 15 Nov 2026): sand + black text + forest + peach
const BG = "#EFE7D6", INK = "#000000", FOREST = "#1E7A4C", PEACH = "#FFB38A", PAPER = "#FFFBF0", WHITE = "#FFFFFF";
const FONT = "PoppinsTok";
const EV: any = (plan as any).ev;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t: number, a: number, d: number) => clamp((t - a) / d);
const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eb = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const popS = (t: number, a: number, d = 0.35) => (t < a ? 0 : eb(prog(t, a, d)));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const Tx = ({ x, y, t, s = 30, w = 700, fill = INK, a = "middle", op = 1 }: any) => (
  <text x={x} y={y} textAnchor={a} fontFamily={FONT} fontWeight={w} fontSize={s} fill={fill} opacity={op}>{t}</text>
);
const Chip = ({ cx, cy, w, h = 100, t, bg, fg, s = 70, op = 1, sc = 1, wt = 700 }: any) => (
  <g opacity={op} transform={`translate(${cx},${cy}) scale(${sc})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={26} fill={bg} />
    <Tx x={0} y={s * 0.35} t={t} s={s} w={wt} fill={fg} />
  </g>
);
const Pill = ({ x, y, t, s = 34, bg = INK, fg = WHITE, op = 1, sc = 1 }: any) => {
  const w = t.length * s * 0.6 + 56;
  return (
    <g opacity={op} transform={`translate(${x},${y}) scale(${sc})`}>
      <rect x={-w / 2} y={-s * 0.95} width={w} height={s * 1.9} rx={s * 0.95} fill={bg} />
      <Tx x={0} y={s * 0.36} t={t} s={s} w={700} fill={fg} />
    </g>
  );
};

// ---------- scene 1: hook ----------
const HW = [97.8, 230, 160.4, 222.9, 223, 294]; // measured Poppins 800 at 92 px
const HT = ["AI", "does", "not", "read", "your", "words"];
const SP = 26;
const lineLayout = (idx: number[], cy: number) => {
  const tot = idx.reduce((s, i) => s + HW[i], 0) + SP * (idx.length - 1);
  let x = 540 - tot / 2; const out: any = {};
  idx.forEach((i) => { out[i] = { x: x + HW[i] / 2, y: cy }; x += HW[i] + SP; });
  return out;
};
const L1 = lineLayout([0, 1, 2], 560), L2 = lineLayout([3, 4, 5], 690);
const HOOK_A: any = { ...L1, ...L2 };
const CS = 80 / 92, CP = 28, CG = 24, CH = 124;
const chipRow = (idx: number[], cy: number) => {
  const ws = idx.map((i) => HW[i] * CS + CP * 2);
  const tot = ws.reduce((a, b) => a + b, 0) + CG * (idx.length - 1);
  let x = 540 - tot / 2; const out: any = {};
  idx.forEach((i, k) => { out[i] = { x: x + ws[k] / 2, y: cy, w: ws[k] }; x += ws[k] + CG; });
  return out;
};
const HOOK_B: any = { ...chipRow([0, 1, 2], 1000), ...chipRow([3, 4, 5], 1170) };

const Hook = ({ t }: { t: number }) => {
  const out = 1 - prog(t, EV.hookOut, 0.3);
  const p = eio(prog(t, EV.split, 0.45));
  return (
    <g opacity={out}>
      <g opacity={prog(t, EV.sub, 0.2)} transform={`translate(0,${(1 - eo(prog(t, EV.sub, 0.3))) * 14})`}>
        <Tx x={540} y={850} t="It reads small pieces." s={58} w={600} />
      </g>
      {HT.map((w, i) => {
        const st = EV.w[i];
        const a = HOOK_A[i], b = HOOK_B[i];
        const x = lerp(a.x, b.x, p), y = lerp(a.y, b.y, p), sc = lerp(1, CS, p);
        const col = i % 2 === 0 ? FOREST : PEACH, fg = i % 2 === 0 ? WHITE : INK;
        const pop = t < st ? 0 : eb(prog(t, st, 0.28));
        const tcol = p < 0.5 ? INK : fg;
        return (
          <g key={i} opacity={t < st ? 0 : 1} transform={`translate(${x},${y}) scale(${sc * (0.85 + 0.15 * pop)})`}>
            <rect x={-(HW[i] + (CP * 2) / CS) / 2} y={-CH / CS / 2} width={HW[i] + (CP * 2) / CS} height={CH / CS} rx={28 / CS} fill={col} opacity={p} />
            <Tx x={0} y={32} t={w} s={92} w={800} fill={tcol} />
          </g>
        );
      })}
      {HT.map((w, i) => {
        const c0 = EV.coin0 + i * EV.coinStep;
        if (t < c0) return null;
        const b = HOOK_B[i]; const s = popS(t, c0, 0.3);
        return (
          <g key={"c" + i} transform={`translate(${b.x + b.w / 2 + 4},${b.y - CH / 2 - 8}) scale(${s})`}>
            <circle r={31} fill={INK} /><Tx x={0} y={12} t="$" s={36} w={800} fill={WHITE} />
          </g>
        );
      })}
    </g>
  );
};

// ---------- scene 2: tokens ----------
const SZ2 = 70 / 64;
const TokensScene = ({ t }: { t: number }) => {
  const a = prog(t, EV.title0, 0.25) * (1 - prog(t, EV.scene2Out, 0.3));
  const slam = t < EV.tokens ? 0 : 1 + (1 - eb(prog(t, EV.tokens, 0.35))) * 0.9;
  const rows: any[] = [
    { t0: EV.r1, label: "a whole word", chips: [{ t: "words", w: 202.8 * SZ2 + 60, bg: FOREST, fg: WHITE }] },
    { t0: EV.r2, label: "part of a word", chips: [{ t: "talk", w: 127.9 * SZ2 + 60, bg: PEACH, fg: INK }, { t: "ing", w: 105.5 * SZ2 + 60, bg: FOREST, fg: WHITE }] },
    { t0: EV.r3, label: "one character", chips: [{ t: "a", w: 43.5 * SZ2 + 60, bg: PEACH, fg: INK }] },
  ];
  return (
    <g opacity={a}>
      <Tx x={540} y={520} t="These pieces are called" s={56} w={600} op={prog(t, EV.title0, 0.25)} />
      {t >= EV.tokens && (
        <g transform={`translate(540,700) scale(${popS(t, EV.tokens, 0.35)})`}>
          <Tx x={0} y={60} t="TOKENS" s={170} w={800} />
        </g>
      )}
      {t >= EV.r1 - 0.05 && <Pill x={540} y={850} t="EXAMPLE" s={26} op={prog(t, EV.r1 - 0.05, 0.2)} />}
      {rows.map((r, i) => {
        if (t < r.t0) return null;
        const s = popS(t, r.t0, 0.3), y = 980 + i * 130;
        const tot = r.chips.reduce((x: number, c: any) => x + c.w, 0) + 16 * (r.chips.length - 1);
        let x = 740 - tot / 2;
        return (
          <g key={i}>
            <Tx x={100} y={y + 14} t={r.label} s={42} w={600} a="start" op={clamp(s)} />
            {r.chips.map((c: any, k: number) => {
              const cx = x + c.w / 2; x += c.w + 16;
              return <Chip key={k} cx={cx} cy={y} w={c.w} h={100} t={c.t} bg={c.bg} fg={c.fg} s={70} sc={s} />;
            })}
          </g>
        );
      })}
    </g>
  );
};

// ---------- scene 3: byte pair encoding ----------
const WORDS = ["walk", "walking", "talk", "talking", "talked"];
const MERGES: string[][] = [["l", "k"], ["a", "lk"], ["n", "g"], ["i", "ng"]];
const COUNTS = [20, 20, 11, 11];
const applyMerges = (n: number) =>
  WORDS.map((w) => {
    let tk = w.split("");
    for (let m = 0; m < n; m++) {
      const [A, B] = MERGES[m]; const o: string[] = []; let i = 0;
      while (i < tk.length) { if (i < tk.length - 1 && tk[i] === A && tk[i + 1] === B) { o.push(A + B); i += 2; } else { o.push(tk[i]); i++; } }
      tk = o;
    }
    return tk;
  });
const STAGES = [0, 1, 2, 3, 4].map(applyMerges);
const CW = 46, BP = 9, TG = 12;
const charX = (tokens: string[]) => {
  const ws = tokens.map((x) => x.length * CW + BP * 2);
  const tot = ws.reduce((a, b) => a + b, 0) + TG * (tokens.length - 1);
  let x = 540 - tot / 2; const xs: number[] = [];
  tokens.forEach((tk, k) => { for (let c = 0; c < tk.length; c++) xs.push(x + BP + CW * (c + 0.5)); x += ws[k] + TG; });
  return xs;
};
const BpeScene = ({ t }: { t: number }) => {
  const a = prog(t, EV.bpe, 0.2) * (1 - prog(t, EV.scene3Out, 0.3));
  const M: number[] = EV.M, H: number[] = EV.H;
  let stage = 0; for (let k = 0; k < 4; k++) if (t >= M[k]) stage = k + 1;
  const tw = stage > 0 ? eio(prog(t, M[stage - 1], 0.28)) : 1;
  const hl = stage < 4 && t >= H[stage] ? 1 : 0;
  const titleS = popS(t, EV.bpe, 0.4);
  // info pill
  let pill = "";
  for (let k = 0; k < 4; k++) if (t >= EV.pill[k]) pill = `${MERGES[k][0]} + ${MERGES[k][1]}  appear together ${COUNTS[k]} times`;
  if (t >= EV.alk) pill = "alk is in 5 of 5 words";
  if (t >= EV.ing) pill = "ing is in 2 of 5 words";
  return (
    <g opacity={a}>
      <g transform={`translate(540,330) scale(${titleS})`}><Tx x={0} y={30} t="BYTE PAIR" s={100} w={800} /></g>
      <g transform={`translate(540,440) scale(${titleS})`}><Tx x={0} y={30} t="ENCODING" s={100} w={800} /></g>
      <Pill x={540} y={540} t="EXAMPLE" s={26} op={prog(t, EV.tab, 0.2)} />
      <Tx x={540} y={232} t="one common way to pick tokens" s={38} w={600} op={prog(t, EV.bpe + 0.2, 0.3)} />
      {WORDS.map((w, r) => {
        const t0 = EV.tab + r * 0.14;
        if (t < t0) return null;
        const rp = eo(prog(t, t0, 0.3));
        const y = 660 + r * 118;
        const toks = STAGES[stage][r];
        const prevXs = charX(STAGES[Math.max(0, stage - 1)][r].map((x) => x)), newXs = charX(toks);
        const xs = newXs.map((nx, i) => lerp(prevXs[i], nx, tw));
        let ci = 0;
        return (
          <g key={r} opacity={rp} transform={`translate(0,${(1 - rp) * 20})`}>
            {toks.map((tk, k) => {
              const a0 = ci, b0 = ci + tk.length - 1; ci += tk.length;
              const L = xs[a0] - CW / 2 - BP, R = xs[b0] + CW / 2 + BP;
              let fill = PAPER, fg = INK, pulse = 1;
              if (hl) {
                const [A, B] = MERGES[stage];
                const nxt = toks[k + 1], prv = toks[k - 1];
                if ((tk === A && nxt === B) || (tk === B && prv === A)) fill = PEACH;
              }
              if (stage > 0 && tk === MERGES[stage - 1][0] + MERGES[stage - 1][1] && t < M[stage - 1] + 0.45) fill = PEACH;
              if (tk === "alk" && t >= EV.alk) { fill = FOREST; fg = WHITE; pulse = 1 + 0.12 * Math.sin(Math.PI * prog(t, EV.alk, 0.35)); }
              if (tk === "ing" && t >= EV.ing) { fill = FOREST; fg = WHITE; pulse = 1 + 0.12 * Math.sin(Math.PI * prog(t, EV.ing, 0.35)); }
              const cx = (L + R) / 2;
              return (
                <g key={k} transform={`translate(${cx},${y}) scale(${pulse}) translate(${-cx},${-y})`}>
                  <rect x={L} y={y - 44} width={R - L} height={88} rx={18} fill={fill} stroke={INK} strokeWidth={3} />
                  {tk.split("").map((ch, c) => <Tx key={c} x={xs[a0 + c]} y={y + 19} t={ch} s={54} w={700} fill={fg} />)}
                </g>
              );
            })}
          </g>
        );
      })}
      {pill && <Pill x={540} y={1262} t={pill} s={34} sc={1} />}
    </g>
  );
};

// ---------- scene 4: close ----------
const Close = ({ t }: { t: number }) => {
  const out = 1 - prog(t, EV.endcard - 0.25, 0.3);
  const strike = prog(t, EV.nw + 0.15, 0.35);
  const wDim = t >= EV.nw + 0.5 ? 0.55 : 1;
  return (
    <g>
      <g opacity={out}>
        {t >= EV.b1 && <Chip cx={440} cy={700} w={384} h={96} t="TOKEN LIMIT" bg={FOREST} fg={WHITE} s={52} sc={popS(t, EV.b1, 0.3)} />}
        {t >= EV.b2 && <Chip cx={750} cy={700} w={163} h={96} t="BILL" bg={PEACH} fg={INK} s={52} sc={popS(t, EV.b2, 0.3)} />}
        <Tx x={540} y={880} t="count" s={64} w={600} op={prog(t, EV.cnt, 0.2)} />
        {t >= EV.pcs && <Chip cx={350} cy={1050} w={351} h={116} t="pieces" bg={FOREST} fg={WHITE} s={84} sc={popS(t, EV.pcs, 0.35)} />}
        {t >= EV.nw && (
          <g opacity={wDim}>
            <Chip cx={760} cy={1050} w={334} h={116} t="words" bg={PEACH} fg={INK} s={84} sc={popS(t, EV.nw, 0.3)} />
            <line x1={620} y1={1050} x2={620 + 280 * eo(strike)} y2={1050} stroke={INK} strokeWidth={9} strokeLinecap="round" />
          </g>
        )}
      </g>
      {t >= EV.endcard && <Tx x={540} y={990} t="Saud Ahmad" s={96} w={800} op={prog(t, EV.endcard, 0.3)} />}
    </g>
  );
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <rect width={1080} height={1920} fill={BG} />
        <Hook t={t} />
        {t >= EV.title0 && t < EV.scene2Out + 0.4 && <TokensScene t={t} />}
        {t >= EV.bpe && t < EV.scene3Out + 0.4 && <BpeScene t={t} />}
        {t >= EV.scene3Out && <Close t={t} />}
        {(plan as any).capItems.map((cp: any, i: number) => {
          if (t < cp.t0 || t >= cp.t1) return null;
          const op = clamp((t - cp.t0) / 0.1);
          const fs = cp.text.length > 24 ? 44 : 50;
          const w = Math.min(900, cp.text.length * fs * 0.56 + 80);
          return <g key={i} opacity={op}><rect x={540 - w / 2} y={1340} width={w} height={84} rx={42} fill={PAPER} opacity={0.96} /><Tx x={540} y={1397} t={cp.text} s={fs} w={700} /></g>;
        })}
      </svg>
      {/* every clip's volume can be changed on the Studio page (edit/timeline.json -> public/dt_tokens/timeline.json) */}
      {(AE.clips?.voice ?? []).map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * 30)} durationInFrames={Math.max(1, Math.round((c.end - c.start) * 30))}>
          <Audio src={staticFile(c.file ?? "dt_tokens/voice.mp3")} volume={(f) => itemGain(AE, "voice", c.id, c.start + f / 30)} />
        </Sequence>
      ))}
      {/* every sound effect is its own clip, so each one's volume / timing can be changed on its own */}
      {(AE.clips?.sfx ?? []).map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * 30)} durationInFrames={Math.max(1, Math.round((c.end - c.start) * 30))}>
          <Audio src={staticFile(c.file!)} volume={(f) => itemGain(AE, "sfx", c.id, c.start + f / 30)} />
        </Sequence>
      ))}
      {/* background music: one clip per video. Start / end / volume / fades can all be moved in the Studio. */}
      {(AE.clips?.music ?? []).map((c) => (
        <Sequence key={c.id} from={Math.round(c.start * 30)} durationInFrames={Math.max(1, Math.round((c.end - c.start) * 30))}>
          <Audio src={staticFile(c.file!)} loop={c.loop} volume={(f) => itemGain(AE, "music", c.id, c.start + f / 30)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const TokensMain: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    const f = (file: string, weight: string) => new FontFace(FONT, `url(${staticFile(`dt_tokens/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all([f("poppins-latin-600-normal.woff2", "600"), f("poppins-latin-700-normal.woff2", "700"), f("poppins-latin-800-normal.woff2", "800")].map((x) => x.load())).then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  return <Inner />;
};
