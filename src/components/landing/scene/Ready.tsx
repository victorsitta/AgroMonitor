import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

/** avisa quando o 3D já desenhou alguns quadros de verdade, com luz e reflexos, e pode cobrir a foto */
const Ready = ({ onReady, frames = 4 }: { onReady: () => void; frames?: number }) => {
  const count = useRef(0);
  useFrame(({ invalidate }) => {
    if (count.current >= frames) return;
    count.current += 1;
    if (count.current === frames) onReady();
    // fora da tela o 3D só desenha quando pedem: pede os quadros que faltam
    else invalidate();
  });
  return null;
};

export default Ready;
