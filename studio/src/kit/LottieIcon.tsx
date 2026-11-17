import React, { useEffect, useState } from "react";
import { Lottie, LottieAnimationData } from "@remotion/lottie";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/** A Lottie animation from public/lottie/<file>.json (free files from LottieFiles, or our own). */
export const LottieIcon: React.FC<{ file: string; size: number; x: number; y: number; loop?: boolean; playbackRate?: number }> = ({ file, size, x, y, loop = false, playbackRate = 1 }) => {
  const [handle] = useState(() => delayRender(`Loading Lottie ${file}`));
  const [data, setData] = useState<LottieAnimationData | null>(null);
  useEffect(() => {
    fetch(staticFile(`lottie/${file}.json`))
      .then((r) => r.json())
      .then((j) => { setData(j); continueRender(handle); })
      .catch((e) => cancelRender(e));
  }, [file, handle]);
  if (!data) return null;
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size }}>
      <Lottie animationData={data} loop={loop} playbackRate={playbackRate} style={{ width: size, height: size }} />
    </div>
  );
};
