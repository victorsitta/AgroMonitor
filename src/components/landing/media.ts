/** Fotos e vídeos pesados do site: a primeira tela aparece com uma imagem leve e o resto entra depois. */

/** celular em pé baixa a versão recortada e menor; o mesmo corte está no `index.html` */
export const SMALL = "(max-width: 899px) and (orientation: portrait)";

/** o número no nome muda quando o arquivo muda: assim o que está guardado nunca fica velho */
export const HARVEST = { small: "/midia/colheita-celular-1", large: "/midia/colheita-1" };

const CACHE = "videos";

/** quem pediu para economizar dados, ou está em 2G, fica só com a imagem.
    "3g" não conta: o navegador chama assim qualquer internet que demora um pouco a responder, mesmo Wi-Fi bom */
export const canStream = () => {
  const net = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !net?.saveData && !/2g/.test(net?.effectiveType ?? "");
};

/** roda depois que a página terminou de carregar, para não disputar a internet com a primeira tela */
export const afterLoad = (run: () => void, wait = 0) => {
  let timer = 0;
  const start = () => (timer = window.setTimeout(run, wait));
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener("load", start);
  };
};

const SEEN = "agromonitor_site_visto";

/** quem já abriu o site tem quase tudo guardado: o 3D não precisa esperar como na primeira visita */
export const cameBefore = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
};
export const markVisit = () => {
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    // navegador sem memória: toda visita conta como a primeira
  }
};

/** o vídeo já está no aparelho? Então pode tocar na hora, sem esperar a página terminar */
export const hasVideo = async (src: string) => {
  try {
    return Boolean(await (await caches.open(CACHE)).match(src));
  } catch {
    return false;
  }
};

/** o vídeo guardado no aparelho; na primeira visita, baixa e guarda. Sem onde guardar, devolve o endereço normal */
export const cachedVideo = async (src: string): Promise<string> => {
  try {
    const cache = await caches.open(CACHE);
    let res = await cache.match(src);
    if (!res) {
      const fresh = await fetch(src);
      if (!fresh.ok || !fresh.headers.get("content-type")?.startsWith("video/")) return src;
      // aparelho sem espaço: toca do mesmo jeito, só não guarda
      await cache.put(src, fresh.clone()).catch(() => undefined);
      res = fresh;
      // versões antigas dos vídeos saem do aparelho
      const current = [HARVEST.small, HARVEST.large].map((name) => `${name}.mp4`);
      for (const old of await cache.keys()) if (!current.includes(new URL(old.url).pathname)) await cache.delete(old);
    }
    return URL.createObjectURL(await res.blob());
  } catch {
    return src;
  }
};
