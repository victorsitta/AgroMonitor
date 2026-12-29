import { ArrowUpRight } from "lucide-react";
import { photo, PHOTOS } from "@/components/auth/photos";
import Scene from "./Scene";
import Title from "./Title";

/** fonte: plano/01, IN MAPA 29/2011 (sistema de certificação de armazéns) */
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
  <Scene id="norma" flip layout="wide" frame={<img src={photo(PHOTOS.silos, 1400)} alt="Silos metálicos com a luz do fim da tarde" loading="lazy" />} tag="IN 29/2011 · MAPA">
    <Title tag="Armazenagem" lead="Medir a temperatura" mark="não é opção. É norma." stack />
    <p className="lp-side-lead">Quem guarda grão a granel na fazenda, no coletor ou no intermediário já tem que ter termometria. A Instrução Normativa 29/2011 do MAPA diz quanto e com que frequência.</p>

    <div className="lp-big">
      <strong>1</strong>
      <span>
        ponto de medição
        <br />
        <b>a cada 150 m³</b> de grão, espalhados por igual
      </span>
      <SiloMarks />
    </div>

    <dl className="lp-facts">
      <div>
        <dt>Registro</dt>
        <dd>Leituras guardadas, no mínimo uma vez por semana.</dd>
      </div>
      <div>
        <dt>Com o AgroMonitor</dt>
        <dd>A leitura é contínua e o histórico já é o registro. Sem planilha e sem subir no silo.</dd>
      </div>
    </dl>

    <a className="lp-link" href={SOURCE} target="_blank" rel="noreferrer">
      Ler a instrução normativa <ArrowUpRight size={15} aria-hidden="true" />
    </a>
    <p className="lp-side-note">O AgroMonitor apoia a sua decisão. Não substitui a inspeção nem o responsável técnico.</p>
  </Scene>
);

export default Field;
