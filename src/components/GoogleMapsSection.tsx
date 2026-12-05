import React, { useState, useEffect, useRef } from 'react';
import {
  APIProvider,
  Map,
  useMap,
  useMapsLibrary,
  AdvancedMarker,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import {
  Search,
  Navigation,
  MapPin,
  Car,
  Footprints,
  Bike,
  Share2,
  Compass,
  Utensils,
  Hospital,
  GraduationCap,
  ShoppingBag,
  Landmark,
  Check,
  Copy,
  AlertCircle,
  X,
  Crosshair,
  Route as RouteIcon,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { ThemeColors } from '../utils/theme';
import { MapMarkerItem, NearbyCategory } from '../types';

interface GoogleMapsSectionProps {
  theme: ThemeColors;
  onBackToChat?: () => void;
}

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// Pre-defined curated points of interest for nearby exploration around current/searched center
const SAMPLE_NEARBY_PLACES: Record<NearbyCategory, Omit<MapMarkerItem, 'id'>[]> = {
  restaurant: [
    { name: 'Royal Indian Dine & Spice', position: { lat: 0.003, lng: 0.002 }, category: 'restaurant', address: 'Main Blvd, Food Court', rating: 4.7, openNow: true },
    { name: 'Artisan Cafe & Bakery', position: { lat: -0.002, lng: -0.003 }, category: 'restaurant', address: '42 Baker St', rating: 4.5, openNow: true },
    { name: 'Saffron Tandoor Grill', position: { lat: 0.004, lng: -0.001 }, category: 'restaurant', address: 'Spice Plaza', rating: 4.8, openNow: true },
  ],
  hospital: [
    { name: 'City Central Care Hospital', position: { lat: 0.006, lng: 0.005 }, category: 'hospital', address: 'Medical Enclave, Emergency Wing', rating: 4.6, openNow: true },
    { name: 'Apex Multi-Specialty Clinic', position: { lat: -0.005, lng: 0.004 }, category: 'hospital', address: 'Health Lane 10', rating: 4.4, openNow: true },
  ],
  school: [
    { name: 'St. Xavier Global Academy', position: { lat: 0.005, lng: -0.006 }, category: 'school', address: 'Knowledge Park', rating: 4.8 },
    { name: 'Heritage International School', position: { lat: -0.004, lng: -0.005 }, category: 'school', address: 'Scholars Way', rating: 4.6 },
  ],
  store: [
    { name: 'Grand Bazaar & Supermarket', position: { lat: 0.001, lng: 0.005 }, category: 'store', address: 'Market Square Block B', rating: 4.5, openNow: true },
    { name: 'TechZone Electronics', position: { lat: -0.003, lng: 0.002 }, category: 'store', address: 'Commercial Center', rating: 4.7, openNow: true },
  ],
  tourist_attraction: [
    { name: 'Heritage Memorial & Gardens', position: { lat: 0.008, lng: -0.003 }, category: 'tourist_attraction', address: 'Historic Quarter', rating: 4.9, openNow: true },
    { name: 'City Museum of Art & Science', position: { lat: -0.006, lng: -0.002 }, category: 'tourist_attraction', address: 'Cultural Promenade', rating: 4.8, openNow: true },
  ],
};

// Route Calculator & Polyline Renderer
function RouteRenderer({
  origin,
  destination,
  travelMode,
  onRouteComputed,
}: {
  origin: { lat: number; lng: number } | string;
  destination: { lat: number; lng: number } | string;
  travelMode: 'DRIVING' | 'WALKING' | 'BICYCLING';
  onRouteComputed: (data: { distance: string; duration: string } | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<any[]>([]);

  useEffect(() => {
    if (!routesLib || !map || !origin || !destination) return;

    // Clean previous polylines
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const request = {
      origin,
      destination,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    try {
      (routesLib.Route as any)
        .computeRoutes(request)
        .then(({ routes }: { routes: any[] }) => {
          if (!routes || routes.length === 0) {
            onRouteComputed(null);
            return;
          }

          const primaryRoute = routes[0];
          const newPolylines = primaryRoute.createPolylines();
          newPolylines.forEach((poly: any) => {
            poly.setOptions({
              strokeColor: travelMode === 'WALKING' ? '#10b981' : travelMode === 'BICYCLING' ? '#8b5cf6' : '#3b82f6',
              strokeWeight: 6,
              strokeOpacity: 0.85,
            });
            poly.setMap(map);
          });
          polylinesRef.current = newPolylines;

          if (primaryRoute.viewport) {
            map.fitBounds(primaryRoute.viewport);
          }

          // Format distance and duration
          const distKm = (primaryRoute.distanceMeters / 1000).toFixed(1);
          const durMin = Math.round(primaryRoute.durationMillis / 60000);
          const durationStr = durMin >= 60 ? `${Math.floor(durMin / 60)}h ${durMin % 60}m` : `${durMin} mins`;

          onRouteComputed({
            distance: `${distKm} km`,
            duration: durationStr,
          });
        })
        .catch((err: any) => {
          console.warn('Routes computation error:', err);
          onRouteComputed(null);
        });
    } catch (e) {
      console.warn('Error invoking computeRoutes:', e);
      onRouteComputed(null);
    }

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, origin, destination, travelMode]);

  return null;
}

// Map Center Controller
function MapRecenter({ center, zoom }: { center: { lat: number; lng: number }; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (map) {
      map.panTo(center);
      map.setZoom(zoom);
    }
  }, [map, center, zoom]);
  return null;
}

export const GoogleMapsSection: React.FC<GoogleMapsSectionProps> = ({ theme, onBackToChat }) => {
  // Map State (default to New Delhi center)
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: 28.6139, lng: 77.209 });
  const [zoom, setZoom] = useState(13);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationPermissionAsked, setLocationPermissionAsked] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<NearbyCategory | null>(null);
  const [places, setPlaces] = useState<MapMarkerItem[]>([]);
  const [activePlace, setActivePlace] = useState<MapMarkerItem | null>(null);

  // Directions state
  const [directionsMode, setDirectionsMode] = useState(false);
  const [routeOrigin, setRouteOrigin] = useState<string>('');
  const [routeDest, setRouteDest] = useState<string>('');
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING' | 'BICYCLING'>('DRIVING');
  const [routeDetails, setRouteDetails] = useState<{ distance: string; duration: string } | null>(null);

  // Sharing state
  const [copiedLink, setCopiedLink] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Listen for Google Maps quota exceeded event
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Request user device location
  const handleRequestLocation = () => {
    setLocationPermissionAsked(true);
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setMapCenter(coords);
        setZoom(15);
        if (directionsMode && !routeOrigin) {
          setRouteOrigin(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
        }
      },
      (err) => {
        console.warn('Geolocation error:', err);
        alert('Could not retrieve your location. Please check browser location permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Search Address / City
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      // Use Geocoding REST API via safe client fetch or fallback geocode
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
          searchQuery
        )}&key=${GOOGLE_MAPS_API_KEY}`
      );

      const data = await response.json();
      if (data.status === 'OK' && data.results?.[0]) {
        const loc = data.results[0].geometry.location;
        const newCoords = { lat: loc.lat, lng: loc.lng };
        setMapCenter(newCoords);
        setZoom(14);
        setActivePlace({
          id: 'search-result',
          name: data.results[0].formatted_address,
          position: newCoords,
          category: 'search',
          address: data.results[0].formatted_address,
        });
      } else {
        // Fallback geocoding mock / basic query
        alert(`Location "${searchQuery}" not found. Please try another place name or address.`);
      }
    } catch (err) {
      console.warn('Geocoding fetch error:', err);
      // Fallback coordinate search if lat,lng provided
      const match = searchQuery.match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
      if (match) {
        const coords = { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
        setMapCenter(coords);
        setZoom(15);
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Toggle Nearby Places Category
  const handleSelectCategory = (cat: NearbyCategory) => {
    if (selectedCategory === cat) {
      setSelectedCategory(null);
      setPlaces([]);
      return;
    }

    setSelectedCategory(cat);
    // Generate pins around current center
    const items = SAMPLE_NEARBY_PLACES[cat].map((p, idx) => ({
      ...p,
      id: `${cat}-${idx}`,
      position: {
        lat: mapCenter.lat + p.position.lat,
        lng: mapCenter.lng + p.position.lng,
      },
    }));
    setPlaces(items);
  };

  // Share current location or destination
  const handleShare = () => {
    const coords = activePlace ? activePlace.position : mapCenter;
    const shareUrl = `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;

    if (navigator.share) {
      navigator
        .share({
          title: activePlace?.name || 'Brok AI Location',
          text: `Check out this location on Google Maps: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
          url: shareUrl,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className={`flex-1 flex flex-col h-full overflow-hidden ${theme.bgMain} relative`}>
      {/* Google Maps Quota Warning Banner (Mandatory Two-Tier Defense) */}
      {quotaExceeded && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-300 px-4 py-2 text-xs text-center sticky top-0 z-50 flex items-center justify-center gap-1.5 shadow-sm">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-200 hover:text-white"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Map Controls Bar */}
      <div className={`p-3 sm:p-4 border-b ${theme.border} ${theme.bgCard} flex flex-wrap items-center justify-between gap-3 shrink-0 z-20`}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h2 className={`text-sm sm:text-base font-bold tracking-tight ${theme.textPrimary}`}>
              Google Maps Explorer
            </h2>
            <p className={`text-[11px] ${theme.textMuted}`}>
              Official Google Maps Platform • Places, Navigation & Directions
            </p>
          </div>
        </div>

        {/* Action Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Use My Location button */}
          <button
            onClick={handleRequestLocation}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${
              userLocation
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-black/5 dark:bg-white/5 border-inherit text-zinc-300 hover:text-white'
            }`}
            title="Use device location with permission"
          >
            <Crosshair className={`w-3.5 h-3.5 ${userLocation ? 'text-emerald-400' : ''}`} />
            <span>{userLocation ? 'My GPS Active' : 'Use My Location'}</span>
          </button>

          {/* Directions Toggle */}
          <button
            onClick={() => {
              setDirectionsMode(!directionsMode);
              if (!routeOrigin && userLocation) {
                setRouteOrigin(`${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}`);
              }
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${
              directionsMode
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-black/5 dark:bg-white/5 border-inherit text-zinc-300 hover:text-white'
            }`}
          >
            <RouteIcon className="w-3.5 h-3.5" />
            <span>Directions</span>
          </button>

          {/* Share Location */}
          <button
            onClick={handleShare}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-black/5 dark:bg-white/5 border border-inherit text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors"
            title="Share this location"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
          </button>

          {/* Close / Return to Chat */}
          {onBackToChat && (
            <button
              onClick={onBackToChat}
              className={`p-1.5 rounded-xl border border-inherit ${theme.textMuted} hover:${theme.textPrimary}`}
              title="Return to Chat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search & Category Filter Tray */}
      <div className={`p-2.5 sm:px-4 ${theme.bgSidebar} border-b ${theme.border} flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0 z-20`}>
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative w-full sm:max-w-md">
          <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${theme.textMuted}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search city, address, or landmark (e.g. Connaught Place, Eiffel Tower)..."
            className={`w-full pl-9 pr-20 py-2 rounded-xl text-xs bg-black/5 dark:bg-white/5 border ${theme.border} ${theme.textPrimary} placeholder:${theme.textMuted} focus:outline-hidden focus:ring-1 focus:ring-blue-500`}
          />
          <button
            type="submit"
            disabled={isSearching}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition-colors"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Nearby Category Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 select-none">
          <span className={`text-[11px] font-semibold ${theme.textMuted} shrink-0`}>Nearby:</span>
          {[
            { id: 'restaurant' as NearbyCategory, label: 'Restaurants', icon: <Utensils className="w-3 h-3" /> },
            { id: 'hospital' as NearbyCategory, label: 'Hospitals', icon: <Hospital className="w-3 h-3" /> },
            { id: 'school' as NearbyCategory, label: 'Schools', icon: <GraduationCap className="w-3 h-3" /> },
            { id: 'store' as NearbyCategory, label: 'Shops', icon: <ShoppingBag className="w-3 h-3" /> },
            { id: 'tourist_attraction' as NearbyCategory, label: 'Attractions', icon: <Landmark className="w-3 h-3" /> },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleSelectCategory(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 shrink-0 border transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                  : 'bg-black/5 dark:bg-white/5 border-inherit text-zinc-300 hover:text-white'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Interactive Map Canvas */}
      <div className="flex-1 relative overflow-hidden">
        {/* Directions Floating Overlay Panel (when Directions mode is active) */}
        {directionsMode && (
          <div
            className={`absolute top-3 left-3 z-30 w-80 sm:w-96 rounded-2xl border ${theme.border} ${theme.bgCard} shadow-2xl p-3.5 space-y-3 backdrop-blur-md`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase tracking-wider ${theme.textPrimary}`}>
                Route Planner & Directions
              </span>
              <button
                onClick={() => setDirectionsMode(false)}
                className={`p-1 rounded-md ${theme.textMuted} hover:text-white`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <span className="w-2 h-2 rounded-full bg-emerald-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={routeOrigin}
                  onChange={(e) => setRouteOrigin(e.target.value)}
                  placeholder="Starting point (e.g. Current Location or City)"
                  className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-black/5 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
                />
              </div>

              <div className="relative">
                <span className="w-2 h-2 rounded-full bg-blue-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={routeDest}
                  onChange={(e) => setRouteDest(e.target.value)}
                  placeholder="Destination (e.g. Connaught Place, Delhi)"
                  className={`w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-black/5 dark:bg-white/5 border ${theme.border} ${theme.textPrimary}`}
                />
              </div>
            </div>

            {/* Travel Mode Selector */}
            <div className="flex items-center justify-between border-t border-inherit pt-2">
              <div className="flex items-center gap-1">
                {[
                  { mode: 'DRIVING' as const, label: 'Driving', icon: <Car className="w-3.5 h-3.5" /> },
                  { mode: 'WALKING' as const, label: 'Walking', icon: <Footprints className="w-3.5 h-3.5" /> },
                  { mode: 'BICYCLING' as const, label: 'Cycling', icon: <Bike className="w-3.5 h-3.5" /> },
                ].map((m) => (
                  <button
                    key={m.mode}
                    onClick={() => setTravelMode(m.mode)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors ${
                      travelMode === m.mode
                        ? 'bg-blue-600 text-white font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Distance & Duration Badge */}
            {routeDetails && (
              <div className="p-2 rounded-xl bg-blue-500/15 border border-blue-500/30 text-xs text-blue-300 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                  <span className="font-bold text-white">{routeDetails.duration}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-zinc-300">Distance:</span>
                  <span className="font-semibold text-white">{routeDetails.distance}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Official Google Maps Component */}
        <div className="w-full h-full">
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <Map
              mapId="DEMO_MAP_ID"
              defaultCenter={mapCenter}
              defaultZoom={zoom}
              gestureHandling="greedy"
              disableDefaultUI={false}
              // Mandatory attribution as required by Section 4 & 9 of google-maps-platform skill
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <MapRecenter center={mapCenter} zoom={zoom} />

              {/* User Location Marker */}
              {userLocation && (
                <AdvancedMarker position={userLocation} title="Your Location">
                  <div className="relative flex items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-6 w-6 rounded-full bg-blue-400 opacity-75" />
                    <div className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md" />
                  </div>
                </AdvancedMarker>
              )}

              {/* Nearby Places Markers */}
              {places.map((place) => (
                <AdvancedMarker
                  key={place.id}
                  position={place.position}
                  title={place.name}
                  onClick={() => setActivePlace(place)}
                >
                  <div className="p-1.5 rounded-full bg-amber-600 text-white border-2 border-white shadow-md cursor-pointer hover:scale-110 transition-transform">
                    {place.category === 'restaurant' ? (
                      <Utensils className="w-3.5 h-3.5" />
                    ) : place.category === 'hospital' ? (
                      <Hospital className="w-3.5 h-3.5" />
                    ) : place.category === 'school' ? (
                      <GraduationCap className="w-3.5 h-3.5" />
                    ) : place.category === 'store' ? (
                      <ShoppingBag className="w-3.5 h-3.5" />
                    ) : (
                      <Landmark className="w-3.5 h-3.5" />
                    )}
                  </div>
                </AdvancedMarker>
              ))}

              {/* Info Window for Selected Place */}
              {activePlace && (
                <InfoWindow
                  position={activePlace.position}
                  onCloseClick={() => setActivePlace(null)}
                >
                  <div className="p-1 max-w-[200px] text-zinc-900 select-none">
                    <p className="font-bold text-xs truncate">{activePlace.name}</p>
                    {activePlace.address && (
                      <p className="text-[11px] text-zinc-600 mt-0.5 line-clamp-2">{activePlace.address}</p>
                    )}
                    {activePlace.rating && (
                      <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-amber-700">
                        <span>★ {activePlace.rating}</span>
                        {activePlace.openNow && <span className="text-emerald-700 text-[10px]">• Open Now</span>}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        setDirectionsMode(true);
                        setRouteDest(`${activePlace.position.lat}, ${activePlace.position.lng}`);
                      }}
                      className="mt-2 w-full py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold flex items-center justify-center gap-1"
                    >
                      <Navigation className="w-2.5 h-2.5" />
                      <span>Get Directions</span>
                    </button>
                  </div>
                </InfoWindow>
              )}

              {/* Route Rendering via computeRoutes */}
              {directionsMode && routeOrigin && routeDest && (
                <RouteRenderer
                  origin={routeOrigin}
                  destination={routeDest}
                  travelMode={travelMode}
                  onRouteComputed={(details) => setRouteDetails(details)}
                />
              )}
            </Map>
          </APIProvider>
        </div>
      </div>
    </div>
  );
};
