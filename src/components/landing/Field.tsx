import { ArrowUpRight } from "lucide-react";
import { photo, PHOTOS } from "@/components/auth/photos";
import Scene from "./Scene";
import SiloPoints from "./SiloPoints";
import Title from "./Title";

/** fonte: IN MAPA 29/2011 (certificação de armazéns). É referência técnica: a certificação é voluntária (plano/01 e plano/15), não dizer que obriga o produtor */
const SOURCE = "https://www.gov.br/agricultura/pt-br/assuntos/politica-agricola/infraestrutura-e-logistica/documentos-infraestrutura/29.pdf";

/** um silo em corte, com os cabos e os pontos de medição espalhados por igual */
const SiloMarks = () => (
  <svg className="lp-silo-marks" viewBox="0 0 120 120" role="img" aria-label="Silo em corte com três cabos e doze pontos de medição">
    <path d="M18 34 L60 10 L102 34" />
    <rect x="18" y="34" width="84" height="76" rx="4" />
    <path className="grain" d="M22 48 Q60 36 98 48 L98 106 L22 106 Z" />
    {[38, 60, 82].map((x) => (
      <g key={x}>
        <line x1={x} x2={x} y1="30" y2="104" />
        {[56, 70, 84, 98].map((y) => <circle key={y} cx={x} cy={y} r="3" />)}
      </g>
    ))}
  </svg>
);

const Field = () => (
  <Scene id="norma" flip layout="wide" frame={<img src={photo(PHOTOS.silos, 1400)} srcSet={[480, 800, 1400].map((w) => `${photo(PHOTOS.silos, w)} ${w}w`).join(", ")} sizes="(max-width: 899px) 100vw, 46vw" decoding="async" alt="Silos metálicos com a luz do fim da tarde" loading="lazy" />} tag="Referência do Ministério da Agricultura">
    <Title tag="A medida certa" lead="Quantos pontos" mark="o seu silo precisa?" stack />
    <SiloPoints />
    <p className="lp-side-lead lp-only-phone">A conta segue a Instrução Normativa 29/2011, do Ministério da Agricultura. É uma referência: não obriga quem guarda só o próprio grão.</p>
    <p className="lp-side-lead lp-not-phone">Usamos como base a Instrução Normativa 29/2011, que o Ministério da Agricultura criou para certificar armazéns. Ela não obriga quem guarda só o próprio grão, mas é uma boa medida.</p>

    <div className="lp-big lp-not-phone">
      <strong>1</strong>
      <span>
        ponto de medição
        <br />
        <b>a cada 150 m³</b> de grão, espalhados por igual
      </span>
      <SiloMarks />
    </div>

    <dl className="lp-facts lp-not-phone">
      <div>
        <dt>Na prática</dt>
        <dd>Um silo de 500 t de soja tem perto de 650 m³. São pelo menos 5 pontos.</dd>
      </div>
      <div>
        <dt>Com o AgroMonitor</dt>
        <dd>As leituras ficam guardadas no histórico. Sem planilha e sem subir no silo.</dd>
      </div>
    </dl>

    <a className="lp-link" href={SOURCE} target="_blank" rel="noreferrer">
      Ler a instrução normativa <ArrowUpRight size={15} aria-hidden="true" />
    </a>
    <p className="lp-side-note">O AgroMonitor apoia a sua decisão. Não substitui a inspeção nem o responsável técnico.</p>
  </Scene>
);

export default Field;
