import { useState } from "react";
import { AlertTriangle, CheckCircle2, Droplets, Radio, Thermometer } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const LIMIT = 28;
const CABLES = 5;
const LEVELS = 6;
const DAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

interface Silo { id: string; grain: string; humidity: number; base: number; week: number[] }

/** dados de exemplo, só para mostrar como a tela funciona */
const SILOS: Silo[] = [
  { id: "A", grain: "Soja", humidity: 12.4, base: 22.4, week: [22.6, 22.8, 22.7, 22.9, 23.0, 23.0, 23.1] },
  { id: "B", grain: "Milho", humidity: 13.1, base: 22.1, week: [22.4, 22.3, 22.6, 22.5, 22.7, 22.8, 22.8] },
  { id: "C", grain: "Milho", humidity: 13.4, base: 24.2, week: [24.3, 24.6, 24.5, 24.8, 24.7, 25.0, 25.0] },
  { id: "D", grain: "Soja", humidity: 15.8, base: 23.6, week: [24.1, 25.0, 26.2, 27.4, 29.1, 30.6, 32.1] },
];

const reading = (silo: Silo, cable: number, level: number) => {
  const max = silo.week[silo.week.length - 1];
  if (silo.id === "D" && cable === 3 && level === 2) return max;
  const near = silo.id === "D" ? Math.max(0, 1 - Math.hypot(cable - 3, level - 2) / 2.4) * (max - silo.base - 1.2) : 0;
  const jitter = (((cable * 7 + level * 13) % 9) / 8) * (max - silo.base);
  return Math.round((silo.base + near + (silo.id === "D" ? 0.4 : jitter)) * 10) / 10;
};

const color = (t: number) => (t >= LIMIT ? "#e5482d" : t >= 26 ? "#e99a2b" : t >= 24 ? "#8fbf3f" : "#1fa971");
const br = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const Platform = () => {
  const [id, setId] = useState("D");
  const [point, setPoint] = useState<[number, number]>([3, 2]);
  const silo = SILOS.find((s) => s.id === id)!;
  const max = silo.week[silo.week.length - 1];
  const hot = max >= LIMIT;
  const selected = reading(silo, point[0], point[1]);

  return (
    <section className="lp-section" id="plataforma">
      <div className="lp-wrap">
        <p className="lp-eyebrow">A plataforma</p>
        <h2>Veja como funciona na prática</h2>
        <p className="lp-sub">Escolha um silo e toque em um sensor. Os números abaixo são de exemplo.</p>

        <div className="lp-app">
          <div className="lp-app-bar">
            <div className="lp-silos" role="group" aria-label="Escolher silo">
              {SILOS.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === id} onClick={() => setId(s.id)}>
                  <i style={{ background: color(s.week[6]) }} />
                  Silo {s.id}
                </button>
              ))}
            </div>
            <span className="lp-demo">Dados de exemplo</span>
          </div>

          <div className="lp-metrics">
            <div className={hot ? "hot" : ""}><Thermometer size={18} /><span>Ponto mais quente</span><b>{br(max)}°</b></div>
            <div><Droplets size={18} /><span>Umidade</span><b>{br(silo.humidity)}%</b></div>
            <div><Radio size={18} /><span>Sensores enviando</span><b>{CABLES * LEVELS}/{CABLES * LEVELS}</b></div>
            <div>{hot ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}<span>Situação · {silo.grain}</span><b>{hot ? "Atenção" : "Normal"}</b></div>
          </div>

          <div className="lp-grid">
            <div className="lp-card">
              <h3>Mapa de temperatura por altura</h3>
              <div className="lp-heat" style={{ gridTemplateColumns: `repeat(${CABLES}, 1fr)` }}>
                {Array.from({ length: LEVELS }, (_, row) =>
                  Array.from({ length: CABLES }, (_, cable) => {
                    const level = LEVELS - 1 - row;
                    const t = reading(silo, cable, level);
                    return (
                      <button
                        key={`${cable}-${level}`}
                        type="button"
                        style={{ background: color(t) }}
                        aria-pressed={point[0] === cable && point[1] === level}
                        aria-label={`Cabo ${cable + 1}, altura ${level + 1}: ${br(t)} graus`}
                        onClick={() => setPoint([cable, level])}
                      >
                        {br(t)}
                      </button>
                    );
                  }),
                )}
              </div>
              <p className="lp-small" aria-live="polite">
                Cabo {point[0] + 1}, altura {point[1] + 1}: <b>{br(selected)}°</b>
              </p>
            </div>

            <div className="lp-card">
              <h3>Ponto mais quente nos últimos 7 dias</h3>
              <div className="lp-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={silo.week.map((t, i) => ({ day: DAYS[i], t }))} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
                    <defs>
                      <linearGradient id="lp-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor={color(max)} stopOpacity={0.45} />
                        <stop offset="1" stopColor={color(max)} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#10342414" vertical={false} />
                    <XAxis dataKey="day" stroke="#5f766a" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis domain={[20, 34]} stroke="#5f766a" fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(v: number) => [`${br(v)}°`, "Temperatura"]} contentStyle={{ background: "#fff", border: "1px solid #10342422", borderRadius: 10 }} />
                    <ReferenceLine y={LIMIT} stroke="#e5482d" strokeDasharray="5 5" label={{ value: `limite ${LIMIT}°`, fill: "#c8381f", fontSize: 11, position: "insideTopLeft" }} />
                    <Area type="monotone" dataKey="t" stroke={color(max)} strokeWidth={2.5} fill="url(#lp-fill)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className={`lp-alert ${hot ? "hot" : ""}`}>
                {hot ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                <p>
                  {hot ? (
                    <>
                      <b>Silo {silo.id} passou do limite.</b> A temperatura vem subindo há dias no cabo 4. Vale conferir o ponto e avaliar a aeração com o seu responsável técnico.
                    </>
                  ) : (
                    <>
                      <b>Silo {silo.id} dentro do esperado.</b> Nenhuma ação necessária agora.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
        <p className="lp-small">Em breve: aviso direto no celular e leitura de CO₂.</p>
      </div>
    </section>
  );
};

export default Platform;
