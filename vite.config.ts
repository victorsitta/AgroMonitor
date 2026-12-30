import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

/** verde do tema da plataforma (hsl 148 58% 30%) */
const THEME_COLOR = "#207a4a";

/**
 * O service worker gerado pelo Workbox não aceita código próprio, então este pedaço entra por
 * `importScripts`: ao tocar numa notificação, abre (ou traz para a frente) a tela do aviso.
 */
const SW_NOTIFY = `self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/dashboard/alerts";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) {
          if ("navigate" in client) client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
`;

const swNotifyClick = (): Plugin => ({
  name: "agromonitor-sw-notify",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "sw-notify.js", source: SW_NOTIFY });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    swNotifyClick(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icons/*.png", "robots.txt"],
      manifest: {
        id: "/dashboard",
        name: "AgroMonitor",
        short_name: "AgroMonitor",
        description: "Temperatura, umidade e avisos dos seus silos, no celular e no computador.",
        lang: "pt-BR",
        theme_color: THEME_COLOR,
        background_color: "#f5f7f9",
        display: "standalone",
        start_url: "/dashboard",
        scope: "/",
        categories: ["productivity", "business"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Alertas", short_name: "Alertas", url: "/dashboard/alerts", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Estoque", short_name: "Estoque", url: "/dashboard/stock", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
        ],
      },
      workbox: {
        // tudo que o build gera fica guardado no aparelho; vídeos e fotos da landing ficam de fora
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        globIgnores: ["sw-notify.js"],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        importScripts: ["sw-notify.js"],
        navigateFallback: null,
        // sem isto, "/" sairia sempre do que está guardado e quem já entrou na plataforma veria o site antigo
        directoryIndex: null,
        runtimeCaching: [
          // chamadas ao banco nunca ficam em cache: leitura velha parecendo nova é pior que erro
          { urlPattern: ({ url }) => /\/(rest|auth|functions|realtime|storage)\/v\d+\//.test(url.pathname), handler: "NetworkOnly" },
          // navegação: tenta a rede, cai no que tem salvo; sem nada salvo, usa o index do precache
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "paginas", networkTimeoutSeconds: 4, precacheFallback: { fallbackURL: "/index.html" } },
          },
          // fotos do site e do login: baixou uma vez, fica no aparelho (o vídeo da abertura se guarda sozinho, em landing/media.ts)
          {
            urlPattern: ({ url, request }) => request.destination === "image" && (url.hostname === "images.unsplash.com" || url.pathname.startsWith("/midia/")),
            handler: "CacheFirst",
            options: { cacheName: "fotos", expiration: { maxEntries: 40, maxAgeSeconds: 30 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } },
          },
          { urlPattern: /^https:\/\/fonts\.googleapis\.com\//, handler: "StaleWhileRevalidate", options: { cacheName: "fontes-css" } },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\//,
            handler: "CacheFirst",
            options: { cacheName: "fontes", expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
