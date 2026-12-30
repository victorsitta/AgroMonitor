import { useState, type CSSProperties } from "react";
import { minPoints, soyVolume, spreadPoints } from "./points";

const MIN = 100;
const MAX = 3000;
const br = (n: number) => n.toLocaleString("pt-BR");

/** só no celular: a pessoa arrasta o tamanho do silo e vê os pontos aparecerem no desenho */
const SiloPoints = () => {
  const [tons, setTons] = useState(500);
  const points = minPoints(tons);
  const cables = spreadPoints(points);

  return (
    <div className="lp-points lp-only-phone">
      <div className="lp-points-top">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M12 36 L60 8 L108 36" />
          <rect x="12" y="36" width="96" height="78" rx="4" />
          <path className="grain" d="M15 50 Q60 36 105 50 L105 111 L15 111 Z" />
          {cables.map((n, c) => {
            const x = 12 + (96 * (c + 0.5)) / cables.length;
            return (
              <g key={c}>
                <line x1={x} x2={x} y1="30" y2="107" />
                {Array.from({ length: n }, (_, i) => (
                  <circle key={i} cx={x} cy={50 + (58 * (i + 0.5)) / n} r="3.4" />
                ))}
              </g>
            );
          })}
        </svg>
        <p aria-live="polite">
          <small>pelo menos</small>
          <strong>{points}</strong>
          <span>{points === 1 ? "ponto" : "pontos"} de medição</span>
        </p>
      </div>
      <label>
        <span>Silo de <b>{br(tons)} t</b> de soja</span>
        <small>perto de {br(soyVolume(tons))} m³</small>
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={100}
          value={tons}
          aria-label="Tamanho do silo, em toneladas de soja"
          aria-valuetext={`${br(tons)} toneladas, pelo menos ${points} pontos`}
          style={{ "--p": `${((tons - MIN) / (MAX - MIN)) * 100}%` } as CSSProperties}
          onChange={(e) => setTons(Number(e.target.value))}
        />
      </label>
      <p className="lp-points-rule"><b>1 ponto a cada 150 m³</b> de grão, espalhados por igual</p>
    </div>
  );
};

export default SiloPoints;
