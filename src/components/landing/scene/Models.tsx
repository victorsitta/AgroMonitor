/** Modelos das peças do kit. A história e o visualizador usam os mesmos. */
import { useMemo } from "react";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

type V = [number, number, number];

/** reflexos gerados aqui mesmo, sem baixar imagem de fora: o mesmo fim de tarde do céu, com o sol baixo à esquerda */
export const Reflections = () => (
  <Environment resolution={256} frames={1}>
    <color attach="background" args={["#5a4a63"]} />
    {/* o sol */}
    <Lightformer form="circle" intensity={9} color="#ffb067" position={[-9, 1.6, -4]} scale={2.2} target={[0, 1.5, 0]} />
    {/* o clarão em volta dele e a faixa quente do horizonte */}
    <Lightformer form="rect" intensity={2.0} color="#f5b58a" position={[-8, 2.2, -3]} scale={[9, 4, 1]} target={[0, 1.5, 0]} />
    <Lightformer form="ring" intensity={1.3} color="#f0a27a" position={[0, 0.9, 0]} scale={[14, 14, 1]} rotation-x={Math.PI / 2} />
    {/* céu lilás por cima e azul frio do lado oposto ao sol */}
    <Lightformer form="rect" intensity={1.4} color="#b58fb0" position={[0, 10, 0]} scale={[16, 16, 1]} rotation-x={Math.PI / 2} />
    <Lightformer form="rect" intensity={0.9} color="#9ea8e0" position={[8, 3, 2]} scale={[4, 8, 1]} target={[0, 2, 0]} />
    {/* chão quente refletindo de baixo */}
    <Lightformer form="rect" intensity={0.5} color="#8a6a40" position={[0, -3, 0]} scale={[20, 20, 1]} rotation-x={-Math.PI / 2} />
  </Environment>
);

export const Led = ({ position, color = "#35f0a0" }: { position: V; color?: string }) => (
  <mesh position={position}>
    <sphereGeometry args={[0.03, 12, 10]} />
    <meshBasicMaterial color={color} toneMapped={false} />
  </mesh>
);

/** prensa-cabo com um pedaço de fio saindo por baixo */
const Gland = ({ position }: { position: V }) => (
  <group position={position}>
    <mesh>
      <cylinderGeometry args={[0.038, 0.038, 0.06, 6]} />
      <meshStandardMaterial color="#7d8a8f" metalness={0.9} roughness={0.42} />
    </mesh>
    <mesh position-y={-0.11}>
      <cylinderGeometry args={[0.016, 0.016, 0.18, 8]} />
      <meshStandardMaterial color="#1c2623" roughness={0.6} />
    </mesh>
  </group>
);

export const Gateway = () => (
  <group>
    {/* suporte atrás */}
    <mesh position={[0, 0, -0.17]}>
      <boxGeometry args={[0.44, 0.86, 0.04]} />
      <meshStandardMaterial color="#8b9a9f" metalness={0.8} roughness={0.35} />
    </mesh>
    <RoundedBox args={[0.6, 0.72, 0.26]} radius={0.06} smoothness={4}>
      <meshStandardMaterial color="#eef1ef" roughness={0.55} metalness={0.02} />
    </RoundedBox>
    <RoundedBox args={[0.52, 0.63, 0.02]} radius={0.008} position={[0, 0, 0.132]}>
      <meshStandardMaterial color="#e0e6e3" roughness={0.6} />
    </RoundedBox>
    {/* aba contra chuva */}
    <mesh position={[0, 0.39, 0.04]} rotation-x={0.18}>
      <boxGeometry args={[0.68, 0.035, 0.38]} />
      <meshStandardMaterial color="#0f6b45" roughness={0.5} metalness={0.05} />
    </mesh>
    <RoundedBox args={[0.38, 0.22, 0.02]} radius={0.008} position={[0, 0.11, 0.145]}>
      <meshStandardMaterial color="#06291c" emissive="#0f7a4f" emissiveIntensity={0.55} />
    </RoundedBox>
    {[-0.1, -0.02, 0.06, 0.12].map((x, i) => (
      <mesh key={x} position={[x, 0.07 + i * 0.012, 0.157]}>
        <boxGeometry args={[0.03, 0.05 + i * 0.025, 0.004]} />
        <meshBasicMaterial color="#8affc9" toneMapped={false} />
      </mesh>
    ))}
    <Led position={[-0.11, -0.14, 0.15]} />
    <Led position={[0, -0.14, 0.15]} />
    <Led position={[0.11, -0.14, 0.15]} color="#ffc247" />
    {([[-0.22, 0.27], [0.22, 0.27], [-0.22, -0.27], [0.22, -0.27]] as const).map(([x, y]) => (
      <mesh key={`${x}${y}`} position={[x, y, 0.146]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 12]} />
        <meshStandardMaterial color="#9aa8ac" metalness={0.9} roughness={0.25} />
      </mesh>
    ))}
    <Gland position={[-0.17, -0.39, 0]} />
    <Gland position={[0, -0.39, 0]} />
    <Gland position={[0.17, -0.39, 0]} />
    <mesh position={[0.22, 0.46, -0.03]}>
      <cylinderGeometry args={[0.035, 0.035, 0.08, 12]} />
      <meshStandardMaterial color="#59666a" metalness={0.8} />
    </mesh>
    <mesh position={[0.22, 0.72, -0.03]}>
      <cylinderGeometry args={[0.018, 0.028, 0.46, 12]} />
      <meshStandardMaterial color="#15201c" />
    </mesh>
  </group>
);

/** abrigo de discos: protege o sensor do sol e da chuva e deixa o ar passar */
export const Weather = () => (
  <group>
    <mesh position-y={0.47}>
      <sphereGeometry args={[0.19, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#0f6b45" roughness={0.5} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position-y={i * 0.078}>
        <cylinderGeometry args={[0.16, 0.235, 0.036, 36, 1, true]} />
        <meshStandardMaterial color="#eceeec" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => {
      const a = (i * Math.PI * 2) / 3;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.14, 0.21, Math.cos(a) * 0.14]}>
          <cylinderGeometry args={[0.011, 0.011, 0.55, 8]} />
          <meshStandardMaterial color="#8b9a9f" metalness={0.9} roughness={0.3} />
        </mesh>
      );
    })}
    <mesh position-y={0.19}>
      <cylinderGeometry args={[0.048, 0.048, 0.36, 16]} />
      <meshStandardMaterial color="#59666a" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position-y={-0.08}>
      <cylinderGeometry args={[0.07, 0.07, 0.09, 6]} />
      <meshStandardMaterial color="#7d8a8f" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);

export const Co2 = () => (
  <group>
    <RoundedBox args={[0.44, 0.34, 0.24]} radius={0.05} smoothness={4}>
      <meshStandardMaterial color="#33443f" roughness={0.55} metalness={0.08} />
    </RoundedBox>
    {[-0.08, -0.04, 0, 0.04, 0.08].map((y) => (
      <mesh key={y} position={[-0.06, y, 0.122]}>
        <boxGeometry args={[0.22, 0.018, 0.008]} />
        <meshStandardMaterial color="#0a1310" />
      </mesh>
    ))}
    <Led position={[0.14, 0.08, 0.125]} />
    <mesh position={[0.14, -0.04, 0.13]} rotation-x={Math.PI / 2}>
      <torusGeometry args={[0.035, 0.01, 8, 24]} />
      <meshStandardMaterial color="#c3ced1" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[-0.27, 0, 0]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[0.055, 0.07, 0.12, 16]} />
      <meshStandardMaterial color="#c3ced1" metalness={0.85} roughness={0.3} />
    </mesh>
    <Gland position={[0.08, -0.2, 0]} />
  </group>
);

/** trecho de um cabo de termometria, com as cápsulas dos sensores */
export const CableModel = () => {
  const strand = useMemo(() => {
    const points = Array.from({ length: 401 }, (_, i) => {
      const t = i / 400;
      return new THREE.Vector3(Math.cos(t * 90) * 0.022, -1.5 + t * 3, Math.sin(t * 90) * 0.022);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 800, 0.012, 6);
  }, []);

  return (
    <group>
      <mesh>
        <cylinderGeometry args={[0.028, 0.028, 3, 12]} />
        <meshStandardMaterial color="#8b9a9f" metalness={0.85} roughness={0.35} />
      </mesh>
      <mesh geometry={strand}>
        <meshStandardMaterial color="#e3eaec" metalness={0.8} roughness={0.25} />
      </mesh>
      {[-1.05, -0.35, 0.35, 1.05].map((y) => (
        <group key={y} position-y={y}>
          <mesh>
            <capsuleGeometry args={[0.095, 0.2, 8, 24]} />
            <meshStandardMaterial color="#33443f" roughness={0.5} metalness={0.08} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.101, 0.101, 0.07, 32]} />
            <meshStandardMaterial color="#1fbf7a" emissive="#1fbf7a" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position-y={1.62}>
        <torusGeometry args={[0.11, 0.028, 12, 32]} />
        <meshStandardMaterial color="#c3ced1" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position-y={-1.6}>
        <coneGeometry args={[0.11, 0.22, 24]} />
        <meshStandardMaterial color="#59666a" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
};
