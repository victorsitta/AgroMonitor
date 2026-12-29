import { useRef, type MutableRefObject, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { smooth, type SceneState } from "./shared";

interface Props {
  state: MutableRefObject<SceneState>;
  position: [number, number, number];
  /** devolve a opacidade a partir da rolagem */
  show: (p: number) => number;
  tone?: string;
  onClick?: () => void;
  children: ReactNode;
}

/** etiqueta presa a um ponto da cena; com `onClick` vira botão */
const Label = ({ state, position, show, tone = "", onClick, children }: Props) => {
  const el = useRef<HTMLDivElement>(null);
  useFrame(() => {
    if (!el.current) return;
    const o = smooth(0.55, 1, show(state.current.progress));
    el.current.style.opacity = String(o);
    el.current.style.visibility = o < 0.05 ? "hidden" : "visible";
  });
  return (
    <Html position={position} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
      <div ref={el} style={{ opacity: 0, visibility: "hidden" }}>
        {onClick ? (
          <button type="button" className={`lp-tag click ${tone}`} style={{ pointerEvents: "auto" }} onClick={onClick}>
            {children}
            <b aria-hidden="true">+</b>
          </button>
        ) : (
          <span className={`lp-tag ${tone}`}>{children}</span>
        )}
      </div>
    </Html>
  );
};

export default Label;
