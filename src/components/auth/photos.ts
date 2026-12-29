/**
 * Fotos reais do Unsplash (licença de uso livre), carregadas direto do site deles.
 * Para publicar sem depender de fora, salve os arquivos em public/ e troque o endereço aqui.
 */
export const photo = (id: string, width = 640) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;

export const PHOTOS = {
  silos: "1556114846-f753bec8a9f5",
  grainPile: "1773649967971-aee9fc102b59",
  bigSilo: "1774655852740-7cbe1fd4ba02",
  elevator: "1762291323534-b265fc616412",
  cornHands: "1760562232266-296dff797161",
  soybeans: "1758158329346-bed873fb6d9a",
  cornCombine: "1700241767348-3236d0a0435e",
  cornCob: "1762725770586-98b186c25769",
  road: "1634735717992-9359fb05f916",
  sunset: "1677277634346-7311442bcb59",
  cornField: "1692364541402-4aada85a6c4a",
  phone: "1588406801912-611dfc938ee9",
  harvest: "1632723893457-47e3abc47526",
};
