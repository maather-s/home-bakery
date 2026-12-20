import BakeryMap from './Map';
import LiveOrder from './LiveOrder';
import React, { useEffect, useState } from 'react';

import { nearbyBakeries, radiusKm } from '../nearbyBakeries.js';

export default function Home({ onSignOut, userName, user }) {
  const [ordering,setOrdering]=useState(null);
  const [selectedArea, setSelectedArea] = useState('All areas');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlight,setHighlight]=useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [center, setCenter] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!navigator.geolocation) return;
    let active = true;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (active) setCenter(`${coords.latitude},${coords.longitude}`);
      },
      ({ code }) => {
        if (active) setError(code === 1
          ? 'Allow location access in your browser to see nearby bakeries.'
          : 'Could not find your location. Check your location settings.');
      },
      { timeout: 15000, maximumAge: 60000, enableHighAccuracy: true }
    );
    return () => { active = false; };
  }, [attempt]);

  const [bakeries, setBakeries] = useState([]);
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!center) return;
    const controller = new AbortController();
    nearbyBakeries(center, controller.signal).then(results => {
      if (controller.signal.aborted) return;
      setBakeries(results);
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('failed');
    });
    return () => controller.abort();
  }, [center, retry]);

  const areas = ['All areas', ...new Set(bakeries.map(shop => shop.area).filter(Boolean))];
  // Filter bakeries
  const filteredBakeries = bakeries.filter((bakery) => {
    const matchesArea =
      selectedArea === 'All areas' || bakery.area.toLowerCase() === selectedArea.toLowerCase();
    const matchesSearch =
      bakery.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (bakery.area + " " + bakery.street).toLowerCase().includes(searchQuery.toLowerCase());
    return matchesArea && matchesSearch;
  });

  return (
    <div className="bg-[#fff7ee] flex flex-col min-h-screen w-full font-['Inter',sans-serif] relative" data-name="Home – All areas">
      {ordering && <LiveOrder bakery={ordering} onClose={()=>setOrdering(null)}/>}
      {/* 1. Header / Navigation Bar */}
      <header className="bg-white border-b border-[#eadccb] h-[72px] flex items-center justify-between gap-3 px-3 sm:px-10 shrink-0 sticky top-0 z-30 shadow-xs">
        {/* Brand Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xl">🧁</span>
          <span className="font-bold text-[#3b2417] text-[20px] hidden sm:block tracking-tight">Home Bakery</span>
        </div>

        {/* Search Bar */}
        <div className="bg-[#f7ebdd] flex items-center gap-2.5 h-[44px] px-4 rounded-[22px] min-w-0 w-full max-w-[520px] border border-transparent focus-within:border-[#b9471f]/30 transition-all">
          <span className="text-[#3b2417] text-[15px] select-none">🔍</span>
          <input
            type="text"
            placeholder="Search by area or bakery name…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-w-0 w-full bg-transparent border-none outline-none text-[#3b2417] placeholder:text-[#8a7568] text-[14px]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-[#8a7568] hover:text-[#3b2417] cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* User Profile / Account */}
        <div className="relative flex items-center justify-end gap-3 shrink-0">
          <span className="font-medium text-[#3b2417] text-[14px] hidden sm:inline truncate max-w-36">
            {user?'Hi, '+userName:'Guest'}
          </span>
          {!user && <a className="font-semibold text-[#b9471f] whitespace-nowrap" href="#login">Log in</a>}
          {user && <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="bg-[#b9471f] hover:bg-[#a03c18] text-white font-bold text-[16px] w-[40px] h-[40px] rounded-full flex items-center justify-center cursor-pointer transition-colors shadow-xs"
            aria-label="User menu"
          >
            {userName.charAt(0)}
          </button>}

          {/* Profile Dropdown Menu */}
          {showProfileMenu && (
            <div className="absolute right-0 top-12 bg-white border border-[#eadccb] rounded-xl shadow-lg p-2 w-44 flex flex-col gap-1 z-50">
              <div className="px-3 py-2 border-b border-[#f0e4d7] text-xs">
                <p className="font-semibold text-[#3b2417]">{userName}</p>
                <p className="text-[#8a7568]">{user?.admin?'Administrator':user?'Customer account':'Guest'}</p>
              </div>
              {user && <><a className="p-2" href="#profile">My profile</a><a className="p-2" href="#orders">{user.admin?'Manage orders':'My orders'}</a></>}
              <button onClick={() => {
                  setShowProfileMenu(false);
                  onSignOut();
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                {user?'Sign out':'Log in'}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* 2. Main Body: Split List & Map View */}
      <div className="flex flex-col lg:flex-row flex-1 w-full overflow-hidden">
        {/* Left List Panel */}
        <div className="bg-[#fff7ee] w-full lg:w-[440px] xl:w-[520px] shrink-0 p-6 flex flex-col gap-[14px] overflow-y-auto lg:h-[calc(100vh-72px)] border-r border-[#eadccb]">
          <h2 className="font-bold text-[#3b2417] text-[24px] tracking-tight">
            Home bakeries near you
          </h2>

          {/* Region Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto shrink-0 pb-1" data-name="region-chips">
            {areas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setSelectedArea(area)}
                className={`px-4 py-2 rounded-full text-[14px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                  selectedArea === area
                    ? 'bg-[#b9471f] text-white shadow-xs'
                    : 'bg-white border border-[#eadccb] text-[#3b2417] hover:bg-[#faf5ee]'
                }`}
              >
                {area}
              </button>
            ))}
          </div>

          {status === 'ready' && <>
          <p className="font-normal text-[#8a7568] text-[13px]">
            {filteredBakeries.length} {filteredBakeries.length === 1 ? 'bakery' : 'bakeries'} in {selectedArea} · <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
          </p>

          {/* Bakery Cards List */}
          <div className="flex flex-col gap-3">
            {filteredBakeries.map((bakery) => {
              const isSelected = highlight===bakery.id;
              return (
                <button type="button" key={bakery.id} onClick={()=>setOrdering(bakery)}
                  onMouseEnter={()=>setHighlight(bakery.id)}
                  onMouseLeave={()=>setHighlight(null)}
                  className={`text-left bg-white border transition-all rounded-[16px] p-3 flex items-center gap-[14px] cursor-pointer shadow-xs ${
                    isSelected
                      ? 'border-[#b9471f] ring-2 ring-[#b9471f]/20 bg-[#fffdfb]'
                      : 'border-[#eadccb] hover:border-[#b9471f]/50 hover:bg-[#fffdfa]'
                  }`}
                  data-name={`BakeryCard/${bakery.name}`}
                >
                  {/* Thumbnail / Emoji */}
                  <div
                    style={{ backgroundColor: '#f6d9b8' }}
                    className="w-[84px] h-[84px] rounded-[12px] flex items-center justify-center shrink-0 text-[36px] select-none"
                  >
                    🥐
                  </div>

                  {/* Info Details */}
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <h3 className="font-semibold text-[#3b2417] text-[16px] truncate">
                      {bakery.name}
                    </h3>
                    <p className="font-normal text-[#8a7568] text-[13px] truncate">
                      📍 {[bakery.area, bakery.distance].filter(Boolean).join(' · ')}
                    </p>
                    <p className="font-medium text-[#3b2417] text-[13px]">
                      {bakery.street && bakery.street+' · '}<span className="text-[#b9471f]">Order details →</span>
                    </p>
                  </div>
                </button>
              );
            })}

            {filteredBakeries.length === 0 && (
              <div className="p-8 text-center text-[#8a7568] bg-white border border-[#eadccb] rounded-2xl">
                {bakeries.length ? 'No bakeries found matching your search.' : `No bakeries found within ${radiusKm} km.`}
              </div>
            )}
          </div>
          </>}
          {status !== 'ready' && (
            <div role="status" className="text-[#8a7568] text-sm">
              {status === 'failed' ? 'Nearby bakeries are temporarily unavailable.'
                : !navigator.geolocation ? 'Location access is unavailable.'
                : error || 'Finding bakeries near you…'}
              {status === 'failed' && (
                <button className="ml-2 font-semibold text-[#b9471f]" onClick={() => {
                  setStatus('loading');
                  setRetry(value => value + 1);
                }}>Try again</button>
              )}
            </div>
          )}
        </div>

        {/* Right Map Canvas Panel */}
        <div className="bg-[#e6efdf] isolate flex-1 relative min-h-[500px] min-w-0 lg:min-h-[calc(100vh-72px)] overflow-auto lg:h-[calc(100vh-72px)]" data-name="map">
          <BakeryMap bakeries={filteredBakeries} onOrder={setOrdering} highlight={highlight} center={center} error={error} setError={setError} setAttempt={setAttempt} />
        </div>
      </div>
    </div>
  );
}


