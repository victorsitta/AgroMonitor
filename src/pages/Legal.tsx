import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, FileText, Lock, ShieldCheck } from "lucide-react";
import { usePageTitle } from "@/lib/usePageTitle";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { CNPJ, CNPJ_EXAMPLE, WHATSAPP_LABEL } from "@/components/landing/company";
import "@/components/landing/landing.css";
import "@/components/landing/scenes.css";

const UPDATED = "dezembro de 2026";

/** as três páginas legais numa só, cada uma com o seu endereço (#privacidade, #termos, #seguranca) */
const SECTIONS = [
  {
    id: "privacidade",
    icon: Lock,
    title: "Privacidade",
    sub: "O que guardamos de você e por quê.",
    parts: [
      ["O que coletamos", "Nome, cidade, telefone e e-mail que você informa no orçamento ou no cadastro. Das centrais, chegam as leituras de temperatura e umidade dos silos, com data e hora."],
      ["Para que usamos", "Para responder o seu pedido, acompanhar os silos, mandar os avisos no WhatsApp e melhorar o serviço. Não vendemos nem cedemos os seus dados a terceiros para publicidade."],
      ["Com quem compartilhamos", "Só com quem presta serviço para a gente funcionar: hospedagem, envio de mensagens e operadora do chip da central. Cada um recebe apenas o necessário."],
      ["Por quanto tempo", "Enquanto a conta estiver ativa. Depois do encerramento, as leituras ficam guardadas por 12 meses para histórico e obrigações legais, e então são apagadas."],
      ["Os seus direitos", "Pela LGPD, você pode pedir uma cópia dos seus dados, corrigir, apagar ou levar para outro lugar. É só chamar no WhatsApp; respondemos em até 15 dias."],
    ],
  },
  {
    id: "termos",
    icon: FileText,
    title: "Termos de uso",
    sub: "O combinado entre você e a AgroMonitor.",
    parts: [
      ["O serviço", "Enviamos o kit de monitoramento e acompanhamos as leituras dos silos, com aviso no WhatsApp quando uma temperatura passa do limite configurado."],
      ["O que é seu", "O kit é seu depois de pago. A central e o módulo você monta com o nosso guia; os cabos dentro do silo são colocados por um técnico habilitado da sua escolha."],
      ["A mensalidade", "Cobrada por silo, mês a mês, sem fidelidade. Pode encerrar quando quiser; o acompanhamento para no fim do mês pago."],
      ["Limites", "O serviço apoia a sua decisão. Não substitui a inspeção, o responsável técnico nem as normas de segurança. Falhas de rede ou de energia na fazenda podem atrasar leituras e avisos."],
      ["Mudanças", "Se os termos mudarem, avisamos pelo WhatsApp e pelo e-mail cadastrado com pelo menos 30 dias de antecedência."],
    ],
  },
  {
    id: "seguranca",
    icon: ShieldCheck,
    title: "Segurança dos dados",
    sub: "Como protegemos o que a central manda.",
    parts: [
      ["No caminho", "A central fala com o servidor por conexão criptografada. Cada central tem a sua própria chave; ninguém consegue mandar leituras no lugar dela."],
      ["No servidor", "Os dados ficam em servidores com cópia diária. O acesso é restrito à equipe que opera o serviço, com senha e segundo fator."],
      ["Na sua conta", "Senha guardada de forma irreversível. Você pode convidar e remover pessoas da sua equipe a qualquer momento."],
      ["Se algo der errado", "Avisamos você em até 72 horas sobre qualquer incidente que envolva os seus dados, com o que aconteceu e o que fizemos."],
    ],
  },
];

const Legal = () => {
  const { hash } = useLocation();
  const current = SECTIONS.find((s) => `#${s.id}` === hash);
  usePageTitle(current ? current.title : "Privacidade, termos e segurança");

  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash]);

  return (
    <div className="lp lp-legal-page">
      <Navbar away />
      <main className="lp-legal">
        <aside>
          <p className="lp-eyebrow">Legal</p>
          <nav aria-label="Páginas legais">
            {SECTIONS.map(({ id, icon: Icon, title }) => (
              <Link key={id} to={`/legal#${id}`} aria-current={hash === `#${id}` ? "page" : undefined}>
                <Icon size={16} aria-hidden="true" /> {title}
              </Link>
            ))}
            <Link to="/">
              <ArrowLeft size={16} aria-hidden="true" /> Voltar ao site
            </Link>
          </nav>
          <p className="lp-legal-when">
            Atualizado em {UPDATED}.<br />
            AgroMonitor{!CNPJ_EXAMPLE && `, CNPJ ${CNPJ}`}.<br />
            Dúvidas: WhatsApp {WHATSAPP_LABEL}.
          </p>
        </aside>
        <div className="lp-legal-body">
          {SECTIONS.map(({ id, icon: Icon, title, sub, parts }) => (
            <section key={id} id={id}>
              <header>
                <i><Icon size={20} aria-hidden="true" /></i>
                <div>
                  <h1>{title}</h1>
                  <p>{sub}</p>
                </div>
              </header>
              {parts.map(([head, text]) => (
                <article key={head}>
                  <h2>{head}</h2>
                  <p>{text}</p>
                </article>
              ))}
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Legal;
