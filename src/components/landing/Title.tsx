import { useEffect, useRef, useState } from "react";

interface Props {
  tag: string;
  lead: string;
  /** a parte em verde, com o traço embaixo */
  mark: string;
  /** a parte em verde vai para a linha de baixo */
  stack?: boolean;
}

/** título de seção, no mesmo estilo da abertura */
const Title = ({ tag, lead, mark, stack }: Props) => {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.5 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className={`lp-title${stack ? " stack" : ""}${seen ? " in" : ""}`}>
      <p className="lp-eyebrow">{tag}</p>
      <h2>
        {lead} <em>{mark}</em>
      </h2>
    </div>
  );
};

export default Title;
