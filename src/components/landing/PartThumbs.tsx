import { useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CableModel, Co2, Gateway, Reflections, Weather } from "./scene/Models";
import type { PartId } from "./scene/shared";

export type Thumbs = Partial<Record<PartId, string>>;

const SHOTS: { id: PartId; model: JSX.Element }[] = [
  { id: "cabo", model: <group scale={1.15} rotation-y={0.4}><CableModel /></group> },
  { id: "central", model: <group scale={1.5} position-y={-0.33} rotation-y={-0.35}><Gateway /></group> },
  { id: "ar", model: <group scale={2.6} position-y={-0.7}><Weather /></group> },
  { id: "co2", model: <group scale={3} position-y={0.12} rotation-y={-0.4}><Co2 /></group> },
];

/** fotografa a peça depois de alguns quadros, quando os reflexos já estão prontos */
const Snap = ({ onShot }: { onShot: (url: string) => void }) => {
  const gl = useThree((s) => s.gl);
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 6) onShot(gl.domElement.toDataURL("image/png"));
  });
  return null;
};

/** um único 3D fora da tela gera as miniaturas e depois é desligado */
const PartThumbs = ({ onDone }: { onDone: (thumbs: Thumbs) => void }) => {
  const [index, setIndex] = useState(0);
  const shots = useRef<Thumbs>({});
  const current = SHOTS[index];
  if (!current) return null;

  return (
    <div aria-hidden="true" style={{ position: "fixed", left: -9999, top: 0, width: 240, height: 240 }}>
      <Canvas dpr={2} gl={{ alpha: true, preserveDrawingBuffer: true }} camera={{ fov: 30, position: [1.5, 0.9, 4.1] }}>
        <hemisphereLight args={["#ffffff", "#b9c4b0", 1]} />
        <directionalLight position={[4, 6, 5]} intensity={2} />
        <Reflections />
        <group key={current.id}>{current.model}</group>
        <Snap
          key={`snap-${current.id}`}
          onShot={(url) => {
            shots.current[current.id] = url;
            if (index === SHOTS.length - 1) onDone({ ...shots.current });
            setIndex(index + 1);
          }}
        />
      </Canvas>
    </div>
  );
};

export default PartThumbs;
