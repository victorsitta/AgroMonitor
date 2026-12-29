import { Leaf, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { CNPJ, CNPJ_EXAMPLE, WHATSAPP, WHATSAPP_LABEL } from "./company";

/** [título da coluna, [rótulo, destino]]: o destino com "/" é outra página; com "#", uma parte da inicial */
const COLUMNS: [string, [string, string][]][] = [
  ["Produto", [["Como funciona", "/#por-dentro"], ["Equipamento", "/#kit"], ["Pontos de medição", "/#norma"], ["Planos", "/#contratar"], ["Pedir orçamento", "/#contato"]]],
  ["Empresa", [["Quem somos", "/#sobre"], ["Dúvidas frequentes", "/#sobre"], ["Entrar na plataforma", "/login"], ["Criar conta", "/register"]]],
  ["Legal", [["Privacidade", "/legal#privacidade"], ["Termos de uso", "/legal#termos"], ["Segurança dos dados", "/legal#seguranca"]]],
];

const Footer = () => (
  <footer className="lp-footer">
    <div className="lp-footer-in">
      <div className="lp-footer-brand">
        <Link to="/#inicio" className="lp-logo">
          <span><Leaf size={17} /></span>
          AgroMonitor
        </Link>
        <p>Temperatura do grão, dia e noite, com aviso no seu WhatsApp.</p>
        <a className="lp-footer-wa" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">
          <MessageCircle size={17} aria-hidden="true" />
          <span>
            <b>{WHATSAPP_LABEL}</b>
            <small>WhatsApp, em horário comercial</small>
          </span>
        </a>
      </div>
      {COLUMNS.map(([title, links]) => (
        <nav key={title} aria-label={title}>
          <p>{title}</p>
          {links.map(([label, to]) => (
            <Link key={label} to={to}>{label}</Link>
          ))}
        </nav>
      ))}
    </div>
    <div className="lp-footer-line">
      <small>© {new Date().getFullYear()} AgroMonitor{!CNPJ_EXAMPLE && `, CNPJ ${CNPJ}`}</small>
      <small>Apoia a sua decisão. Não substitui a inspeção nem o responsável técnico.</small>
    </div>
  </footer>
);

export default Footer;
