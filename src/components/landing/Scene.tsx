import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  id: string;
  /** o que vai dentro do quadro grande: foto, vídeo ou 3D. Sem quadro, a tela é só informação */
  frame?: ReactNode;
  /** quadro à esquerda e texto à direita */
  flip?: boolean;
  /** `wide`: o texto manda e o quadro fica menor · `bare`: sem quadro, a informação ocupa a largura toda */
  layout?: "wide" | "bare";
  className?: string;
  children: ReactNode;
  /** vem depois do quadro e do texto, na largura toda (rodapé) */
  after?: ReactNode;
  /** etiqueta pequena no canto do quadro: um dado, uma promessa */
  tag?: ReactNode;
}

/** uma tela da página: o quadro de um lado e a informação do outro, nunca por cima */
const Scene = ({ id, frame, flip, layout, className = "", children, after, tag }: Props) => {
  const root = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.2 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  const kind = layout ? `lp-scene--${layout} ` : "";
  return (
    <section ref={root} id={id} className={`lp-scene ${kind}${flip ? "flip " : ""}${seen ? "in " : ""}${className}`}>
      <div className="lp-scene-in">
        <div className="lp-side">{children}</div>
        {frame && (
          <div className="lp-frame">
            {frame}
            {tag && <div className="lp-frame-tag">{tag}</div>}
          </div>
        )}
      </div>
      {after}
    </section>
  );
};

export default Scene;
