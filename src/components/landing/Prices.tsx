import { BellRing, Check, Package } from "lucide-react";
import Scene from "./Scene";
import Title from "./Title";

/** valores estimados: a conta está em plano/06 */
const PLANS = [
  {
    tone: "kit",
    icon: Package,
    when: "Uma vez",
    title: "Kit",
    price: "R$ 11.900",
    unit: "por silo",
    note: "Preço fechado no orçamento, pelo tamanho do silo e a distância.",
    items: ["Cabos de temperatura sob medida", "Central e sensor do ar", "Envio para a fazenda", "Guia de instalação passo a passo"],
    out: "Instalação, obra civil e ponto de energia ficam por sua conta.",
  },
  {
    tone: "month",
    icon: BellRing,
    when: "Por mês",
    title: "Acompanhamento",
    price: "R$ 109",
    unit: "por silo, ao mês",
    note: "Dá R$ 3,60 por dia. Um foco que passa um mês sem ninguém ver custa bem mais.",
    items: ["Temperatura e histórico, dia e noite", "Aviso no WhatsApp quando passa do limite", "Suporte com gente de verdade", "Central e cabos com cobertura"],
    out: "Chip de celular, quando precisar, à parte.",
  },
] as const;

const Prices = () => (
  <Scene id="contratar" layout="bare">
    <div className="lp-pricing">
      <div className="lp-pricing-say">
        <Title tag="Planos" lead="O kit uma vez," mark="o cuidado todo mês." stack />
        <p className="lp-side-lead">O preço final sai no orçamento, conforme o tamanho do silo e a distância. Estes são os valores de partida para um silo pequeno.</p>
      </div>

      <div className="lp-plans" aria-label="Os dois planos, juntos">
        <span className="lp-plans-plus" aria-hidden="true">+</span>
        {PLANS.map(({ tone, icon: Icon, when, title, price, unit, note, items, out }) => (
          <article key={tone} className={tone}>
            <header>
              <i><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></i>
              <h3>{title}</h3>
              <span>{when}</span>
            </header>
            <p>
              <small>a partir de</small>
              <strong>{price}</strong>
              <span>{unit}</span>
            </p>
            {note && <p className="lp-plan-note">{note}</p>}
            <ul>
              {items.map((text) => (
                <li key={text}><i><Check size={12} strokeWidth={3} aria-hidden="true" /></i> {text}</li>
              ))}
            </ul>
            <footer>{out}</footer>
          </article>
        ))}
      </div>

      <div className="lp-plans-cta">
        <a className="lp-btn" href="#contato">Pedir orçamento</a>
        <small>Resposta no mesmo dia útil, sem compromisso.</small>
      </div>
    </div>
  </Scene>
);

export default Prices;
