import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Float, OrbitControls } from "@react-three/drei";
import { MapPin, Target, Wrench, X } from "lucide-react";
import { CableModel, Co2, Gateway, Reflections, Weather } from "./scene/Models";
import type { PartId } from "./scene/shared";
import Ready from "./scene/Ready";
import SceneBoundary from "./SceneBoundary";
import { THUMBS } from "./still";

const PARTS = [
  {
    id: "cabo" as const,
    name: "Cabo de temperatura",
    model: <group scale={0.8}><CableModel /></group>,
    what: "Um cabo de aço que desce do teto até perto do fundo do silo, com sensores presos em alturas diferentes.",
    facts: [
      ["Para que serve", "Cada sensor mede o grão em volta dele. Assim dá para saber onde começou a esquentar, e não só que esquentou."],
      ["Onde fica", "Dentro do silo, mergulhado no grão. A quantidade de cabos depende do tamanho."],
      ["Quem instala", "Um técnico habilitado, contratado por você."],
    ],
  },
  {
    id: "central" as const,
    name: "Central",
    model: <group scale={2}><Gateway /></group>,
    what: "A caixa que junta as leituras dos cabos e dos outros sensores e envia para a internet.",
    facts: [
      ["Para que serve", "Levar os dados da fazenda até você, por Wi-Fi ou por chip de celular."],
      ["Onde fica", "Do lado de fora, perto dos silos, ligada na energia."],
      ["Quem instala", "Você fixa e liga. O técnico conecta os cabos do silo."],
    ],
  },
  {
    id: "ar" as const,
    name: "Sensor do ar de fora",
    model: <group scale={2.6} position-y={-0.5}><Weather /></group>,
    what: "Mede a temperatura e a umidade do ar. Os discos protegem o sensor do sol e da chuva e deixam o ar passar.",
    facts: [
      ["Para que serve", "Comparar o ar de fora com o grão ajuda a decidir se vale ventilar o silo."],
      ["Onde fica", "Do lado de fora, em um poste baixo."],
      ["Quem instala", "Você, com o nosso guia."],
    ],
  },
  {
    id: "co2" as const,
    name: "Sensor de CO₂",
    soon: true,
    model: <group scale={3}><Co2 /></group>,
    what: "Mede o gás que fungos e insetos soltam quando respiram.",
    facts: [
      ["Para que serve", "Uma subida de CO₂ ajuda a perceber o problema mais cedo. Ele complementa a temperatura, não substitui."],
      ["Onde fica", "Na saída de ar do silo."],
      ["Quem instala", "A definir, conforme o silo."],
    ],
  },
];

/** na mesma ordem das informações de cada peça */
const FACT_ICONS = [Target, MapPin, Wrench];

interface Props { part: PartId; onPart: (part: PartId) => void; onClose: () => void }

const PartViewer = ({ part, onPart, onClose }: Props) => {
  /** a peça cujo 3D já desenhou; até lá, fica a foto dela */
  const [ready, setReady] = useState<PartId | null>(null);
  const current = PARTS.find((p) => p.id === part)!;
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="lp-overlay" />
        <Dialog.Content
          className="lp lp-dialog"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <div className="lp-viewer">
            <img className={ready === part ? "lp-viewer-still off" : "lp-viewer-still"} src={THUMBS[part]} alt="" />
            <SceneBoundary key={part}>
            <Canvas key={part} className={ready === part ? "lp-viewer-live on" : "lp-viewer-live"} dpr={[1, 2]} camera={{ fov: 32, position: [2.4, 1.2, 5] }}>
              <hemisphereLight args={["#ffffff", "#b9c4b0", 1]} />
              <directionalLight position={[4, 6, 5]} intensity={2} />
              <Reflections />
              <Ready onReady={() => setReady(part)} />
              <Float speed={1.6} rotationIntensity={0.15} floatIntensity={0.35}>
                {current.model}
              </Float>
              <ContactShadows position={[0, -1.55, 0]} opacity={0.35} scale={7} blur={2.4} far={4} />
              <OrbitControls autoRotate autoRotateSpeed={1.6} enablePan={false} minDistance={3.4} maxDistance={7.5} />
            </Canvas>
            </SceneBoundary>
            <span className="lp-viewer-hint">Arraste para girar</span>
            <nav className="lp-viewer-tabs" aria-label="Ver outra peça">
              {PARTS.map((p) => (
                <button key={p.id} type="button" title={p.name} aria-label={p.name} aria-pressed={p.id === part} onClick={() => onPart(p.id)}>
                  <img src={THUMBS[p.id]} alt="" />
                </button>
              ))}
            </nav>
          </div>

          <div className="lp-viewer-text">
            <p className="lp-viewer-tag">
              Equipamento {current.soon && <em>Em breve</em>}
            </p>
            <Dialog.Title asChild><h2>{current.name}</h2></Dialog.Title>
            <Dialog.Description className="lp-viewer-what">{current.what}</Dialog.Description>
            <dl>
              {current.facts.map(([k, v], i) => {
                const Icon = FACT_ICONS[i];
                return (
                  <div key={k}>
                    <Icon size={17} strokeWidth={1.6} aria-hidden />
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                );
              })}
            </dl>
            <p className="lp-viewer-note">Desenho ilustrativo. O modelo final depende do fabricante do equipamento.</p>
          </div>

          <Dialog.Close className="lp-close" aria-label="Fechar"><X size={20} /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default PartViewer;
