import { useRef, useState } from "react";
import { photo, PHOTOS } from "./photos";

/** Metade esquerda do cartão: um aviso curto por vez, com foto e fonte (plano/01 e plano/08). */
const NOTICES = [
  { photo: PHOTOS.sunset, title: "O silo no seu celular", text: "Temperatura do grão, histórico e aviso no WhatsApp quando passa do limite.", source: "AgroMonitor" },
  { photo: PHOTOS.silos, title: "Nunca entre sozinho no silo", text: "Só com o silo parado, em duas pessoas e com uma delas do lado de fora.", source: "NR-31, 31.13.6 e 31.13.7" },
  { photo: PHOTOS.cornHands, title: "Grão seco se conserva melhor", text: "Para armazenar, soja até 13% de umidade e milho em 13% ou menos, a 25 °C.", source: "Embrapa" },
  { photo: PHOTOS.road, title: "Iguale a temperatura da massa", text: "A aeração resfria o grão quente e evita que a umidade migre.", source: "Embrapa" },
  { photo: PHOTOS.cornField, title: "Leia as temperaturas toda semana", text: "Na certificação, as leituras são registradas pelo menos uma vez por semana.", source: "IN MAPA 29/2011" },
];

const Notices = () => {
  const [current, setCurrent] = useState(0);
  /** só baixa a foto que está na tela e a próxima; as que já vieram continuam no lugar */
  const loaded = useRef(new Set<number>());
  loaded.current.add(current).add((current + 1) % NOTICES.length);

  return (
    <section className="auth-show" aria-roledescription="carrossel" aria-label="Avisos para quem armazena grãos">
      <div className="auth-photos">
        {NOTICES.map((n, i) => (
          <img key={n.title} className={i === current ? "open" : undefined} src={loaded.current.has(i) ? photo(n.photo, 1000) : undefined} srcSet={loaded.current.has(i) ? `${photo(n.photo, 600)} 600w, ${photo(n.photo, 1000)} 1000w` : undefined} sizes="(max-width: 899px) 100vw, 480px" decoding="async" alt="" referrerPolicy="no-referrer" />
        ))}
      </div>

      {/* os textos ocupam o mesmo lugar, para a altura não pular */}
      <div className="auth-captions">
        {NOTICES.map((n, i) => (
          <article key={n.title} className={i === current ? "open" : undefined} aria-hidden={i !== current}>
            <h2>{n.title}</h2>
            <p>{n.text}</p>
            <em>Fonte: {n.source}</em>
          </article>
        ))}
      </div>

      <nav aria-label="Escolher aviso">
        {NOTICES.map((n, i) => (
          <button key={n.title} type="button" aria-current={i === current || undefined} aria-label={n.title} onClick={() => setCurrent(i)}>
            {/* o traço enchendo é o relógio: quando termina, vem o próximo aviso */}
            <i>{i === current && <b onAnimationEnd={() => setCurrent((i + 1) % NOTICES.length)} />}</i>
          </button>
        ))}
      </nav>
    </section>
  );
};

export default Notices;
