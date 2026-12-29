import { BellRing, Check, Package } from "lucide-react";
import Scene from "./Scene";
import Title from "./Title";

/** valores estimados: a conta está em plano/06 */
const KIT = 11900;
const MONTH = 109;
const real = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;

const LINES = [
  {
    tone: "kit",
    icon: Package,
    title: "Kit",
    when: "uma vez",
    price: KIT,
    unit: "por silo",
    items: ["Cabos de temperatura sob medida", "Central e sensor do ar", "Envio para a fazenda", "Guia de instalação passo a passo"],
    note: "Ficam por sua conta o técnico dos cabos e o ponto de energia.",
  },
  {
    tone: "month",
    icon: BellRing,
    title: "Acompanhamento",
    when: "por mês",
    price: MONTH,
    unit: "por silo, ao mês",
    items: ["Temperatura e histórico, dia e noite", "Aviso no WhatsApp quando passa do limite", "Suporte da equipe no WhatsApp", "Aviso quando um cabo para de responder"],
    note: "Dá R$ 3,60 por dia. Chip de celular, quando precisar, à parte.",
  },
];

/** Planos: o texto de um lado e, do outro, a tabela de partida como uma folha de preços */
const Prices = () => (
  <Scene id="contratar" layout="bare">
    <div className="lp-pricing">
      <div className="lp-pricing-say">
        <Title tag="Planos" lead="O kit uma vez," mark="o cuidado todo mês." stack />
        <p className="lp-side-lead">O preço final sai no orçamento, conforme o tamanho do silo, quantos são e a distância. A garantia vai por escrito. Estes são os valores de partida para um silo de até 500 toneladas.</p>
        <div className="lp-plans-cta">
          <a className="lp-btn" href="#contato">Pedir orçamento</a>
          <small>Resposta no mesmo dia útil, sem compromisso.</small>
        </div>
      </div>

      <div className="lp-sheet" aria-label="Tabela de partida">
        <header>
          <b>Tabela de partida</b>
          <small>Um silo de até 500 t, valores de referência</small>
        </header>
        {LINES.map(({ tone, icon: Icon, title, when, price, unit, items, note }) => (
          <article key={title} className={tone}>
            <i><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></i>
            <div className="lp-sheet-what">
              <h3>
                {title} <span>{when}</span>
              </h3>
              <ul>
                {items.map((item) => (
                  <li key={item}><Check size={13} strokeWidth={3} aria-hidden="true" />{item}</li>
                ))}
              </ul>
              <small>{note}</small>
            </div>
            <p className="lp-sheet-price">
              <small>a partir de</small>
              <strong>{real(price)}</strong>
              <span>{unit}</span>
            </p>
          </article>
        ))}
        <footer>
          <span>Kit e primeiro mês, um silo</span>
          <b>{real(KIT + MONTH)}</b>
          <small>Sem contar o técnico. Depois, só a mensalidade, sem fidelidade.</small>
        </footer>
      </div>
    </div>
  </Scene>
);

export default Prices;
