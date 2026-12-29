import { useEffect, useLayoutEffect, useRef, useState, type AnchorHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import { Leaf, Menu, X } from "lucide-react";
import "./nav.css";

/** na ordem em que as seções aparecem na página, para o destaque andar sempre para a frente ao rolar */
const LINKS: { label: string; id: string; at?: string }[] = [
  { label: "Início", id: "inicio" },
  // o passo "kit" fica dentro da história: é ela que marca o link
  { label: "Equipamento", id: "kit", at: "por-dentro" },
  { label: "Quem somos", id: "sobre" },
  { label: "Planos", id: "contratar" },
];

/** link para uma seção: na própria página inicial é só a âncora; fora dela, volta para o site */
const Section = ({ id, away, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { id: string; away: boolean }) =>
  away ? (
    <Link to={`/#${id}`} onClick={onClick} {...props} />
  ) : (
    <a
      href={`#${id}`}
      onClick={(e) => {
        onClick?.(e);
        // clicar de novo no mesmo passo não muda o hash: avisa a história mesmo assim
        if (window.location.hash === `#${id}`) window.setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 0);
      }}
      {...props}
    />
  );

/** fica marcado no login e no registro, que são a mesma área */
const Enter = ({ away }: { away: boolean }) => (
  <Link className={away ? "lp-enter active" : "lp-enter"} to="/login">Entrar</Link>
);

const Quote = ({ away, onClick }: { away: boolean; onClick?: () => void }) => (
  <Section className="lp-quote" id="contato" away={away} onClick={onClick}>
    Pedir orçamento
  </Section>
);

/** `away`: o menu está fora da página inicial (login e registro) */
const Navbar = ({ away = false }: { away?: boolean }) => {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(away ? "" : "inicio");
  const bar = useRef<HTMLDivElement>(null);
  const [here, setHere] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    if (away) return;
    const handler = () => {
      const passed = LINKS.filter(({ id, at }) => (document.getElementById(at ?? id)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.4);
      setCurrent(passed[passed.length - 1]?.id ?? "inicio");
    };
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [away]);

  // o destaque desliza até o link da seção atual; no login e no registro, quem fica marcado é o "Entrar"
  useLayoutEffect(() => {
    const box = bar.current;
    if (!box) return;
    const place = () => {
      const at = box.querySelector(".lp-links [aria-current]")?.getBoundingClientRect();
      setHere(at?.width ? { left: at.left - box.getBoundingClientRect().left, width: at.width } : null);
    };
    place();
    // a largura dos links muda com a janela e quando a fonte termina de carregar
    const watch = new ResizeObserver(place);
    watch.observe(box);
    box.querySelectorAll(".lp-links, .lp-nav-actions").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [current]);

  // menu aberto: fecha com Esc ou quando a tela fica larga
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    const wide = window.matchMedia("(min-width: 1000px)");
    window.addEventListener("keydown", key);
    wide.addEventListener("change", close);
    return () => {
      window.removeEventListener("keydown", key);
      wide.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <nav className="lp-nav">
      {open && <div className="lp-scrim" aria-hidden="true" onClick={() => setOpen(false)} />}
      <div className="lp-nav-in" ref={bar}>
        <Section id="inicio" away={away} className="lp-logo">
          <span><Leaf size={22} aria-hidden /></span>
          AgroMonitor
        </Section>
        <div className="lp-links">
          {LINKS.map(({ label, id }) => (
            <Section key={id} id={id} away={away} aria-current={current === id ? "location" : undefined}>{label}</Section>
          ))}
        </div>
        <div className="lp-nav-actions">
          <Enter away={away} />
          <Quote away={away} />
        </div>
        <button type="button" className="lp-menu" aria-label={open ? "Fechar menu" : "Abrir menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        {here && <i className="lp-nav-here" aria-hidden="true" style={{ width: here.width, transform: `translateX(${here.left}px)` }} />}
      </div>
      {open && (
        <div className="lp-drawer">
          {LINKS.map(({ label, id }) => (
            <Section key={id} id={id} away={away} className="lp-drawer-link" aria-current={current === id ? "location" : undefined} onClick={() => setOpen(false)}>
              {label}
            </Section>
          ))}
          <div className="lp-drawer-actions">
            <Enter away={away} />
            <Quote away={away} onClick={() => setOpen(false)} />
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
