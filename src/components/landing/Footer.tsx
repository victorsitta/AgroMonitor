import { Leaf, MessageCircle } from "lucide-react";
import { CNPJ, CNPJ_EXAMPLE, WHATSAPP, WHATSAPP_LABEL } from "./company";

const LINKS = [
  ["#inicio", "Início"],
  ["#por-dentro", "Como funciona"],
  ["#norma", "Norma"],
  ["#contratar", "Planos"],
  ["#contato", "Orçamento"],
  ["/login", "Entrar"],
];

const Footer = () => (
  <footer className="lp-footer">
    <div className="lp-footer-in">
      <div className="lp-footer-brand">
        <a href="#inicio" className="lp-logo">
          <span><Leaf size={17} /></span>
          AgroMonitor
        </a>
        <p>Temperatura do grão, dia e noite, com aviso no seu WhatsApp.</p>
      </div>
      <nav aria-label="Rodapé">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href}>{label}</a>
        ))}
      </nav>
      <a className="lp-footer-wa" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">
        <MessageCircle size={17} aria-hidden="true" />
        <span>
          <b>{WHATSAPP_LABEL}</b>
          <small>WhatsApp, em horário comercial</small>
        </span>
      </a>
    </div>
    <div className="lp-footer-line">
      <small>© {new Date().getFullYear()} AgroMonitor, CNPJ {CNPJ}{CNPJ_EXAMPLE && " (exemplo)"}</small>
      <small>Apoia a sua decisão. Não substitui a inspeção nem o responsável técnico.</small>
    </div>
  </footer>
);

export default Footer;
