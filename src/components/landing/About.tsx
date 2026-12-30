import { useRef, useState } from "react";
import { ChevronDown, HardHat, MessageCircle, Package } from "lucide-react";
import { WHATSAPP, WHATSAPP_LABEL } from "./company";
import DeckDots from "./DeckDots";
import Scene from "./Scene";
import Title from "./Title";

const HELLO = "Olá! Vi o site do AgroMonitor e quero conversar.";

/** o que a pessoa leva, dito sem rodeio: [ícone, título, texto, texto curto do celular] */
const FACTS = [
  [Package, "A gente manda o kit", "Cabos na medida do seu silo, central e sensor do ar. Chega montado e testado.", "Cabos na medida do seu silo. Chega montado e testado."],
  [HardHat, "Você instala, a gente orienta", "A central e o sensor do ar seguem o nosso guia. Os cabos dentro do silo, um técnico habilitado da sua confiança coloca.", "Você põe a parte de fora com o nosso guia. Os cabos ficam com um técnico habilitado."],
  [MessageCircle, "A gente acompanha e avisa", "O sistema lê o silo dia e noite. Passou do limite, o aviso chega no seu WhatsApp. Para dúvidas, a equipe responde em horário comercial.", "O silo é lido dia e noite. Passou do limite, chega no seu WhatsApp."],
] as const;

/** [pergunta curta, resposta] */
const FAQ = [
  ["Quem instala?", "Você: a central e o sensor do ar seguem o nosso guia, e a gente acompanha pelo WhatsApp. Os cabos dentro do silo ficam com um técnico habilitado da sua confiança. Nós enviamos o kit e cuidamos do monitoramento."],
  ["Internet fraca?", "A central pode usar Wi-Fi ou chip de celular. Conferimos o sinal no local antes de fechar o orçamento."],
  ["E se parar de funcionar?", "A central avisa quando um cabo para de responder. Acompanhamos e resolvemos com você."],
  ["Quanto tempo leva?", "Do orçamento aprovado ao kit na fazenda, poucas semanas; o prazo exato vai escrito no orçamento. Montar e ligar costuma levar um dia."],
  ["Serve no meu silo?", "Silo metálico, de concreto ou graneleiro, fundo plano ou cônico: o cabo é feito na medida do seu. Mandamos a lista de medidas antes."],
  ["E o cabo na colheita?", "Fica preso no teto e dentro da massa; você carrega e descarrega normalmente. Se um cabo romper, a central avisa. A garantia vai por escrito no orçamento."],
  ["Dá para começar com um silo?", "Dá. Comece pelo que mais preocupa e aumente depois. O orçamento sai pelo número de silos que você quiser."],
  ["Tem fidelidade?", "Não. O acompanhamento é mês a mês: para quando você quiser, e o kit continua seu."],
];

const About = () => {
  const [open, setOpen] = useState(0);
  const deck = useRef<HTMLOListElement>(null);
  return (
    <Scene id="sobre" layout="bare" className="lp-dark">
      <div className="lp-about">
        <div className="lp-about-say">
          <Title tag="Quem somos" lead="Uma equipe pequena," mark="só de grão guardado." stack />
          <p className="lp-side-lead lp-only-phone">Você sabe o que acontece dentro do silo sem subir nele.</p>
          <p className="lp-side-lead lp-not-phone">Fazemos uma coisa só: deixar o produtor saber o que acontece dentro do silo sem subir nele. Em três partes, é assim que funciona com a gente:</p>
          <ol className="lp-about-facts" ref={deck}>
            {FACTS.map(([Icon, title, text, short], i) => (
              <li key={title}>
                <i><Icon size={18} strokeWidth={1.8} aria-hidden="true" /><em>{i + 1}</em></i>
                <div>
                  <b>{title}</b>
                  <p className="lp-not-phone">{text}</p>
                  <p className="lp-only-phone">{short}</p>
                </div>
              </li>
            ))}
          </ol>
          <DeckDots deck={deck} labels={FACTS.map(([, title]) => title)} />
          <p className="lp-about-now">
            <b>Estamos montando a primeira turma.</b> <span className="lp-not-phone">São poucas fazendas, com acompanhamento de perto. Quer ser uma delas?</span>
            <span className="lp-only-phone">Poucas fazendas, com a gente por perto.</span>
          </p>
        </div>

        <div className="lp-about-ask">
          <div className="lp-faq-list">
            <p className="lp-faq-title">O que perguntam antes de fechar</p>
            {FAQ.map(([question, answer], i) => (
              <div key={question} className={open === i ? "open" : undefined}>
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(i)}>
                  {question}
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
                <p>{answer}</p>
              </div>
            ))}
          </div>
          <a className="lp-about-wa" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(HELLO)}`} target="_blank" rel="noreferrer">
            <i><MessageCircle size={20} aria-hidden="true" /></i>
            <span>
              <b>{WHATSAPP_LABEL}</b>
              <small>Outra dúvida? Chame no WhatsApp<span className="lp-not-phone">, em horário comercial</span></small>
            </span>
            <ChevronDown size={18} className="lp-about-wa-go" aria-hidden="true" />
          </a>
        </div>
      </div>
    </Scene>
  );
};

export default About;
