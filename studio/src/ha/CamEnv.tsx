import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number] }> = ({ p, l }) => {
  const { camera } = useThree(); camera.position.set(...p); camera.lookAt(...l); camera.updateProjectionMatrix(); return null;
};

export const Env: React.FC<{ intensity?: number }> = ({ intensity = 0.9 }) => {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; (scene as any).environmentIntensity = intensity; }, [gl, scene, intensity]);
  return null;
};
