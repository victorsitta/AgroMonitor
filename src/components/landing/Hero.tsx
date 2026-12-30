import { useEffect, useRef, useState } from "react";
import { ArrowDown, HardHat, MessageCircle, Ruler } from "lucide-react";
import Cable from "./Cable";
import { afterLoad, cachedVideo, hasVideo, canStream, HARVEST, SMALL } from "./media";

const PROMISES = [
  [Ruler, "Cabos sob medida", "Você aprova o orçamento antes"],
  [HardHat, "Instalação guiada", "Nosso guia por fora, um técnico nos cabos"],
  [MessageCircle, "Suporte no WhatsApp", "Você fala direto com a equipe"],
] as const;

/** o cabo 3 do silo D, nível a nível, só para o desenho */
const CABLE = [23.4, 24.0, 26.9, 32.1, 27.2, 23.8];

const Hero = () => {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  /** o vídeo só aparece por cima da foto quando já está andando */
  const [moving, setMoving] = useState(false);

  // a foto leve abre a página; o vídeo é baixado depois dela, e nem é baixado para quem pede menos movimento ou menos dados
  useEffect(() => {
    document.documentElement.classList.remove("lp-boot");
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || !canStream()) return;
    let gone = false;
    let url = "";
    let cancel = () => {};
    const file = `${window.matchMedia(SMALL).matches ? HARVEST.small : HARVEST.large}.mp4`;
    const show = async () => {
      url = await cachedVideo(file);
      if (gone) URL.revokeObjectURL(url);
      else setSrc(url);
    };
    void hasVideo(file).then((stored) => {
      if (gone) return;
      if (stored) void show();
      else cancel = afterLoad(show, 300);
    });
    return () => {
      gone = true;
      cancel();
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, []);

  // o vídeo para quando o 3D termina de cobrir a tela (por isso só a beirada de baixo conta)
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.play()?.catch(() => {}) : el.pause()), {
      rootMargin: "-97% 0px 0px 0px",
    });
    io.observe(el);
    // iPhone economizando bateria não deixa o vídeo começar sozinho: começa no primeiro toque
    const touch = () => el.paused && el.getBoundingClientRect().bottom > 0 && el.play()?.catch(() => {});
    window.addEventListener("touchend", touch, { once: true, passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("touchend", touch);
    };
  }, [src]);

  return (
    <section className="lp-top" id="inicio">
      <div className="lp-top-screen">
        <picture>
          <source media={SMALL} srcSet={`${HARVEST.small}.webp`} />
          <img src={`${HARVEST.large}.webp`} alt="" />
        </picture>
        {src && <video ref={video} className={moving ? "on" : undefined} src={src} muted loop playsInline preload="auto" aria-hidden="true" onPlaying={() => setMoving(true)} />}

        <div className="lp-top-text">
          <p className="lp-top-tag"><i aria-hidden="true" /> Monitoramento de grão armazenado</p>
          <h1>
            <span>O grão esquenta por dentro.</span>{" "}
            <span><em>Você fica sabendo.</em></span>
          </h1>
          <p className="lp-top-lead">
            Sensores no meio do grão medem a temperatura dia e noite. <b>Passou do limite, o aviso chega no seu WhatsApp.</b><span className="lp-not-phone"> Você recebe o kit pronto e o guia para instalar.</span>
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
            <span className="lp-not-phone">Seis leituras do topo ao fundo. O nível 4 passou dos 28° e ninguém veria por fora.</span>
            <span className="lp-only-phone">O nível 4 passou dos 28°. Por fora, ninguém veria.</span>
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
