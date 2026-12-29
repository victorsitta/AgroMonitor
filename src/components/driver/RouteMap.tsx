/**
 * O mapa da Expedição: fazenda, destinos e cada caminhão com o trajeto que já fez.
 * OpenStreetMap pelo Leaflet; o ícone padrão do Leaflet precisa apontar para os PNGs do pacote.
 */
import { useEffect, useMemo, type ReactNode } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { DEST_COLOR, FARM_COLOR } from "./links";

const DefaultIcon = L.icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41] });
L.Marker.prototype.options.icon = DefaultIcon;

/** marcador redondo com uma cor e um ícone simples (casa, ponto, caminhão) */
function dot(color: string, kind: "farm" | "dest" | "truck", size = 28) {
  const inner =
    kind === "farm"
      ? `<path d="M4 11 12 4l8 7v9H4z" fill="none" stroke="white" stroke-width="2.2" stroke-linejoin="round"/>`
      : kind === "dest"
        ? `<circle cx="12" cy="12" r="4" fill="white"/>`
        : `<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="17" r="1.8" fill="white"/><circle cx="17" cy="17" r="1.8" fill="white"/>`;
  const html = `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);display:grid;place-items:center"><svg viewBox="0 0 24 24" width="${size - 10}" height="${size - 10}">${inner}</svg></div>`;
  return L.divIcon({ html, className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] });
}

export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  name: string;
}

export interface TruckMark {
  loadId: string;
  lat: number;
  lon: number;
  color: string;
  /** trajeto já percorrido */
  path: [number, number][];
  popup: ReactNode;
}

interface Props {
  farm: MapPoint;
  destinations: MapPoint[];
  trucks: TruckMark[];
  /** carga a centralizar (muda → o mapa voa até ela) */
  focusId?: string;
  className?: string;
}

const Fit = ({ points }: { points: [number, number][] }) => {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join(";");
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) map.setView(points[0], 11);
    else map.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 12 });
    // só quando o conjunto de pontos muda (não a cada posição nova)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
};

const Focus = ({ truck }: { truck?: TruckMark }) => {
  const map = useMap();
  useEffect(() => {
    if (truck) map.flyTo([truck.lat, truck.lon], Math.max(map.getZoom(), 11), { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [truck?.loadId]);
  return null;
};

const RouteMap = ({ farm, destinations, trucks, focusId, className }: Props) => {
  const farmIcon = useMemo(() => dot(FARM_COLOR, "farm", 30), []);
  const destIcon = useMemo(() => dot(DEST_COLOR, "dest", 24), []);
  const fitPoints = useMemo<[number, number][]>(() => [[farm.lat, farm.lon], ...destinations.map((d): [number, number] => [d.lat, d.lon]), ...trucks.map((t): [number, number] => [t.lat, t.lon])], [farm, destinations, trucks]);
  const focused = trucks.find((t) => t.loadId === focusId);

  return (
    <MapContainer center={[farm.lat, farm.lon]} zoom={9} scrollWheelZoom={false} className={className} style={{ height: "100%", width: "100%" }} attributionControl>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[farm.lat, farm.lon]} icon={farmIcon}>
        <Popup>
          <b>{farm.name}</b>
          <br />
          Fazenda
        </Popup>
      </Marker>
      {destinations.map((d) => (
        <Marker key={d.id} position={[d.lat, d.lon]} icon={destIcon}>
          <Popup>
            <b>{d.name}</b>
            <br />
            Destino
          </Popup>
        </Marker>
      ))}
      {trucks.map((t) => (
        <Polyline key={`p-${t.loadId}`} positions={t.path} pathOptions={{ color: t.color, weight: 3, opacity: 0.8 }} />
      ))}
      {trucks.map((t) => (
        <Marker key={t.loadId} position={[t.lat, t.lon]} icon={dot(t.color, "truck", t.loadId === focusId ? 34 : 28)} zIndexOffset={t.loadId === focusId ? 1000 : 0}>
          <Popup>{t.popup}</Popup>
        </Marker>
      ))}
      <Fit points={fitPoints} />
      <Focus truck={focused} />
    </MapContainer>
  );
};

export default RouteMap;
