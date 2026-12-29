import { Leaf } from "lucide-react";
import { CNPJ, CNPJ_EXAMPLE, WHATSAPP, WHATSAPP_LABEL } from "./company";

const Footer = () => (
  <footer className="lp-footer">
    <div>
      <a href="#inicio" className="lp-logo">
        <span><Leaf size={17} /></span>
        AgroMonitor
      </a>
      <nav aria-label="Rodapé">
        <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">WhatsApp {WHATSAPP_LABEL}</a>
        <a href="#norma">Norma</a>
        <a href="#contratar">Planos</a>
        <a href="/login">Entrar</a>
      </nav>
      <small>© {new Date().getFullYear()} AgroMonitor, CNPJ {CNPJ}{CNPJ_EXAMPLE && " (exemplo)"}</small>
    </div>
  </footer>
);

export default Footer;
