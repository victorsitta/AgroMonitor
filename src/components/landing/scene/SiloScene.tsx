import { useEffect, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import Details from "./Details";
import Equipment from "./Equipment";
import Landscape, { HORIZON } from "./Landscape";
import { Reflections } from "./Models";
import Silo from "./Silo";
import { smooth, type PartId, type SceneState } from "./shared";

/** posição e alvo da câmera em cada passo da história */
const SHOTS: { pos: [number, number, number]; look: [number, number, number] }[] = [
  // abertura: o silo inteiro, de frente
  { pos: [0, 5.0, 15.4], look: [0, 3.1, 0] },
  // o problema: perto e baixo, olhando o grão pelo corte
  { pos: [2.4, 2.7, 8.6], look: [0.4, 2.0, 0.3] },
  // o kit: longe e alto, para as peças desmontadas caberem
  { pos: [-1.6, 6.6, 19], look: [0, 3.9, 0] },
  // a instalação: pela direita, com a central e o técnico à vista
  { pos: [3.6, 5.0, 14.6], look: [0.7, 2.5, 0] },
  // o aviso: mais perto da central, do servidor e do celular
  { pos: [4.6, 4.3, 12.2], look: [1.8, 2.9, 0.5] },
];

interface Props { state: MutableRefObject<SceneState>; calm: boolean; onPick: (part: PartId) => void }

const Rig = ({ state, calm, onPick }: Props) => {
  const world = useRef<THREE.Group>(null);
  const look = useRef(new THREE.Vector3(...SHOTS[0].look));
  const step = useRef(0);
  const mouse = useRef({ x: 0, y: 0 });
  const started = useRef<number | null>(null);
  const { camera, size, frameloop } = useThree();

  useEffect(() => {
    if (calm) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [calm]);

  useFrame(({ clock }, dt) => {
    const p = state.current.progress;
    const i = Math.min(Math.floor(p), SHOTS.length - 2);
    const f = smooth(0, 1, p - i);
    const a = SHOTS[i];
    const b = SHOTS[i + 1];
    const aspect = size.width / size.height;
    // a chegada da câmera só começa a contar quando o 3D aparece na tela
    if (frameloop === "always") started.current ??= clock.elapsedTime;
    const intro = calm ? 1 : started.current === null ? 0 : smooth(0, 2.6, clock.elapsedTime - started.current);
    const far = (aspect < 1 ? Math.min(2.05, 0.95 / aspect) : aspect < 1.35 ? 1.18 : 1) * (1 + (1 - intro) * 0.55);

    const target = new THREE.Vector3(...a.look).lerp(new THREE.Vector3(...b.look), f);
    const pos = new THREE.Vector3(...a.pos).lerp(new THREE.Vector3(...b.pos), f).sub(target).multiplyScalar(far).add(target);
    pos.x += mouse.current.x * 1.1 + (1 - intro) * 5;
    pos.y += -mouse.current.y * 0.6;
    // a câmera nunca para de vez: um passeio lento, como numa filmagem
    if (!calm) {
      pos.x += Math.sin(clock.elapsedTime * 0.21) * 0.4;
      pos.y += Math.sin(clock.elapsedTime * 0.16 + 1) * 0.18;
    }
    const k = 1 - Math.exp(-dt * 4);
    camera.position.lerp(pos, k);
    look.current.lerp(target, k);
    camera.lookAt(look.current);

    // ao mudar de passo, o corte volta a ficar de frente
    const now = Math.round(p);
    if (now !== step.current) {
      step.current = now;
      state.current.drag = 0;
    }
    const sway = calm ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.09;
    world.current!.rotation.y = THREE.MathUtils.damp(world.current!.rotation.y, state.current.drag + sway, 5, dt);
  });

  return (
    <group ref={world}>
      <Silo state={state} />
      <Details state={state} />
      <Equipment state={state} onPick={onPick} />
    </group>
  );
};

/** liga sombra nas peças sólidas; instâncias só recebem, para não pesar */
const Shadows = () => {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.noShadow) return;
      mesh.receiveShadow = true;
      mesh.castShadow = !(mesh as THREE.InstancedMesh).isInstancedMesh;
    });
  }, [scene]);
  return null;
};

const SiloScene = ({ state, active, calm, onPick }: Props & { active: boolean }) => (
  <Canvas
    shadows="soft"
    dpr={[1, 1.75]}
    frameloop={active ? "always" : "demand"}
    camera={{ fov: 35, position: SHOTS[0].pos, near: 0.5, far: 220 }}
    gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
  >
    <fog attach="fog" args={[HORIZON, 30, 92]} />

    <hemisphereLight args={["#e6c3cf", "#6d5134", 1]} />
    {/* sol baixo vindo da esquerda, o mesmo do céu e do vídeo */}
    <directionalLight
      position={[-10, 5.5, 7]}
      intensity={3.3}
      color="#ffae62"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
      shadow-camera-left={-11}
      shadow-camera-right={11}
      shadow-camera-top={11}
      shadow-camera-bottom={-11}
    />
    <directionalLight position={[8, 6, 3]} intensity={0.7} color="#aab4ee" />
    <Reflections />

    <Landscape />
    <Rig state={state} calm={calm} onPick={onPick} />
    <Shadows />
  </Canvas>
);

export default SiloScene;
