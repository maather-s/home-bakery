import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import { icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import pin from 'leaflet/dist/images/marker-icon.png';
import retina from 'leaflet/dist/images/marker-icon-2x.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';

const bakeryIcon = icon({
  iconUrl: pin, iconRetinaUrl: retina, shadowUrl: shadow,
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

export default function BakeryMap({ bakeries, registered=[], onOrder, highlight, center, error, setError, setAttempt }) {
  if (!center && !registered.length) {
    return (
      <div className="absolute inset-0 grid place-content-center text-center p-6 text-[#3b2417]" role="status">
        {!navigator.geolocation ? 'Location access requires a supported browser on HTTPS or localhost.'
          : error || 'Finding bakeries near you…'}
        {error && (
          <button type="button" className="mt-3 text-[#b9471f] font-semibold"
            onClick={() => { setError(''); setAttempt(value => value + 1); }}>
            Try again
          </button>
        )}
      </div>
    );
  }

  const position = center ? center.split(',').map(Number) : [registered[0].lat,registered[0].lon];
  const nearest = bakeries[0];
  return (
    <>
      <MapContainer key={center||"registered"} center={position} zoom={13} style={{ position: "absolute", inset: 0 }}>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
        {center&&<CircleMarker center={position} radius={10} pathOptions={{color:'white', fillColor:'#b9471f', fillOpacity:1}}>
          <Popup>Your location</Popup>
        </CircleMarker>}
        {[...registered,...bakeries].map(shop => (
          <Marker key={shop.id} position={[shop.lat, shop.lon]} icon={bakeryIcon}
            alt={shop.name} title={shop.name} zIndexOffset={highlight === shop.id ? 1000 : 0}
            opacity={highlight && highlight !== shop.id ? 0.55 : 1}>
            <Popup>
              <strong>{shop.name}</strong>
              <div>{[shop.street, shop.area, shop.distance].filter(Boolean).join(' · ')}</div>
              <button className="mt-2 rounded-lg bg-[#b9471f] text-white px-3 py-2 cursor-pointer"
                onClick={() => onOrder(shop)}>{shop.registered?"View menu →":"Order details →"}</button>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      {nearest && (
        <button onClick={() => onOrder(nearest)}
          className="absolute bottom-7 left-4 right-4 z-[1000] rounded-xl bg-white p-4 text-left shadow-lg cursor-pointer">
          <span className="text-sm text-[#b9471f]">Nearest bakery · {nearest.distance}</span>
          <strong className="block truncate text-[#3b2417]">{nearest.name}</strong>
          <span className="block truncate text-sm">{[nearest.street, nearest.area].filter(Boolean).join(', ')}</span>
        </button>
      )}
    </>
  );
}

