/** caminhão do kit: entra pela estrada, contorna o silo e vai embora */
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { SceneState } from "./shared";

const RADIUS = 4.6;
const WHEEL = 0.27;
const SCALE = 1.15;

/** ponto do círculo em volta do silo; 0° é a frente, virada para quem olha */
const around = (deg: number) => new THREE.Vector3(Math.sin((deg * Math.PI) / 180) * RADIUS, 0, Math.cos((deg * Math.PI) / 180) * RADIUS);

const PATH = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(13.5, 0, 2.6),
    new THREE.Vector3(9.5, 0, 2.6),
    new THREE.Vector3(6.4, 0, 3),
    ...[40, 0, -40, -80, -120, -160, -200, -240, -275].map(around),
    new THREE.Vector3(5.6, 0, 1.8),
    new THREE.Vector3(7.5, 0, 2.6),
    new THREE.Vector3(11, 0, 2.6),
    new THREE.Vector3(15, 0, 2.6),
  ],
  false,
  "centripetal",
);
const LENGTH = PATH.getLength();

/** a marca pintada na lateral do baú */
const paint = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = "#0b6040";
  ctx.fillRect(0, 430, 1024, 82);
  ctx.fillStyle = "#ffc457";
  ctx.fillRect(0, 414, 1024, 16);

  // selo com a folha
  ctx.fillStyle = "#0d7c4f";
  ctx.beginPath();
  ctx.roundRect(442, 56, 140, 140, 34);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(478, 160);
  ctx.bezierCurveTo(460, 112, 492, 82, 550, 86);
  ctx.bezierCurveTo(554, 148, 520, 176, 478, 160);
  ctx.moveTo(474, 166);
  ctx.quadraticCurveTo(496, 130, 524, 116);
  ctx.stroke();

  ctx.fillStyle = "#11291f";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 132px 'Space Grotesk', Inter, sans-serif";
  ctx.fillText("AgroMonitor", 512, 310, 940);
};

const useBrand = () => {
  const [texture] = useState(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    paint(canvas.getContext("2d")!);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  // repinta quando a fonte da página terminar de carregar
  useEffect(() => {
    document.fonts?.ready.then(() => {
      paint((texture.image as HTMLCanvasElement).getContext("2d")!);
      texture.needsUpdate = true;
    });
    return () => texture.dispose();
  }, [texture]);
  return texture;
};

const Truck = ({ state }: { state: MutableRefObject<SceneState> }) => {
  const truck = useRef<THREE.Group>(null);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const shown = useRef(0);
  const brand = useBrand();
  // quem move é a rolagem: parou o mouse, o caminhão para
  useFrame((_, delta) => {
    const target = state.current.truck;
    const on = target > 0 && target < 1;
    truck.current!.visible = on;
    const end = Math.min(Math.max(target, 0), 1);
    shown.current = on ? THREE.MathUtils.damp(shown.current, end, 9, Math.min(delta, 0.1)) : end;
    if (!on) return;
    const u = shown.current;
    PATH.getPointAt(u, truck.current!.position);
    const dir = PATH.getTangentAt(u);
    truck.current!.rotation.y = Math.atan2(dir.z, -dir.x);
    wheels.current.forEach((w) => w && (w.rotation.z = (u * LENGTH) / (WHEEL * SCALE)));
  });

  return (
    <group ref={truck} scale={SCALE} visible={false}>
      {/* chassi */}
      <mesh position={[0.05, 0.42, 0]}>
        <boxGeometry args={[2.45, 0.14, 0.78]} />
        <meshStandardMaterial color="#3d4a4e" metalness={0.6} roughness={0.45} />
      </mesh>
      {/* baú com a marca nos dois lados */}
      <RoundedBox args={[1.72, 0.96, 1.04]} radius={0.05} smoothness={4} position={[0.45, 0.99, 0]}>
        <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0.1} />
      </RoundedBox>
      {[1, -1].map((side) => (
        <mesh key={side} position={[0.45, 0.99, side * 0.526]} rotation-y={side > 0 ? 0 : Math.PI}>
          <planeGeometry args={[1.6, 0.8]} />
          <meshBasicMaterial map={brand} toneMapped={false} />
        </mesh>
      ))}
      {/* cabine */}
      <RoundedBox args={[0.72, 0.86, 1.02]} radius={0.12} smoothness={4} position={[-0.84, 0.9, 0]}>
        <meshStandardMaterial color="#0d7c4f" roughness={0.35} metalness={0.3} />
      </RoundedBox>
      <mesh position={[-1.21, 1.07, 0]}>
        <boxGeometry args={[0.02, 0.32, 0.8]} />
        <meshStandardMaterial color="#22414d" metalness={0.9} roughness={0.1} />
      </mesh>
      {[-0.515, 0.515].map((z) => (
        <mesh key={z} position={[-0.9, 1.08, z]}>
          <boxGeometry args={[0.44, 0.3, 0.02]} />
          <meshStandardMaterial color="#22414d" metalness={0.9} roughness={0.1} />
        </mesh>
      ))}
      {[-0.33, 0.33].map((z) => (
        <mesh key={z} position={[-1.215, 0.68, z]}>
          <boxGeometry args={[0.02, 0.09, 0.16]} />
          <meshBasicMaterial color="#ffe6a8" toneMapped={false} />
        </mesh>
      ))}
      {([[-0.82, 0.52], [-0.82, -0.52], [0.9, 0.52], [0.9, -0.52]] as const).map(([x, z], i) => (
        <group key={i} position={[x, WHEEL, z]} ref={(w) => (wheels.current[i] = w)}>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[WHEEL, WHEEL, 0.18, 24]} />
            <meshStandardMaterial color="#1b2220" roughness={0.9} />
          </mesh>
          <mesh rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.12, 0.12, 0.2, 6]} />
            <meshStandardMaterial color="#c3ced1" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default Truck;
