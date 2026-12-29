import { fmtDateTime } from "@/lib/dates";

/** só aparece no papel: de quem é, de quando é e quando foi gerado */
const PrintHeader = ({ farm, city, period, now }: { farm: string; city: string; period: string; now: number }) => (
  <div className="hidden border-b-2 border-black pb-1 text-xs print:flex print:items-baseline print:justify-between">
    <span>
      <b>{farm}</b> · {city} · {period}
    </span>
    <span>Gerado em {fmtDateTime(now)} · AgroMonitor · dados de exemplo</span>
  </div>
);

export default PrintHeader;
