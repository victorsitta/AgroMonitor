import { useEffect, useState } from "react";

const format = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}°`;

/** a temperatura sobe até o valor quando o cartão aparece */
const CountUp = ({ value, run, wait = 0 }: { value: number; run: boolean; wait?: number }) => {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!run || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now() + wait;
    const tick = (now: number) => {
      const t = Math.min(Math.max((now - start) / 900, 0), 1);
      setShown(18 + (value - 18) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, value, wait]);
  return <>{format(shown)}</>;
};

export default CountUp;
