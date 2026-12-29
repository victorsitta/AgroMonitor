import { useState } from "react";
import { ChevronDown, HardHat, MessageCircle, Package } from "lucide-react";
import { CNPJ, CNPJ_EXAMPLE, WHATSAPP, WHATSAPP_LABEL } from "./company";
import Scene from "./Scene";
import Title from "./Title";

const HELLO = "Olá! Vi o site do AgroMonitor e quero conversar.";

/** o que a pessoa leva, dito sem rodeio */
const FACTS = [
  [Package, "O kit é nosso", "Cabos, central e sensor do ar saem daqui montados e testados. Nada para comprar por fora."],
  [HardHat, "A instalação é sua", "Com o nosso guia e suporte. Nos cabos dentro do silo, um técnico habilitado."],
  [MessageCircle, "Quem atende é gente", "No WhatsApp, do outro lado tem alguém que conhece a sua instalação."],
] as const;

/** [pergunta curta, resposta] */
const FAQ = [
  ["Quem instala?", "Você: a central e o sensor do ar seguem o nosso guia, e a gente acompanha pelo WhatsApp. Os cabos dentro do silo ficam com um técnico habilitado da sua confiança. Nós enviamos o kit e cuidamos do monitoramento."],
  ["Internet fraca?", "A central pode usar Wi-Fi ou chip de celular. Conferimos o sinal no local antes de fechar o orçamento."],
  ["Evita estragar?", "Ele avisa que algo mudou. Quem age é você, com o seu responsável técnico."],
  ["E se parar de funcionar?", "A central avisa quando um cabo para de responder. Acompanhamos e resolvemos com você."],
  ["Quanto tempo leva?", "Do orçamento aprovado ao kit na fazenda, poucas semanas; o prazo exato vai escrito no orçamento. Montar e ligar costuma levar um dia."],
  ["Serve no meu silo?", "Silo metálico, de concreto ou graneleiro, fundo plano ou cônico: o cabo é feito na medida do seu. Mandamos a lista de medidas antes."],
  ["E o cabo na colheita?", "Fica preso no teto e dentro da massa; você carrega e descarrega normalmente. Se um cabo romper, a central avisa e a troca sai com cobertura."],
  ["Dá para começar com um silo?", "Dá. Muita gente começa pelo silo que mais preocupa e cresce depois; a central aceita mais cabos."],
  ["Tem fidelidade?", "Não. O acompanhamento é mês a mês: para quando você quiser, e o kit continua seu."],
];

const About = () => {
  const [open, setOpen] = useState(0);
  return (
    <Scene id="sobre" layout="bare" className="lp-dark">
      <div className="lp-about">
        <div className="lp-about-say">
          <Title tag="Quem somos" lead="Uma equipe pequena" mark="que cuida do seu grão." stack />
          <p className="lp-side-lead">Cuidamos da temperatura do grão dos outros como se fosse o nosso. Do envio do equipamento ao suporte, você fala com a mesma gente.</p>
          <ul className="lp-about-facts">
            {FACTS.map(([Icon, title, text]) => (
              <li key={title}>
                <i><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></i>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="lp-about-now">
            <b>Primeiras instalações em 2026.</b> Poucas vagas na primeira turma, com acompanhamento de perto. Quer ser uma delas?
          </p>
          <a className="lp-about-wa" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(HELLO)}`} target="_blank" rel="noreferrer">
            <i><MessageCircle size={20} aria-hidden="true" /></i>
            <span>
              <b>{WHATSAPP_LABEL}</b>
              <small>Chame no WhatsApp, em horário comercial</small>
            </span>
            <ChevronDown size={18} className="lp-about-wa-go" aria-hidden="true" />
          </a>
          <p className="lp-side-note lp-about-cnpj">AgroMonitor, CNPJ {CNPJ}{CNPJ_EXAMPLE && " (exemplo)"}</p>
        </div>

        <div className="lp-faq-list">
          <p className="lp-faq-title">O que mais perguntam</p>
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
      </div>
    </Scene>
  );
};

export default About;
