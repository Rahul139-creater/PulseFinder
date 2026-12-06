import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

export const PINCODE_AREAS = {
  '110001': 'Connaught Place, New Delhi',
  '110002': 'ITO / Daryaganj, Delhi',
  '110005': 'Karol Bagh, Delhi',
  '110006': 'Chandni Chowk, Delhi',
  '110007': 'Kamla Nagar / Civil Lines, Delhi',
  '110016': 'Hauz Khas, Delhi',
  '110017': 'Saket, New Delhi',
  '110019': 'Kalkaji / Nehru Place, Delhi',
  '110020': 'Okhla, New Delhi',
  '110023': 'Sarojini Nagar, New Delhi',
  '110024': 'Lajpat Nagar, New Delhi',
  '110025': 'New Friends Colony, Delhi',
  '110029': 'Safdarjung Enclave, Delhi',
  '110032': 'Shahdara, East Delhi',
  '110034': 'Pitampura, North West Delhi',
  '110040': 'Narela, North Delhi',
  '110058': 'Janakpuri, West Delhi',
  '110065': 'East of Kailash, Delhi',
  '110070': 'Vasant Kunj, New Delhi',
  '110075': 'Dwarka, New Delhi',
  '110085': 'Rohini, North West Delhi',
  '110091': 'Mayur Vihar, East Delhi',
  '110092': 'Preet Vihar / Patparganj, Delhi',
};

export function formatPincodeLabel(cleanPin) {
  const area = PINCODE_AREAS[cleanPin];
  return area ? `${area} (${cleanPin})` : `Pincode ${cleanPin}`;
}

const DEFAULT_LOCATION = {
  lat: 28.6139,
  lng: 77.209,
  pincode: '',
  label: 'Delhi (Default)',
  mode: 'default',
};

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [pendingGps, setPendingGps] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [needsLocationPrompt, setNeedsLocationPrompt] = useState(false);

  function detectGPS({ autoApply = false } = {}) {
    if (!navigator.geolocation) {
      setLocError('GPS not supported in this browser. Enter pincode instead.');
      return;
    }
    setLocating(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const gpsObj = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          label: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        };
        if (autoApply) {
          setLocation({
            lat: gpsObj.lat,
            lng: gpsObj.lng,
            pincode: '',
            label: gpsObj.label,
            mode: 'gps',
          });
          setPendingGps(null);
          setNeedsLocationPrompt(false);
          sessionStorage.setItem('pf_loc_prompted', '1');
        } else {
          setPendingGps(gpsObj);
        }
        setLocating(false);
      },
      (err) => {
        setPendingGps(null);
        if (err.code === 1) {
          setLocError('Browser blocked GPS permission. Allow location or enter pincode.');
        } else if (err.code === 2) {
          setLocError('Device/OS location is off. Turn on Location or enter pincode.');
        } else {
          setLocError('GPS timed out. Please enter your 6-digit pincode.');
        }
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  useEffect(() => {
    const alreadyPrompted = sessionStorage.getItem('pf_loc_prompted');
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (status.state === 'granted') {
            detectGPS({ autoApply: true });
          } else if (!alreadyPrompted) {
            setNeedsLocationPrompt(true);
          }
        })
        .catch(() => {
          if (!alreadyPrompted) setNeedsLocationPrompt(true);
        });
    } else if (!alreadyPrompted) {
      setNeedsLocationPrompt(true);
    }
  }, []);

  function applyPendingGPS() {
    if (!pendingGps) return;
    setLocation({
      lat: pendingGps.lat,
      lng: pendingGps.lng,
      pincode: '',
      label: pendingGps.label,
      mode: 'gps',
    });
    setPendingGps(null);
    setLocError('');
    setNeedsLocationPrompt(false);
    sessionStorage.setItem('pf_loc_prompted', '1');
  }

  async function setPincodeLocation(pincode) {
    const clean = String(pincode || '').trim();
    if (!/^\d{6}$/.test(clean)) {
      setLocError('Please enter a valid 6-digit pincode.');
      return false;
    }
    setLocError('');
    setPendingGps(null);
    setNeedsLocationPrompt(false);
    sessionStorage.setItem('pf_loc_prompted', '1');

    setLocation({
      lat: null,
      lng: null,
      pincode: clean,
      label: formatPincodeLabel(clean),
      mode: 'pincode',
    });
    try {
      const { data } = await api.get(`/public/pincode/${clean}`);
      setLocation({
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        pincode: clean,
        label: data.label || formatPincodeLabel(clean),
        mode: 'pincode',
      });
    } catch {
      // keep fallback label if lookup fails
    }
    return true;
  }

  function resetToDelhi() {
    setLocError('');
    setPendingGps(null);
    setLocation(DEFAULT_LOCATION);
    setNeedsLocationPrompt(false);
    sessionStorage.setItem('pf_loc_prompted', '1');
  }

  function dismissLocationPrompt() {
    setNeedsLocationPrompt(false);
    sessionStorage.setItem('pf_loc_prompted', '1');
  }

  return (
    <LocationContext.Provider
      value={{
        location,
        pendingGps,
        locating,
        locError,
        needsLocationPrompt,
        detectGPS,
        applyPendingGPS,
        setPincodeLocation,
        resetToDelhi,
        dismissLocationPrompt,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
