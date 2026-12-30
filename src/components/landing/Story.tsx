import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type TouchEvent } from "react";
import { BellRing, Cable, ChevronLeft, ChevronRight, CircleCheck, CloudSun, Droplets, Pause, Play, Router, ShieldCheck, ThermometerSun, Wind } from "lucide-react";
import { DAYS, LIMIT, SCENARIOS, alertDay, hottest } from "./sim/model";
import type { PartId, SceneState } from "./scene/shared";
import { afterLoad, cameBefore, markVisit } from "./media";
import CountUp from "./CountUp";
import CableReading from "./Cable";
import { keepThumbs, storedThumbs, type Thumbs } from "./thumbs";

const loadScene = () => import("./scene/SiloScene");
const SiloScene = lazy(loadScene);
const PartViewer = lazy(() => import("./PartViewer"));
const PartThumbs = lazy(() => import("./PartThumbs"));

/** três cabos num silo tranquilo: a leitura de cada nível */
const CABLES = [
  ["Cabo 1", [23.4, 23.8, 24.1, 23.9]],
  ["Cabo 2", [23.6, 24.2, 24.4, 24.0]],
  ["Cabo 3", [23.5, 23.9, 24.0, 23.7]],
] as const;

/** se o aparelho não abrir o 3D, a página segue funcionando só com o texto */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="lp-loading">Seu navegador não conseguiu abrir a visão em 3D.</p> : this.props.children;
  }
}

const STEPS = [
  ["por-dentro", "Por dentro"],
  ["problema", "O problema"],
  ["kit", "Equipamento"],
  ["como-funciona", "Como funciona"],
  ["alerta", "O aviso"],
];
const LAST = STEPS.length - 1;

const KIT = [
  { id: "cabo", icon: Cable, name: "Cabos", short: "Dentro do grão" },
  { id: "central", icon: Router, name: "Central", short: "Envia as leituras" },
  { id: "ar", icon: CloudSun, name: "Sensor do ar", short: "Clima lá fora" },
  { id: "co2", icon: Wind, name: "CO₂", short: "Em breve" },
] as const;

const FLOW = [
  { who: "Você", tone: "you", title: "Mostre os silos", text: "Fotos e medidas para o orçamento" },
  { who: "Nós", tone: "us", title: "Enviamos o kit", text: "Montado e testado" },
  { who: "Você", tone: "you", title: "Instale a parte de fora", text: "Central e sensor do ar, com o guia" },
  { who: "Técnico", tone: "tech", title: "Um técnico instala os cabos", text: "Habilitado, da sua confiança; a gente orienta" },
];

const READINGS = [
  ["A", 23.1],
  ["B", 22.8],
  ["C", 25.0],
  ["D", 32.1],
] as const;

/** número do passo e rótulo, no alto de cada cartão */
const Kicker = ({ n, note, children }: { n: number; /** aviso de exemplo, que no celular mora aqui */ note?: string; children: ReactNode }) => (
  <p className="lp-kicker">
    <span>{String(n).padStart(2, "0")}</span>
    {children}
    {note && <small className="lp-only-phone">{note}</small>}
  </p>
);

/** passo em que o caminhão passa e quanto da linha do tempo ele ocupa */
const TRUCK_STEP = 3;
const TRUCK_SCREENS = 2;
/** segundos que a cena leva para andar uma unidade da linha do tempo */
const PACE = 1.6;
/** quanto tempo cada passo fica parado quando a história roda sozinha */
const DWELL = 3200;
/** depois de um clique na seta ou nos pontos, a história espera mais antes de seguir sozinha */
const HOLD = 7000;
/** no passo do problema, a história espera os 30 dias passarem */
const SIM_DWELL = 10500;
const SIM_ICONS = { umido: Droplets, quente: ThermometerSun, normal: CircleCheck } as Record<string, typeof Droplets>;
const br = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** a linha da temperatura vai de 20° a 40° nesta caixa */
const SW = 300;
const SH = 70;
const sx = (day: number) => (day / DAYS) * SW;
const sy = (t: number) => SH - ((t - 20) / 20) * SH;

/** 0 antes de `a`, 1 depois de `b`, com curva suave entre os dois */
const ramp = (a: number, b: number, v: number) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/** onde cada passo fica na linha do tempo: no passo do caminhão, a cena espera ele chegar */
const markOf = (step: number) => (step < TRUCK_STEP ? step : step + TRUCK_SCREENS);

const Story = () => {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<SceneState>({ progress: 0, drag: 0, truck: 0, sim: { center: [0.04, 1.4, 0.68], rise: 0, spread: 0.4, key: 0 } });
  /** a linha do tempo anda sozinha, devagar, do ponto em que estava até o passo pedido */
  const line = useRef({ at: 0, from: 0, to: 0, began: 0, rest: 0 });
  /** rodando sozinha; `paused` é o "Pausar" de verdade, `held` é a espera depois de um clique */
  const auto = useRef(false);
  const paused = useRef(false);
  const held = useRef(false);
  const drag = useRef<number | null>(null);
  const [active, setActive] = useState(false);
  const [seen, setSeen] = useState(false);
  /** o 3D é montado logo depois da abertura entrar, ou antes disso se a pessoa já começar a descer */
  const [near, setNear] = useState(false);
  /** as miniaturas das peças esperam o silo ficar pronto */
  const [extras, setExtras] = useState(false);
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [part, setPart] = useState<PartId | null>(null);
  const [thumbs, setThumbs] = useState<Thumbs>(storedThumbs);
  const [calm] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  /** a simulação de 30 dias, que roda no passo do problema */
  const [simId, setSimId] = useState(SCENARIOS[0].id);
  const [day, setDay] = useState(0);
  const [simPlaying, setSimPlaying] = useState(false);
  const scenario = SCENARIOS.find((s) => s.id === simId)!;
  const series = useMemo(() => Array.from({ length: DAYS + 1 }, (_, d) => hottest(scenario, d)), [scenario]);
  const alert = useMemo(() => alertDay(scenario), [scenario]);
  const now = series[day];
  const warned = alert !== undefined && day >= alert;

  // a cena lê o foco do dia escolhido
  useEffect(() => {
    // o foco só aparece no 3D quando a temperatura passa do limite: antes disso, por fora, nada muda
    scene.current.sim = { center: [scenario.center[0], scenario.center[1] + 0.15, scenario.center[2]], rise: warned ? scenario.rise(day) : 0, spread: scenario.spread(day), key: scene.current.sim.key + 1 };
  }, [scenario, day, warned]);

  // ao chegar no passo do problema, os dias começam a passar sozinhos
  useEffect(() => {
    if (step === 1) {
      // um instante no dia 0, com a régua vazia, antes de os dias correrem: fica claro que é uma simulação
      setDay(0);
      setSimPlaying(false);
      const start = window.setTimeout(() => setSimPlaying(!calm), 1200);
      return () => window.clearTimeout(start);
    } else {
      setSimPlaying(false);
      // de volta ao começo, o silo entra tranquilo: nenhum foco antes de a simulação rodar
      if (step === 0) setDay(0);
    }
  }, [step, calm]);

  useEffect(() => {
    if (!simPlaying || !active) return;
    if (day >= DAYS) {
      setSimPlaying(false);
      return;
    }
    // segura um instante no dia do aviso
    const timer = window.setTimeout(() => setDay((d) => d + 1), day === alert ? 1500 : 260);
    return () => window.clearTimeout(timer);
  }, [simPlaying, active, day, alert]);

  const playSim = () => {
    line.current.rest = 0;
    if (!simPlaying && day >= DAYS) setDay(0);
    setSimPlaying(!simPlaying);
  };

  /** verdadeiro entre o clique num link de passo e a chegada da história na tela */
  const jump = useRef(false);

  const go = useCallback((next: number, keepAuto = false) => {
    const target = Math.max(0, Math.min(LAST, next));
    const l = line.current;
    l.from = l.at;
    l.to = markOf(target);
    l.began = performance.now();
    l.rest = 0;
    // um clique segura a história um pouco mais; ela volta a andar sozinha se ninguém pausar
    held.current = !keepAuto;
    if (!keepAuto && !paused.current) {
      auto.current = true;
      setPlaying(true);
    }
    setGoal(target);
  }, []);

  const play = () => {
    const on = !auto.current;
    auto.current = on;
    paused.current = !on;
    held.current = false;
    setPlaying(on);
    if (!on) return;
    // no fim da história, "ver de novo" recomeça do início na hora, sem voltar correndo pelo caminho
    if (line.current.at >= markOf(LAST)) {
      line.current.at = line.current.from = line.current.to = 0;
      // a espera começa a contar do zero; o laço segue sozinho depois dela
      line.current.rest = 0;
      setGoal(0);
    } else go(goal + 1, true);
  };

  useEffect(() => {
    // com a abertura já na tela, baixa o 3D e prepara o primeiro quadro enquanto a pessoa ainda lê
    // na volta, tudo já está no aparelho: o silo é montado logo, antes de a pessoa descer
    const back = cameBefore();
    const stops = [
      afterLoad(() => loadScene().then(markVisit, () => undefined), back ? 0 : 1200),
      afterLoad(() => setNear(true), back ? 500 : 2600),
      afterLoad(() => setExtras(true), 5000),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  // links para um passo (menu, abertura) levam até a história e abrem aquele passo
  useEffect(() => {
    const byHash = () => {
      const i = STEPS.findIndex(([id]) => `#${id}` === window.location.hash);
      if (i < 0) return;
      // quem vem por um link pula direto para o passo; a chegada não recomeça a história
      jump.current = true;
      // o passo não é um elemento da página: a rolagem até a história é por nossa conta
      root.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
      go(i);
    };
    byHash();
    window.addEventListener("hashchange", byHash);
    return () => window.removeEventListener("hashchange", byHash);
  }, [go, calm]);

  useEffect(() => {
    const cards = Array.from(root.current!.querySelectorAll<HTMLElement>(".lp-cards .lp-step"));
    let frame = 0;
    let shownStep = -1;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const l = line.current;
      if (l.at !== l.to) {
        const span = Math.abs(l.to - l.from);
        const u = calm || span === 0 ? 1 : Math.min(1, (now - l.began) / (span * PACE * 1000));
        l.at = l.from + (l.to - l.from) * ramp(0, 1, u);
      } else if (auto.current) {
        // rodando sozinha: espera um pouco em cada passo e segue
        l.rest ||= now;
        const here = STEPS.findIndex((_, i) => markOf(i) === l.to);
        const wait = here === 1 ? SIM_DWELL : held.current ? HOLD : DWELL;
        if (now - l.rest > wait) {
          if (here < LAST) go(here + 1, true);
          else {
            auto.current = false;
            paused.current = true;
            setPlaying(false);
          }
        }
      }
      const raw = l.at;
      const progress = Math.min(raw <= TRUCK_STEP ? raw : Math.max(TRUCK_STEP, raw - TRUCK_SCREENS), LAST);
      scene.current.truck = (raw - (TRUCK_STEP - 0.3)) / (TRUCK_SCREENS + 0.3);
      scene.current.progress = progress;
      const current = Math.round(progress);
      if (current !== shownStep) {
        shownStep = current;
        setStep(current);
      }
      cards.forEach((card, i) => {
        const d = i - progress;
        // os dois se cruzam no meio do caminho: um vai sumindo enquanto o outro já aparece, sempre no mesmo lugar
        const shown = d < 0 ? 1 - ramp(0.18, 0.5, -d) : 1 - ramp(0.5, 0.82, d);
        card.style.opacity = String(shown);
        card.style.visibility = shown > 0.01 ? "visible" : "hidden";
        card.style.transform = calm ? "" : `translateY(${Math.max(-1, Math.min(1, d)) * 28}px)`;
      });
    };
    frame = requestAnimationFrame(tick);

    const onScroll = () => {
      if (window.scrollY > 40 || root.current!.getBoundingClientRect().top < window.innerHeight * 0.5) setNear(true);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // só desenha sem parar com a história de fato na tela; uma beirada aparecendo não conta
    const io = new IntersectionObserver(
      ([e]) => {
        setActive(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
        // na tela, a história anda sozinha (a não ser que a pessoa tenha pausado); fora dela, espera
        if (e.isIntersecting && !jump.current) {
          // quem chega rolando vê a história inteira, do primeiro passo ao último
          line.current.at = line.current.from = line.current.to = 0;
          line.current.rest = 0;
          paused.current = false;
          held.current = false;
          setGoal(0);
        }
        if (e.isIntersecting && !paused.current && !calm) {
          auto.current = true;
          setPlaying(true);
        }
        if (e.isIntersecting) jump.current = false;
        if (!e.isIntersecting && auto.current) {
          auto.current = false;
          setPlaying(false);
        }
      },
      { rootMargin: "0px 0px -30% 0px" },
    );
    io.observe(root.current!);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, [calm, go]);

  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button, .lp-panel")) return;
    drag.current = e.clientX;
  };
  const move = (e: PointerEvent) => {
    if (drag.current === null) return;
    scene.current.drag += (e.clientX - drag.current) * 0.007;
    drag.current = e.clientX;
  };
  const up = () => (drag.current = null);

  /** no celular, passar o dedo de lado no cartão troca o passo */
  const swipe = useRef<[number, number] | null>(null);
  const touch = (e: TouchEvent) => {
    swipe.current = (e.target as HTMLElement).closest("input") ? null : [e.touches[0].clientX, e.touches[0].clientY];
  };
  const release = (e: TouchEvent) => {
    if (!swipe.current) return;
    const dx = e.changedTouches[0].clientX - swipe.current[0];
    const dy = e.changedTouches[0].clientY - swipe.current[1];
    swipe.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(goal + (dx < 0 ? 1 : -1));
  };
  /** quem está mexendo na simulação não perde o passo no meio: a espera recomeça */
  const stay = () => (line.current.rest = 0);
  const stepClass = (i: number) => `lp-step${i === step ? " in" : ""}`;
  const delay = (i: number) => ({ "--i": i }) as CSSProperties;

  return (
    <section ref={root} id="por-dentro" className={`lp-scene lp-story${seen ? " in" : ""}`}>
      <div className="lp-scene-in">
        <div className="lp-side">
          <div className="lp-cards" aria-live="polite" onTouchStart={touch} onTouchEnd={release}>
            <div className={stepClass(0)}>
              <div className="lp-panel">
                <Kicker n={1} note="modelo ilustrativo">Por dentro do silo</Kicker>
                <h2>Veja o grão <em>por dentro</em></h2>
                <p className="lp-inside"><span className="lp-not-phone">Cabos descem pela massa de grão e medem a temperatura em vários pontos. A central envia as leituras, e você acompanha pelo celular.</span>
                  <span className="lp-only-phone">Os cabos medem o grão em vários pontos. Você acompanha pelo celular.</span></p>
                <div className="lp-cables">
                  {CABLES.map(([name, levels], i) => (
                    <CableReading key={name} name={name} levels={[...levels]} wait={0.3 + i * 0.25} />
                  ))}
                  <p>Doze pontos de leitura num silo tranquilo. Nada acima dos 28°.</p>
                </div>
                <p className="lp-gain"><ShieldCheck size={16} aria-hidden="true" />Você sabe o que acontece lá dentro <b>sem abrir a tampa</b> e sem mandar ninguém subir.</p>
                <p className="lp-foot">
                  A seguir: um foco de calor nascendo.
                  <small>Modelo ilustrativo</small>
                </p>
              </div>
            </div>

            <div className={stepClass(1)}>
              <div className="lp-panel">
                <Kicker n={2} note="dados simulados">O problema</Kicker>
                <h2>O estrago começa <em className="hot">escondido</em></h2>
                <div className="lp-sim-pick small" role="group" aria-label="Situação simulada">
                  {SCENARIOS.map((sc) => {
                    const Icon = SIM_ICONS[sc.id];
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        className={sc.id}
                        aria-pressed={sc.id === simId}
                        onClick={() => {
                          stay();
                          setSimId(sc.id);
                          setDay(0);
                          setSimPlaying(true);
                        }}
                      >
                        <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
                        <b>{sc.name}</b>
                      </button>
                    );
                  })}
                </div>
                <p className="lp-sim-text" key={simId}>{scenario.text}</p>
                <div className="lp-sim-box">
                <div className={`lp-sim-now${now >= LIMIT ? " hot" : ""}`}>
                  <p>
                    <strong>{br(now)}°</strong>
                    <span><em className="lp-long">no ponto </em>mais quente<em className="lp-short"> (simulado)</em></span>
                  </p>
                  <svg viewBox={`0 -4 ${SW} ${SH + 8}`} preserveAspectRatio="none" aria-hidden="true">
                    <line x1="0" x2={SW} y1={sy(LIMIT)} y2={sy(LIMIT)} />
                    <path className="fill" d={`${series.slice(0, day + 1).map((t, d) => `${d ? "L" : "M"}${sx(d).toFixed(1)} ${sy(t).toFixed(1)}`).join("")}L${sx(day)} ${SH}L0 ${SH}Z`} />
                    <path d={series.slice(0, day + 1).map((t, d) => `${d ? "L" : "M"}${sx(d).toFixed(1)} ${sy(t).toFixed(1)}`).join("")} />
                  </svg>
                </div>
                <div className="lp-sim-player">
                  <button type="button" onClick={playSim} aria-label={simPlaying ? "Pausar os dias" : "Rodar os 30 dias"}>
                    {simPlaying ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <input
                    type="range"
                    aria-label="Dia da simulação"
                    min={0}
                    max={DAYS}
                    value={day}
                    style={{ "--p": `${(day / DAYS) * 100}%` } as CSSProperties}
                    onChange={(e) => {
                      stay();
                      setSimPlaying(false);
                      setDay(Number(e.target.value));
                    }}
                  />
                  <b>Dia {day}</b>
                </div>
                <p className={`lp-sim-alert${warned ? " on" : ""}`} aria-live="polite">
                  <BellRing size={15} aria-hidden="true" />
                  {warned ? `Aviso no WhatsApp no dia ${alert}` : alert === undefined ? "Sem aviso em 30 dias" : "Sem aviso até aqui"}
                </p>
                </div>
                <p className="lp-gain"><ShieldCheck size={16} aria-hidden="true" />
                  {warned
                    ? <>O aviso chegou <b>com o foco ainda pequeno</b>. Sem sensor, ele seguiria até o dia {DAYS} chegando a {br(series[DAYS])}°.</>
                    : alert === undefined
                      ? <>Grão seco e ventilado: nada passa do limite, e você sabe disso <b>sem subir no silo</b>.</>
                      : <>Por fora, nada muda. <b>O foco cresce escondido</b> enquanto os dias passam.</>}
                </p>
                <p className="lp-foot">
                  Exemplo com dados simulados.
                  <small>Limite de aviso: {br(LIMIT)}°</small>
                </p>
              </div>
            </div>

            <div className={stepClass(2)}>
              <div className="lp-panel">
                <Kicker n={3}>O equipamento que enviamos</Kicker>
                <h2>O kit que <em>você recebe</em></h2>
                <div className="lp-kit">
                  {KIT.map(({ id, icon: Icon, name, short }, i) => (
                    <button key={id} type="button" style={delay(i)} onClick={() => setPart(id)} aria-label={`${name}: ver em 3D`}>
                      <figure>{thumbs[id] ? <img src={thumbs[id]} alt="" /> : <Icon size={28} strokeWidth={1.5} />}</figure>
                      <b>{name}</b>
                      <small>{short}</small>
                    </button>
                  ))}
                </div>
                <p className="lp-gain"><ShieldCheck size={16} aria-hidden="true" />Chega montado e testado, com os cabos <b>no tamanho do seu silo</b>.</p>
                <p className="lp-kit-hint">Toque em uma peça para ver em 3D</p>
              </div>
            </div>

            <div className={stepClass(3)}>
              <div className="lp-panel">
                <Kicker n={4}>Como funciona</Kicker>
                <h2>Do pedido ao <em>silo ligado</em></h2>
                <ol className="lp-steps-list">
                  {FLOW.map(({ who, tone, title, text }, i) => (
                    <li key={title} style={delay(i)}>
                      <span aria-hidden="true">{i + 1}</span>
                      <div>
                        <b>{title}</b>
                        <p>{text}</p>
                      </div>
                      <small className={tone}>{who}</small>
                    </li>
                  ))}
                </ol>
                <p className="lp-gain"><ShieldCheck size={16} aria-hidden="true" /><b>O kit chega pronto</b> e o guia mostra cada passo. Travou, chame a gente no WhatsApp.</p>
              </div>
            </div>

            <div className={stepClass(4)}>
              <div className="lp-panel">
                <Kicker n={5} note="leituras de exemplo">O aviso</Kicker>
                <h2>O aviso diz <em>onde olhar</em></h2>
                <ul className="lp-readings">
                  {READINGS.map(([silo, t], i) => (
                    <li key={silo} className={t > 28 ? "hot" : ""} style={delay(i)}>
                      <span aria-hidden="true"><i style={{ height: `${((t - 18) / 16) * 100}%` }} /></span>
                      <strong><CountUp value={t} run={step === 4} wait={300 + i * 110} /></strong>
                      <b>Silo {silo}</b>
                    </li>
                  ))}
                </ul>
                {/* o aviso como ele chega: uma mensagem no WhatsApp */}
                <div className="lp-chat" aria-label="Exemplo de aviso no WhatsApp">
                  <header>
                    <i><BellRing size={12} aria-hidden="true" /></i>
                    <b>AgroMonitor</b>
                    <small>06:12<em className="lp-short"> (exemplo)</em></small>
                  </header>
                  <p><strong>Silo D passou do limite.</strong> 32,1° no meio do grão, limite de 28°. <span className="lp-not-phone">Subiu 8,7° em uma semana.</span></p>
                  <footer>
                    <span>Onde olhar: cabo 3, nível 4</span>
                    <span>Ver silo</span>
                  </footer>
                </div>
                <p className="lp-foot">Com o ponto certo na mão, você decide a aeração com o seu responsável técnico, sem entrar no silo.</p>
                <div className="lp-actions lp-story-cta">
                  <a className="lp-btn" href="#contato">
                    Quero isso no meu silo
                  </a>
                </div>
                <p className="lp-small">Leituras de exemplo</p>
              </div>
            </div>
          </div>

          {/* a história anda por aqui: um passo de cada vez, ou tudo de uma vez */}
          <div className="lp-story-nav">
            <button type="button" className="lp-story-arrow" onClick={() => go(goal - 1)} disabled={goal === 0} aria-label="Passo anterior">
              <ChevronLeft size={20} />
            </button>
            <ol className="lp-story-dots" aria-label="Passos da história">
              {STEPS.map(([id, label], i) => (
                <li key={id}>
                  <button type="button" onClick={() => go(i)} aria-current={i === goal ? "step" : undefined} aria-label={`${i + 1}. ${label}`}>
                    <i />
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="lp-story-arrow" onClick={() => go(goal + 1)} disabled={goal === LAST} aria-label="Próximo passo">
              <ChevronRight size={20} />
            </button>
            <span className="lp-story-where">
              Passo <b>{goal + 1}</b> de {STEPS.length}: {STEPS[goal][1]}
            </span>
            <button type="button" className={`lp-story-play${playing ? " on" : ""}`} onClick={play}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? "Pausar" : goal === LAST ? "Ver de novo" : "Rodar tudo"}
            </button>
          </div>
        </div>

        <div className="lp-frame" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}>
          <SceneBoundary>
            <Suspense fallback={<p className="lp-loading">Carregando o silo em 3D…</p>}>
              {near && <SiloScene state={scene} active={active && !part} calm={calm} onPick={setPart} />}
            </Suspense>
          </SceneBoundary>
        </div>
      </div>

      {near && extras && !thumbs.co2 && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <PartThumbs onDone={(shots) => { setThumbs(shots); keepThumbs(shots); }} />
          </Suspense>
        </SceneBoundary>
      )}

      {part && (
        <Suspense fallback={null}>
          <PartViewer part={part} thumbs={thumbs} onPart={setPart} onClose={() => setPart(null)} />
        </Suspense>
      )}
    </section>
  );
};

export default Story;
