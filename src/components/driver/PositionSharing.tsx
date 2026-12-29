/**
 * "Minha posição": enquanto a página do motorista está aberta, manda onde o caminhão está
 * a cada ~30 s ou 200 m. Só a fazenda vê, e só para acompanhar a entrega.
 */
import { useEffect, useRef, useState } from "react";
import { LocateFixed, LocateOff, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { haversineKm } from "@/lib/driverStore";
import { cn } from "@/lib/utils";
import { agoText } from "./links";

export interface Fix {
  lat: number;
  lon: number;
  speed?: number;
  accuracy?: number;
  at: number;
}

interface Props {
  /** chave para lembrar que estava ligado (recarregou a página) */
  storageKey: string;
  disabled?: boolean;
  onFix?: (fix: Fix) => void;
  onSend: (fix: Fix) => Promise<void> | void;
}

type Status = "off" | "asking" | "on" | "denied" | "unavailable" | "error";

export const SEND_EVERY_MS = 30_000;
export const SEND_EVERY_M = 200;

/** manda de novo? passou o tempo ou andou o bastante desde a última enviada */
export function shouldSend(last: Fix | undefined, next: Fix, everyMs = SEND_EVERY_MS, everyM = SEND_EVERY_M) {
  if (!last) return true;
  if (next.at - last.at >= everyMs) return true;
  return haversineKm(last.lat, last.lon, next.lat, next.lon) * 1000 >= everyM;
}

const MESSAGE: Record<Status, string> = {
  off: "Ligue para a fazenda ver o caminhão no mapa.",
  asking: "Pedindo permissão ao celular…",
  on: "Enviando enquanto esta página estiver aberta.",
  denied: "O celular bloqueou a localização. Libere nas configurações do navegador e toque de novo.",
  unavailable: "Este aparelho não informa a localização.",
  error: "Não deu para pegar a posição agora. Vamos tentar de novo sozinhos.",
};

const PositionSharing = ({ storageKey, disabled, onFix, onSend }: Props) => {
  const [status, setStatus] = useState<Status>("off");
  const [lastSent, setLastSent] = useState<Fix | undefined>();
  const [, setTick] = useState(0);
  const watchId = useRef<number | null>(null);
  const lastSentRef = useRef<Fix | undefined>();
  const sending = useRef(false);

  // relógio de 10 s para o "enviada há X"
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 10_000);
    return () => clearInterval(id);
  }, []);

  const stop = () => {
    if (watchId.current !== null && typeof navigator !== "undefined" && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    sessionStorage.removeItem(storageKey);
    setStatus("off");
  };

  const start = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      return;
    }
    setStatus("asking");
    sessionStorage.setItem(storageKey, "1");
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const fix: Fix = { lat: p.coords.latitude, lon: p.coords.longitude, speed: p.coords.speed !== null && p.coords.speed >= 0 ? Math.round(p.coords.speed * 3.6) : undefined, accuracy: p.coords.accuracy ? Math.round(p.coords.accuracy) : undefined, at: Date.now() };
        setStatus("on");
        onFix?.(fix);
        if (sending.current || !shouldSend(lastSentRef.current, fix)) return;
        sending.current = true;
        Promise.resolve(onSend(fix))
          .then(() => {
            lastSentRef.current = fix;
            setLastSent(fix);
          })
          .catch(() => setStatus("error"))
          .finally(() => {
            sending.current = false;
          });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          sessionStorage.removeItem(storageKey);
          setStatus("denied");
          watchId.current = null;
        } else setStatus("error");
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  };

  // estava ligado antes de recarregar: liga de novo
  useEffect(() => {
    if (!disabled && sessionStorage.getItem(storageKey)) start();
    return () => {
      if (watchId.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchId.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const on = status === "on" || status === "asking";
  const now = Date.now();

  return (
    <div className="space-y-2 p-3">
      <Button type="button" variant={on ? "outline" : "default"} size="lg" className={cn("h-14 w-full text-base font-semibold [&_svg]:size-5", on && "border-primary/40")} disabled={disabled || status === "unavailable"} onClick={on ? stop : start} aria-pressed={on}>
        {on ? <LocateOff aria-hidden /> : <LocateFixed aria-hidden />}
        {on ? "Parar de compartilhar" : "Compartilhar minha posição"}
      </Button>
      <p className={cn("text-sm", status === "denied" || status === "error" ? "font-medium text-[#6b4a00] dark:text-[#fcd270]" : "text-muted-foreground")} role="status">
        {disabled ? "A carga já foi entregue: não precisa mais compartilhar." : MESSAGE[status]}
      </p>
      {lastSent && (
        <p className="flex items-center gap-1.5 text-base tabular-nums">
          <MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          Posição enviada <b>{agoText(lastSent.at, now)}</b>
          {lastSent.speed !== undefined && lastSent.speed > 0 && <span className="text-muted-foreground"> · {lastSent.speed} km/h</span>}
        </p>
      )}
      <p className="text-xs leading-snug text-muted-foreground">A fazenda usa sua posição só para acompanhar esta entrega. Ela para de ser enviada quando você fecha a página.</p>
    </div>
  );
};

export default PositionSharing;
