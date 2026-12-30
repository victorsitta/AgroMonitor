interface Props {
  /** temperatura em cada nível, de cima para baixo */
  levels: number[];
  name?: string;
  limit?: number;
}

const STEP = 26;

/** um cabo de sensores: a linha desce pelo grão e cada ponto mostra a leitura daquele nível */
const Cable = ({ levels, name, limit = 28 }: Props) => {
  const h = 12 + levels.length * STEP;
  const hot = levels.findIndex((t) => t > limit);
  return (
    <figure className="lp-cable">
      <svg viewBox={`0 0 72 ${h}`} width="72" height={h} role="img" aria-label={`${name ?? "Cabo"}: ${levels.map((t) => `${t.toFixed(1).replace(".", ",")} graus`).join(", ")}`}>
        <line x1="14" x2="14" y1="4" y2={h - 4} />
        {levels.map((t, i) => {
          const y = 14 + i * STEP;
          const isHot = t > limit;
          return (
            <g key={i} className={isHot ? "hot" : undefined}>
              {isHot && <circle cx="14" cy={y} r="10" className="halo" />}
              <circle cx="14" cy={y} r={isHot ? 5 : 3.5} />
              <text x="28" y={y + 4}>{t.toFixed(1).replace(".", ",")}°</text>
            </g>
          );
        })}
      </svg>
      {name && <figcaption>{name}{hot >= 0 && <small>nível {hot + 1} passou dos {limit}°</small>}</figcaption>}
    </figure>
  );
};

export default Cable;
