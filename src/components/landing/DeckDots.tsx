import { useEffect, useState, type RefObject } from "react";

/** no celular, uma lista vira cartões que passam para o lado; estes pontos dizem em qual a pessoa está e levam até os outros */
const DeckDots = ({ deck, labels }: { deck: RefObject<HTMLElement>; labels: string[] }) => {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    const onScroll = () => {
      const end = el.scrollWidth - el.clientWidth;
      if (end > 0) setAt(Math.round((el.scrollLeft / end) * (labels.length - 1)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [deck, labels.length]);

  const show = (i: number) => {
    const el = deck.current;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el?.scrollTo({ left: ((el.scrollWidth - el.clientWidth) * i) / (labels.length - 1), behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div className="lp-deck-dots lp-only-phone" role="group" aria-label="Cartões">
      {labels.map((label, i) => (
        <button key={label} type="button" onClick={() => show(i)} aria-label={`${i + 1}. ${label}`} aria-current={at === i ? "step" : undefined}>
          <i />
        </button>
      ))}
    </div>
  );
};

export default DeckDots;
