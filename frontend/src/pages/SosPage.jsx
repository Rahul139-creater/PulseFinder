import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, PhoneCall, RefreshCw, Ambulance } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLocationContext } from '../context/LocationContext';
import { triggerSos } from '../services/publicApi';
import api from '../services/api';
import HospitalCard from '../components/HospitalCard';
import { Button } from '@/components/ui';

const SOS_TYPES = [
  { key: '', labelKey: 'any_emergency' },
  { key: 'accident', labelKey: 'em_short_accident' },
  { key: 'heart', labelKey: 'em_short_heart' },
  { key: 'stroke', labelKey: 'em_short_stroke' },
  { key: 'delivery', labelKey: 'em_short_delivery' },
  { key: 'child', labelKey: 'em_short_child' },
  { key: 'burn', labelKey: 'em_short_burn' },
  { key: 'breathing', labelKey: 'em_short_breathing' },
];

export default function SosPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { location } = useLocationContext();
  const [emergencyType, setEmergencyType] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dispatching, setDispatching] = useState(false);

  async function handleRequestAmbulance() {
    setDispatching(true);
    try {
      const res = await api.post('/ambulances/request', {
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        pincode: location.pincode || undefined,
      });
      navigate(`/ambulance/${res.data.ambulance._id}`);
    } finally {
      setDispatching(false);
    }
  }

  async function loadSos(selectedType) {
    setLoading(true);
    setError('');
    try {
      const res = await triggerSos({
        lat: location.lat ?? undefined,
        lng: location.lng ?? undefined,
        pincode: location.pincode || undefined,
        emergencyType: selectedType || undefined,
      });
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load SOS hospitals');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSos(emergencyType);
  }, [location.lat, location.lng, location.pincode, emergencyType]);

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-xl font-bold text-[#DC2626]">{t('sos_title')}</h1>
          <p className="text-sm text-slate-700 mt-0.5">{t('sos_sub_page')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={dispatching}
            onClick={handleRequestAmbulance}
            className="min-h-12 px-4 rounded-xl bg-[#1D4ED8] text-white font-bold flex items-center gap-2 hover:bg-blue-800 transition-colors"
          >
            <Ambulance className="w-5 h-5" />
            <span>{dispatching ? t('dispatching') : t('track_sim_ambulance')}</span>
          </button>
          <a
            href="tel:108"
            className="min-h-12 px-5 rounded-xl bg-[#DC2626] text-white font-bold flex items-center gap-2 hover:bg-red-700 transition-colors"
          >
            <PhoneCall className="w-5 h-5" />
            <span>{t('call_108_ambulance')}</span>
          </a>
        </div>
      </motion.div>

      {/* Emergency Type Filter */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap gap-2"
      >
        {SOS_TYPES.map((item) => (
          <button
            key={item.key || 'all'}
            type="button"
            onClick={() => setEmergencyType(item.key)}
            className={`min-h-11 px-3.5 rounded-xl text-sm font-semibold border transition-colors ${
              emergencyType === item.key
                ? 'bg-red-50 text-[#DC2626] border-[#DC2626]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {t(item.labelKey)}
          </button>
        ))}
      </motion.div>

      {loading ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </motion.div>
      ) : error ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-[#B45309] flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadSos(emergencyType)}
            className="min-h-11 px-3 rounded-lg bg-white border border-amber-300 font-semibold text-sm flex items-center gap-1 hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t('retry')}</span>
          </button>
        </motion.div>
      ) : data?.hospitals?.length ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <p className="text-xs text-slate-600">
            {t('showing_top')} {data.hospitals.length} {t('results_within')} {data.radiusUsed} {t('km_of')}{' '}
            <strong>{data.center?.label}</strong>
          </p>
          {data.hospitals.map((h) => (
            <HospitalCard key={h._id} hospital={h} highlightResource="icu" />
          ))}
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4"
        >
          <p className="font-semibold text-slate-800">{t('no_hospitals_nearby')}</p>
          <a
            href="tel:108"
            className="inline-flex min-h-12 px-5 rounded-xl bg-[#DC2626] text-white font-bold items-center gap-2 hover:bg-red-700 transition-colors"
          >
            <PhoneCall className="w-5 h-5" />
            <span>{t('call_108')}</span>
          </a>
        </motion.div>
      )}
    </div>
  );
}
