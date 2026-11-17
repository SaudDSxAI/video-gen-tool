import React from "react";
import { COBALT, ENT, GREY, INK, LEMON, LS, appear, clamp, eo, lerp, pop, prog, w } from "./common";
import { MONO, MONT } from "./fonts";
import { Frame, Mark, Scene, Small, Stamp, Sticky } from "./Parts";

export const B = { s1: 0, s2: LS("b1") - 0.15, s3: LS("c1") - 0.15, s4: LS("d1") - 0.15, s5: LS("e1") - 0.15 };
type P = { t: number };

/** hand-drawn up arrow that draws itself */
const UpArrow: React.FC<{ t: number; at: number; x: number; y: number }> = ({ t, at, x, y }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.6)), bob = Math.sin(t * 6) * 4 * prog(t, at + 0.6, at + 0.8);
  return (
    <svg width="190" height="200" viewBox="0 0 190 200" style={{ position: "absolute", left: x, top: y + bob }}>
      <path d="M20 180 C 60 150, 70 120, 95 105 S 140 60, 160 20" fill="none" stroke={COBALT} strokeWidth="12" strokeLinecap="round" strokeDasharray="260" strokeDashoffset={260 * (1 - p)} />
      <path d="M118 22 L162 16 L160 60" fill="none" stroke={COBALT} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity={prog(p, 0.8, 1)} />
    </svg>
  );
};

/* ============================================================ 1: the job (a1-a3) */
export const S1: React.FC<P> = ({ t }) => {
  const L = [0.1, w("a1", "FDE") + 0.55, w("a1", "FDE") + 1.14];
  const fw = w("a1", "Forward"), en = w("a1", "Engineer"), job = w("a2", "job"), grow = w("a2", "growing"), over = w("a3", "over");
  const count = Math.round(1000 * eo(prog(t, over, over + 1.3)));
  const sp = appear(t, over);
  return (
    <Scene t={t} from={B.s1} to={B.s2}>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 222, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 250, lineHeight: 1, color: COBALT }}>
        {["F", "D", "E"].map((c, i) => { const p = pop(t, L[i]); return <span key={i} style={{ display: "inline-block", opacity: clamp(p), transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -8}deg)` }}>{c}</span>; })}
      </div>
      <Mark t={t} at={fw} x={0} y={480} w={1080} text="Forward Deployed" size={64} align="center" bg="transparent" />
      <Mark t={t} at={en} x={0} y={556} w={1080} text="Engineer" size={64} align="center" />
      <Frame t={t} at={fw} img="p3_coding" x={90} y={680} w={900} h={470} ox={45} oy={42} />
      <UpArrow t={t} at={grow} x={800} y={1150} />
      {t >= over && (
        <div style={{ position: "absolute", left: 90, top: 1175, opacity: sp, transform: `translateY(${(1 - sp) * 20}px)` }}>
          <div style={{ fontFamily: MONT, fontWeight: 800, fontSize: 140, lineHeight: 1, color: INK }}>+{count.toLocaleString("en-US")}%</div>
          <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: 2, color: COBALT, marginTop: 6 }}>FDE JOB POSTINGS · JAN-AUG 2026 VS 2025</div>
        </div>
      )}
      <Small x={90} y={1360} text="Source: Fortune, Lightcast data" o={appear(t, w("a3", "this"))} size={20} />
    </Scene>
  );
};

/* ============================================================ 2: what an FDE does (b1-b3) */
export const S2: React.FC<P> = ({ t }) => {
  const q = w("b1", "what"), fde = w("b1", "FDE"), ins = w("b2", "inside"), learn = w("b2", "learn"), bld = w("b3", "build"), solves = w("b3", "solves");
  const x = 90, y = 470, ww = 900, hh = 600;
  return (
    <Scene t={t} from={B.s2} to={B.s3}>
      <div style={{ position: "absolute", left: 90, top: 236, fontFamily: MONT, fontWeight: 800, fontSize: 88, lineHeight: 1.05, color: INK, opacity: appear(t, q), transform: `translateY(${(1 - appear(t, q)) * 20}px)` }}>What does an</div>
      <div style={{ position: "absolute", left: 90, top: 330, fontFamily: MONT, fontWeight: 800, fontSize: 104, lineHeight: 1.05, color: COBALT, opacity: appear(t, fde), transform: `translateY(${(1 - appear(t, fde)) * 20}px)` }}>FDE do?</div>
      <Frame t={t} at={fde} img="p1_enter" x={x} y={y} w={ww} h={hh} ox={40} oy={45} o={1 - prog(t, learn, learn + 0.25)} dur={5} />
      <Frame t={t} at={learn} img="p2_whiteboard" x={x} y={y} w={ww} h={hh} ox={50} oy={30} rot={1} o={1 - prog(t, bld, bld + 0.25)} dur={3} />
      <Frame t={t} at={bld} img="p3_coding" x={x} y={y} w={ww} h={hh} ox={68} oy={55} rot={-1} z0={1.15} z1={1.3} dur={3} />
      <Sticky t={t} at={ins} x={90} y={1130} w={280} h={190} no="01" text="Go inside one company" rot={-4} size={36} />
      <Sticky t={t} at={learn} x={400} y={1125} w={280} h={190} no="02" text="Learn its problem" rot={2} size={36} />
      <Sticky t={t} at={bld} x={710} y={1130} w={280} h={190} no="03" text="Build AI software" rot={-2} size={36} />
      <Stamp t={t} at={solves} x={760} y={1000} text="SOLVED ✓" rot={-12} size={70} />
    </Scene>
  );
};

/* ============================================================ 3: the gap (c1-c3) */
const Chip: React.FC<{ s: number }> = ({ s }) => (
  <svg width={s} height={s} viewBox="0 0 64 64"><g stroke={COBALT} strokeWidth="4" fill="none" strokeLinecap="round"><rect x="16" y="16" width="32" height="32" rx="4" fill="#E8EDFB" /><path d="M24 8v8M32 8v8M40 8v8M24 48v8M32 48v8M40 48v8M8 24h8M8 32h8M8 40h8M48 24h8M48 32h8M48 40h8" /></g><text x="32" y="38" textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize="14" fill={COBALT}>AI</text></svg>
);
export const S3: React.FC<P> = ({ t }) => {
  const ai = w("c1", "AI"), one = w("c1", "one"), ins = w("c2", "inside"), hard = w("c2", "hard"), fdes = w("c3", "FDEs"), dothat = w("c3", "do");
  const cp = pop(t, ai);
  const bridge = eo(prog(t, fdes, fdes + 0.6));
  const hardO = t >= fdes ? 1 - prog(t, fdes, fdes + 0.2) : 1;
  return (
    <Scene t={t} from={B.s3} to={B.s4}>
      {t >= ai && (
        <div style={{ position: "absolute", left: 240, top: 240, width: 600, height: 200, opacity: clamp(cp), transform: `scale(${0.8 + 0.2 * cp}) rotate(-1deg)`, background: "#fff", border: `7px solid ${INK}`, boxShadow: `12px 12px 0 ${COBALT}`, display: "flex", alignItems: "center", gap: 26, padding: "0 34px", boxSizing: "border-box" }}>
          <Chip s={120} />
          <div style={{ fontFamily: MONT, fontWeight: 800, fontSize: 70, color: INK }}>AI model</div>
        </div>
      )}
      <Stamp t={t} at={one} x={790} y={430} text="BUILT ✓" rot={-10} size={50} />
      {/* the gap: dashed (not connected), then the FDE bridge */}
      <svg width="1080" height="1920" style={{ position: "absolute", left: 0, top: 0 }}>
        {t >= ins && <line x1="540" y1="455" x2="540" y2="760" stroke={INK} strokeWidth="6" strokeDasharray="16 16" opacity={appear(t, ins) * (1 - bridge)} />}
        {t >= fdes && <line x1="540" y1="455" x2="540" y2={455 + 305 * bridge} stroke={COBALT} strokeWidth="16" strokeLinecap="round" />}
      </svg>
      <Frame t={t} at={ins} img="p4_servers" x={90} y={770} w={900} h={540} ox={55} oy={55} rot={1.2} dur={6} />
      <Sticky t={t} at={w("c2", "real")} x={110} y={790} w={330} h={110} text="Real company" rot={-5} size={40} />
      {t >= hard && hardO > 0 && <div style={{ opacity: hardO }}><Mark t={t} at={hard} x={0} y={560} w={1080} text="The hard part" size={82} align="center" /></div>}
      {t >= fdes && (
        <div style={{ position: "absolute", left: 540, top: 600, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * pop(t, fdes + 0.2)})`, opacity: appear(t, fdes + 0.2), display: "flex", alignItems: "center", gap: 18, background: COBALT, color: "#fff", borderRadius: 80, padding: "14px 40px", boxShadow: `8px 8px 0 ${INK}` }}>
          <svg width="70" height="70" viewBox="0 0 64 64"><g stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round"><circle cx="32" cy="20" r="11" /><path d="M10 58c0-14 10-22 22-22s22 8 22 22" /></g></svg>
          <div style={{ fontFamily: MONT, fontWeight: 800, fontSize: 84, lineHeight: 1 }}>FDE</div>
        </div>
      )}
      <Stamp t={t} at={dothat} x={720} y={1210} text="CONNECTED ✓" rot={-8} size={56} />
    </Scene>
  );
};

/* ============================================================ 4: who is hiring (d1-d2) */
const HIRE: [string, string][] = [["OpenAI,", "OpenAI"], ["Anthropic,", "Anthropic"], ["Google,", "Google"], ["Microsoft", "Microsoft"]];
export const S4: React.FC<P> = ({ t }) => {
  const pal = w("d1", "Palantir"), made = w("d1", "made"), fam = w("d1", "famous"), now = w("d2", "Now"), hire = w("d2", "hiring");
  const pp = pop(t, pal);
  const up = (1 - eo(prog(t, now - 0.1, now + 0.25))) * 330;
  return (
    <Scene t={t} from={B.s4} to={B.s5}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${up}px)` }}>
      {t >= pal && (
        <div style={{ position: "absolute", left: 90, top: 240, width: 900, height: 230, opacity: clamp(pp), transform: `scale(${0.85 + 0.15 * pp}) rotate(-1deg)`, background: "#fff", border: `7px solid ${INK}`, boxShadow: `14px 14px 0 ${COBALT}` }}>
          <div style={{ position: "absolute", left: 40, top: 26, fontFamily: MONT, fontWeight: 800, fontSize: 112, color: INK }}>Palantir</div>
        </div>
      )}
      <Mark t={t} at={made} x={110} y={392} w={900} text="made this job famous" size={44} />
      <Stamp t={t} at={fam} x={830} y={300} text="FAMOUS" rot={-12} size={52} />
      </div>
      <Small x={90} y={545} text="Now hiring FDEs" o={appear(t, now)} color={COBALT} size={32} />
      {HIRE.map(([key, name], i) => {
        const at = w("d2", key), p = appear(t, at);
        if (t < at) return null;
        return (
          <div key={name}>
            <div style={{ position: "absolute", left: 90, top: 600 + i * 168, width: 900, height: 140, opacity: p, transform: `translateX(${(1 - p) * -60}px) rotate(${i % 2 ? 0.8 : -0.8}deg)`, background: "#fff", border: `6px solid ${INK}`, boxShadow: `10px 10px 0 ${LEMON}` }}>
              <div style={{ position: "absolute", left: 36, top: 26, fontFamily: MONT, fontWeight: 800, fontSize: 76, color: INK }}>{name}</div>
            </div>
            <Stamp t={t} at={at + 0.15} x={840} y={670 + i * 168} text="HIRING" rot={-9} size={40} color={t >= hire && Math.floor((t - hire) * 6) % 2 === 0 ? COBALT : COBALT} />
          </div>
        );
      })}
    </Scene>
  );
};

/* ============================================================ 5: follow (e1) */
export const S5: React.FC<P> = ({ t }) => {
  const f = w("e1", "Follow"), m = w("e1", "more");
  return (
    <Scene t={t} from={B.s5} to={99}>
      <Small x={0} y={520} w={1080} text="Easy Go" o={appear(t, f)} color={COBALT} size={40} align="center" />
      <div style={{ position: "absolute", left: 0, width: 1080, top: 580, textAlign: "center", fontFamily: MONT, fontWeight: 800, fontSize: 210, lineHeight: 1, color: INK, opacity: appear(t, f), transform: `translateY(${(1 - appear(t, f)) * 40}px)` }}>Follow</div>
      <Mark t={t} at={m - 0.1} x={0} y={800} w={1080} text="for more" size={130} align="center" />
      <Small x={0} y={1080} w={1080} text="Source: Fortune (Lightcast data), 3 Sep 2026" o={appear(t, m + 0.4) * 0.9} size={20} align="center" />
    </Scene>
  );
};
void ENT; void GREY; void lerp; void w;
