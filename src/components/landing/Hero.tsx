import { useEffect, useRef } from "react";
import { ArrowDown, HardHat, MessageCircle, Ruler } from "lucide-react";
import Cable from "./Cable";

const PROMISES = [
  [Ruler, "Cabos sob medida", "Você aprova o orçamento antes"],
  [HardHat, "Instalação guiada", "Nosso guia por fora, um técnico nos cabos"],
  [MessageCircle, "Suporte no WhatsApp", "Você fala direto com a equipe"],
] as const;

/** o cabo 3 do silo D, nível a nível, só para o desenho */
const CABLE = [23.4, 24.0, 26.9, 32.1, 27.2, 23.8];

const Hero = () => {
  const video = useRef<HTMLVideoElement>(null);

  // o vídeo para quando o 3D termina de cobrir a tela (por isso só a beirada de baixo conta), e nem começa para quem pede menos movimento
  useEffect(() => {
    const el = video.current!;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      el.pause();
      return;
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play()?.catch(() => {}) : el.pause()), {
      rootMargin: "-97% 0px 0px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="lp-top" id="inicio">
      <div className="lp-top-screen">
        <video ref={video} autoPlay muted loop playsInline preload="auto" poster="/assets/hero.jpg" aria-hidden="true">
          <source src="/assets/hero.mp4" type="video/mp4" />
        </video>

        <div className="lp-top-text">
          <p className="lp-top-tag"><i aria-hidden="true" /> Monitoramento de grão armazenado</p>
          <h1>
            <span>O grão esquenta por dentro.</span>{" "}
            <span><em>Você fica sabendo.</em></span>
          </h1>
          <p className="lp-top-lead">
            Sensores no meio do grão medem a temperatura dia e noite. <b>Passou do limite, o aviso chega no seu WhatsApp.</b> Você recebe o kit pronto e o guia para instalar.
          </p>
          <div className="lp-actions">
            <a className="lp-btn" href="#contato">
              Pedir orçamento
            </a>
            <a className="lp-btn ghost lp-top-down" href="#por-dentro">
              Ver como funciona <ArrowDown size={18} />
            </a>
          </div>
        </div>

        {/* o que o produto vê: um cabo dentro do grão, com a leitura de cada nível */}
        <div className="lp-top-cable" aria-label="Exemplo de leitura de um cabo">
          <Cable levels={CABLE} wait={1.3} />
          <p>
            <b>Cabo 3, silo D</b>
            Seis leituras do topo ao fundo. O nível 4 passou dos 28° e ninguém veria por fora.
          </p>
        </div>

        <ul className="lp-top-promises">
          {PROMISES.map(([Icon, title, text]) => (
            <li key={title}>
              <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
              <div>
                <b>{title}</b>
                <small>{text}</small>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Hero;
