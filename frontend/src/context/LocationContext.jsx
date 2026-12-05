import { createContext, useContext, useState } from 'react';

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

  function detectGPS() {
    if (!navigator.geolocation) {
      setLocError('GPS not supported in this browser. Enter pincode instead.');
      return;
    }
    setLocating(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPendingGps({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          label: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        });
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
  }

  function setPincodeLocation(pincode) {
    const clean = String(pincode || '').trim();
    if (!/^\d{6}$/.test(clean)) {
      setLocError('Please enter a valid 6-digit pincode.');
      return false;
    }
    setLocError('');
    setPendingGps(null);
    setLocation({
      lat: null,
      lng: null,
      pincode: clean,
      label: `Pincode ${clean}`,
      mode: 'pincode',
    });
    return true;
  }

  function resetToDelhi() {
    setLocError('');
    setPendingGps(null);
    setLocation(DEFAULT_LOCATION);
  }

  return (
    <LocationContext.Provider
      value={{
        location,
        pendingGps,
        locating,
        locError,
        detectGPS,
        applyPendingGPS,
        setPincodeLocation,
        resetToDelhi,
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
