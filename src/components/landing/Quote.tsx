import { useState, type FormEvent } from "react";
import { Camera, ChevronDown, FileCheck, Leaf, MessageCircle, Minus, Plus } from "lucide-react";
import Footer from "./Footer";
import Scene from "./Scene";
import Title from "./Title";
import { WHATSAPP, WHATSAPP_LABEL } from "./company";

/** o que acontece depois de enviar */
const NEXT = [
  [MessageCircle, "Respondemos no WhatsApp", "No mesmo dia útil.", "Resposta no mesmo dia útil"],
  [Camera, "Pedimos fotos e medidas", "Altura, diâmetro e quantos silos. Você manda do celular.", "Você manda fotos e medidas"],
  [FileCheck, "Mandamos o orçamento fechado", "Kit, mensalidade e garantia por escrito, e o que fica por sua conta.", "Orçamento fechado, por escrito"],
] as const;

const FIELDS = [
  ["nome", "Nome", { autoComplete: "name", maxLength: 80, placeholder: "Seu nome" }],
  ["cidade", "Cidade e estado", { autoComplete: "address-level2", maxLength: 80, placeholder: "Onde fica o silo" }],
] as const;

const GRAINS = ["Soja", "Milho", "Trigo", "Arroz", "Sorgo", "Feijão", "Mais de um", "Outro"];
const MAX_SILOS = 40;

const Quote = () => {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  /** campos obrigatórios que ficaram vazios */
  const [missing, setMissing] = useState<string[]>([]);
  const [silos, setSilos] = useState(1);
  const [grain, setGrain] = useState("");
  const today = new Date().toLocaleDateString("pt-BR");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const empty: string[] = FIELDS.map(([name]) => name).filter((name) => !get(name));
    if (!grain) empty.push("grao");
    setMissing(empty);
    if (empty.length) {
      setError("Preencha os campos marcados.");
      return;
    }
    setError("");
    setCopied(false);
    const text = `Olá! Quero um orçamento do AgroMonitor.\nNome: ${get("nome")}\nCidade/UF: ${get("cidade")}\nSilos: ${silos}${silos === MAX_SILOS ? " ou mais" : ""}\nGrão: ${grain}`;
    if (WHATSAPP) window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    else setMessage(text);
  };

  return (
    <Scene id="contato" layout="bare" className="last" after={<Footer />}>
      <div className="lp-ask">
        <div className="lp-ask-say">
          <Title tag="Orçamento" lead="Conte do seu silo." mark="A gente responde." stack />
          <p className="lp-side-lead">Quatro respostas e o pedido já vai pelo WhatsApp.<span className="lp-not-phone"> Sem compromisso.</span></p>
          <ol className="lp-ask-next" aria-label="O que acontece depois de enviar">
            {NEXT.map(([Icon, title, text, short]) => (
              <li key={title}>
                <i><Icon size={17} strokeWidth={1.8} aria-hidden="true" /></i>
                <span className="lp-only-phone">{short}</span>
                <div className="lp-not-phone">
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="lp-side-note lp-ask-note">
            Prefere falar direto? <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer"><MessageCircle size={14} aria-hidden="true" /> {WHATSAPP_LABEL}</a>
          </p>
        </div>

        {/* o pedido como um recibo de papel: a pessoa preenche as linhas */}
        <form className="lp-receipt" onSubmit={submit} noValidate aria-label="Pedido de orçamento">
          <header>
            <span className="lp-logo"><span><Leaf size={15} /></span>AgroMonitor</span>
            <small>Pedido de orçamento<br />{today}</small>
          </header>

          <div className="lp-receipt-rows">
            {FIELDS.map(([name, label, attrs]) => (
              <label key={name} className={missing.includes(name) ? "bad" : undefined}>
                <span>{label}</span>
                <input name={name} aria-invalid={missing.includes(name)} onInput={() => setMissing((m) => m.filter((n) => n !== name))} {...attrs} />
              </label>
            ))}
            <div className="lp-receipt-row">
              <span>Quantos silos</span>
              <div className="lp-receipt-count">
                <button type="button" onClick={() => setSilos((n) => Math.max(1, n - 1))} disabled={silos <= 1} aria-label="Um silo a menos"><Minus size={14} /></button>
                <output aria-live="polite">{silos === MAX_SILOS ? `${MAX_SILOS}+` : silos}</output>
                <button type="button" onClick={() => setSilos((n) => Math.min(MAX_SILOS, n + 1))} disabled={silos >= MAX_SILOS} aria-label="Um silo a mais"><Plus size={14} /></button>
              </div>
            </div>
            <label className={missing.includes("grao") ? "bad" : undefined}>
              <span>Grão</span>
              <div className="lp-receipt-select">
                <select
                  name="grao"
                  value={grain}
                  aria-invalid={missing.includes("grao")}
                  onChange={(e) => {
                    setGrain(e.target.value);
                    setMissing((m) => m.filter((n) => n !== "grao"));
                  }}
                >
                  <option value="" disabled>Escolher</option>
                  {GRAINS.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
                <ChevronDown size={15} aria-hidden="true" />
              </div>
            </label>
          </div>

          <div className="lp-receipt-total">
            <span>Custo do pedido</span>
            <b>R$ 0</b>
          </div>
          <p className="lp-error" aria-live="polite">{error}</p>
          <button className="lp-end-send" type="submit">
            Pedir orçamento
          </button>
          <small className="lp-receipt-foot">Sem compromisso. O pedido abre no seu WhatsApp, já escrito<span className="lp-not-phone">, e respondemos no mesmo dia útil</span>.</small>
          {message && (
            <div className="lp-end-pending" role="status">
              <p>O envio pelo site ainda não está ligado.</p>
              <button type="button" onClick={() => navigator.clipboard?.writeText(message).then(() => setCopied(true))}>
                {copied ? "Copiado" : "Copiar pedido"}
              </button>
            </div>
          )}
        </form>
      </div>
    </Scene>
  );
};

export default Quote;
