export const radiusKm = 20;

export function bakeryList(elements, latitude, longitude) {
  const rad = Math.PI / 180;
  return elements.flatMap(place => {
    const { lat, lon } = place.center ?? place;
    const tags = place.tags ?? {};
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const a = Math.sin((lat - latitude) * rad / 2) ** 2
      + Math.cos(latitude * rad) * Math.cos(lat * rad)
      * Math.sin((lon - longitude) * rad / 2) ** 2;
    const km = 12742 * Math.asin(Math.sqrt(a));
    if (km > radiusKm) return [];
    return [{
      id: place.type + place.id, lat, lon,
      name: tags['name:en'] || tags.name || tags.brand || 'Bakery',
      area: tags['addr:suburb'] || tags['addr:district'] || tags['addr:city'] || '',
      street: tags['addr:street'] || '',
      km,
      distance: km < 1 ? Math.round(km * 1000) + ' m away' : km.toFixed(1) + ' km away',
      url: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat + ',' + lon)
    }];
  }).sort((a, b) => a.km - b.km);
}

export async function nearbyBakeries(center, signal) {
  const [lat, lon] = center.split(',').map(Number);
  // Share only an approximate center. Filter the wider search locally.
  const query = `[out:json][timeout:15];nwr["shop"="bakery"](around:${(radiusKm + 1) * 1000},${lat.toFixed(2)},${lon.toFixed(2)});out center;`;
  for (const host of ['overpass-api.de', 'maps.mail.ru/osm/tools/overpass']) {
    try {
      const response = await fetch(`https://${host}/api/interpreter?data=${encodeURIComponent(query)}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
        headers: { Accept: 'application/json' },
        referrerPolicy: 'no-referrer'
      });
      if (!response.ok) continue;
      const data = await response.json();
      if (!data.remark && Array.isArray(data.elements)) return bakeryList(data.elements, lat, lon);
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  throw new Error('Nearby bakeries are temporarily unavailable.');
}

