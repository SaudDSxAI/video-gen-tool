import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import { clamp, ELECTRIC_BLUE, FPS, INK, lerp, pop, prog, useBoil, useScene, VIOLET, WHITE } from "./common";

/** Scene 1: Hook - Split screen Brain vs AI with numbers */
export const Scene1: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const brainPop = pop(t, 0.3);
  const aiPop = pop(t, 0.8);
  const num1Pop = pop(t, 1.2);
  const num2Pop = pop(t, 2.5);

  return (
    <AbsoluteFill style={{ opacity: o }}>
      {/* Left side - Brain */}
      <div style={{ position: "absolute", left: 0, top: 300, width: 540, height: 800, textAlign: "center" }}>
        <Img
          src={staticFile("brain-vs-ai/human-brain.png")}
          style={{
            width: 400,
            height: 400,
            marginLeft: 70,
            filter: boil,
            transform: `scale(${brainPop}) rotate(${interpolate(t, [0, 6], [0, -15], { extrapolateRight: "clamp" })}deg)`,
          }}
        />
        {num1Pop > 0.1 && (
          <div
            style={{
              marginTop: 40,
              fontSize: 68,
              fontWeight: 800,
              color: ELECTRIC_BLUE,
              WebkitTextStroke: `8px ${INK}`,
              paintOrder: "stroke fill",
              transform: `scale(${num1Pop})`,
            }}
          >
            86B
          </div>
        )}
      </div>

      {/* Right side - AI */}
      <div style={{ position: "absolute", left: 540, top: 300, width: 540, height: 800, textAlign: "center" }}>
        <Img
          src={staticFile("brain-vs-ai/ai-chip.png")}
          style={{
            width: 400,
            height: 400,
            marginLeft: 70,
            filter: boil,
            transform: `scale(${aiPop})`,
          }}
        />
        {num2Pop > 0.1 && (
          <div
            style={{
              marginTop: 40,
              fontSize: 68,
              fontWeight: 800,
              color: VIOLET,
              WebkitTextStroke: `8px ${INK}`,
              paintOrder: "stroke fill",
              transform: `scale(${num2Pop})`,
            }}
          >
            175B
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 2: The Twist - Zoom into neuron connections */
export const Scene2: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const zoom = interpolate(t, [0, 2, 5], [0.8, 2.5, 2.8], { extrapolateRight: "clamp" });
  const connectionOpacity = clamp((t - 1.5) / 1);

  return (
    <AbsoluteFill style={{ opacity: o, background: "#1a1a2e" }}>
      <div style={{ transform: `scale(${zoom})`, transformOrigin: "540px 960px" }}>
        <Img
          src={staticFile("brain-vs-ai/neuron-network.png")}
          style={{
            position: "absolute",
            left: 140,
            top: 460,
            width: 800,
            height: 800,
            filter: boil,
          }}
        />
        {/* Pulsing connection dots */}
        {[...Array(12)].map((_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          const r = 180 + Math.sin(t * 2 + i) * 40;
          const x = 540 + Math.cos(angle) * r;
          const y = 860 + Math.sin(angle) * r;
          const pulse = 0.7 + 0.3 * Math.sin(t * 3 + i * 0.5);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: ELECTRIC_BLUE,
                opacity: connectionOpacity * pulse,
                boxShadow: `0 0 20px ${ELECTRIC_BLUE}`,
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Scene 3: Brain Facts - 100 trillion connections counter */
export const Scene3: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const brainScale = interpolate(t, [0, 1], [0.6, 1], { extrapolateRight: "clamp" });
  const counter = Math.floor(interpolate(t, [3, 6], [0, 100], { extrapolateRight: "clamp" }));
  const counterPop = pop(t, 2.8);

  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Img
        src={staticFile("brain-vs-ai/neuron-network.png")}
        style={{
          position: "absolute",
          left: 240,
          top: 200,
          width: 600,
          height: 600,
          filter: boil,
          transform: `scale(${brainScale})`,
          opacity: 0.7,
        }}
      />

      {counterPop > 0.1 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 900,
            width: 1080,
            textAlign: "center",
            transform: `scale(${counterPop})`,
          }}
        >
          <div
            style={{
              fontSize: 120,
              fontWeight: 800,
              color: ELECTRIC_BLUE,
              WebkitTextStroke: `10px ${INK}`,
              paintOrder: "stroke fill",
            }}
          >
            {counter}T
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 800,
              color: WHITE,
              marginTop: 20,
              WebkitTextStroke: `6px ${INK}`,
              paintOrder: "stroke fill",
            }}
          >
            connections
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Scene 4: AI Facts - Rigid grid visualization */
export const Scene4: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const gridPop = pop(t, 0.5);

  return (
    <AbsoluteFill style={{ opacity: o, background: "#0a0a15" }}>
      <Img
        src={staticFile("brain-vs-ai/neural-grid.png")}
        style={{
          position: "absolute",
          left: 140,
          top: 360,
          width: 800,
          height: 800,
          filter: boil,
          transform: `scale(${gridPop})`,
        }}
      />

      {/* Static connection lines - no organic movement */}
      {[...Array(8)].map((_, i) => {
        const progress = clamp((t - 1 - i * 0.3) / 0.8);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 200 + i * 80,
              top: 560,
              width: 4,
              height: 600 * progress,
              background: VIOLET,
              opacity: 0.4,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Scene 5: The Reveal - Brain glowing and rewiring vs static AI */
export const Scene5: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const brainGlow = 0.3 + 0.7 * Math.sin(t * 2);
  const lightbulbPop = pop(t, 4.5);

  return (
    <AbsoluteFill style={{ opacity: o }}>
      {/* Glowing, reorganizing brain */}
      <div style={{ position: "absolute", left: 0, top: 200, width: 1080, textAlign: "center" }}>
        <div style={{ position: "relative", display: "inline-block" }}>
          <Img
            src={staticFile("brain-vs-ai/human-brain.png")}
            style={{
              width: 500,
              height: 500,
              filter: boil,
              transform: `rotate(${Math.sin(t * 1.5) * 5}deg)`,
            }}
          />
          {/* Glow effect */}
          <div
            style={{
              position: "absolute",
              left: -20,
              top: -20,
              width: 540,
              height: 540,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${ELECTRIC_BLUE}40, transparent)`,
              opacity: brainGlow,
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Moving connection particles */}
        {[...Array(15)].map((_, i) => {
          const angle = (t * 2 + i * 0.4) % (Math.PI * 2);
          const r = 220 + Math.sin(t + i) * 30;
          const x = 540 + Math.cos(angle) * r;
          const y = 450 + Math.sin(angle) * r;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: VIOLET,
                opacity: 0.8,
                boxShadow: `0 0 10px ${VIOLET}`,
              }}
            />
          );
        })}
      </div>

      {/* Lightbulb - 20W */}
      {lightbulbPop > 0.1 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 900,
            width: 1080,
            textAlign: "center",
            transform: `scale(${lightbulbPop})`,
          }}
        >
          <div
            style={{
              fontSize: 100,
              fontWeight: 800,
              color: "#ffd400",
              WebkitTextStroke: `8px ${INK}`,
              paintOrder: "stroke fill",
            }}
          >
            💡 20W
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Scene 6: Call to Action - Champion brain with glow */
export const Scene6: React.FC<{ dur: number }> = ({ dur }) => {
  const { t, o } = useScene(dur);
  const boil = useBoil();

  const championPop = pop(t, 0.5);
  const pulse = 0.8 + 0.2 * Math.sin(t * 2);

  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 0, top: 400, width: 1080, textAlign: "center" }}>
        <div style={{ position: "relative", display: "inline-block" }}>
          <Img
            src={staticFile("brain-vs-ai/human-brain.png")}
            style={{
              width: 500,
              height: 500,
              filter: boil,
              transform: `scale(${championPop})`,
            }}
          />
          {/* Champion glow */}
          <div
            style={{
              position: "absolute",
              left: -40,
              top: -40,
              width: 580,
              height: 580,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${ELECTRIC_BLUE}60, transparent)`,
              opacity: pulse,
              pointerEvents: "none",
            }}
          />
        </div>

        {/* Champion label */}
        <div
          style={{
            marginTop: 60,
            fontSize: 80,
            fontWeight: 800,
            color: WHITE,
            WebkitTextStroke: `8px ${INK}`,
            paintOrder: "stroke fill",
            transform: `scale(${pop(t, 1.5)})`,
          }}
        >
          🏆 CHAMPION
        </div>
      </div>
    </AbsoluteFill>
  );
};
