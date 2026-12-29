import { useEffect } from "react";

const SCREENS = "#inicio, .lp-scene";
/** quanto da tela precisa andar para valer como "quero ir para a próxima" */
const INTENT = 0.06;

/** para onde a página deve ir quando a rolagem para em `y`; null se já está bem ali */
export const settleTarget = (tops: number[], max: number, view: number, y: number, down: boolean): number | null => {
  for (let i = 0; i < tops.length; i++) {
    const next = tops[i + 1] ?? max + view;
    if (y >= next - 1) continue;
    // seção mais alta que a tela: dentro dela a rolagem é livre, até a beirada de baixo aparecer
    const from = Math.max(tops[i], next - view);
    if (y <= from + 1) return null;
    const moved = (down ? y - from : next - y) / (next - from);
    const target = moved > INTENT === down ? next : from;
    return Math.min(target, max);
  }
  return null;
};

/** quando a pessoa para de rolar entre duas telas, a página termina de encaixar na direção em que ela ia */
export const useSettle = () => {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let last = window.scrollY;
    let down = true;
    let byHand = false;
    let touching = false;

    const settle = () => {
      // links do menu e a barra de rolagem vão aonde a pessoa mandou; digitando no formulário, nada se mexe
      if (!byHand || touching || document.activeElement?.matches("input, textarea, select")) return;
      byHand = false;
      const y = window.scrollY;
      const tops = Array.from(document.querySelectorAll(SCREENS), (el) => el.getBoundingClientRect().top + y);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const target = settleTarget(tops, max, window.innerHeight, y, down);
      if (target !== null && Math.abs(target - y) > 1) window.scrollTo({ top: target, behavior: "smooth" });
    };
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 160);
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== last) down = y > last;
      last = y;
      wait();
    };
    const hand = () => { byHand = true; };
    const key = (e: KeyboardEvent) => { if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(e.key)) byHand = true; };
    const click = () => { byHand = false; };
    const touchStart = () => { touching = true; };
    const touchMove = () => { byHand = true; };
    const touchEnd = () => { touching = false; wait(); };

    const on = { passive: true } as const;
    window.addEventListener("scroll", onScroll, on);
    window.addEventListener("wheel", hand, on);
    window.addEventListener("keydown", key);
    window.addEventListener("click", click);
    window.addEventListener("touchstart", touchStart, on);
    window.addEventListener("touchmove", touchMove, on);
    window.addEventListener("touchend", touchEnd, on);
    window.addEventListener("touchcancel", touchEnd, on);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", hand);
      window.removeEventListener("keydown", key);
      window.removeEventListener("click", click);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
    };
  }, []);
};
