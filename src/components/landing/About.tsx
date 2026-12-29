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
];

const About = () => {
  const [open, setOpen] = useState(0);
  return (
    <Scene id="sobre" layout="bare" className="lp-dark">
      <div className="lp-about">
        <div className="lp-about-say">
          <Title tag="Quem somos" lead="Uma coisa só:" mark="o grão guardado." stack />
          <p className="lp-side-lead">Somos uma equipe pequena que cuida da temperatura do grão dos outros como se fosse o nosso. Do envio do equipamento ao suporte, você fala com a mesma gente.</p>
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
          <div className="lp-about-foot">
            <a className="lp-btn light" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(HELLO)}`} target="_blank" rel="noreferrer">
              <MessageCircle size={18} aria-hidden="true" /> {WHATSAPP_LABEL}
            </a>
            <p className="lp-side-note">AgroMonitor, CNPJ {CNPJ}{CNPJ_EXAMPLE && " (exemplo)"}</p>
          </div>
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
