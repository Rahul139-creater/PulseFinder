import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import api from '../../services/api';

const GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = [
  { key: 'whole_blood', label: 'Whole Blood' },
  { key: 'packed_rbc', label: 'Packed RBC' },
  { key: 'plasma', label: 'Plasma' },
  { key: 'platelets', label: 'Platelets' },
];

export default function HospitalBloodPage() {
  const [stocks, setStocks] = useState([]);
  const [component, setComponent] = useState('whole_blood');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/hospital/overview')
      .then((res) => setStocks(res.data.bloodStock || []))
      .finally(() => setLoading(false));
  }, []);

  function getUnits(group) {
    const found = stocks.find((s) => s.group === group && s.component === component);
    return found ? found.units : 0;
  }

  async function updateUnits(group, units) {
    const clean = Math.max(0, units);
    const { data } = await api.put('/hospital/blood', { group, component, units: clean });
    setStocks((prev) => {
      const idx = prev.findIndex((s) => s.group === group && s.component === component);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = data.stock;
        return copy;
      }
      return [...prev, data.stock];
    });
  }

  if (loading) return <div className="h-48 bg-white rounded-xl animate-pulse" />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Blood Stock Management</h1>
        <select
          value={component}
          onChange={(e) => setComponent(e.target.value)}
          className="min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold"
        >
          {COMPONENTS.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {GROUPS.map((g) => {
          const units = getUnits(g);
          return (
            <div
              key={g}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col items-center gap-2"
            >
              <span className="text-lg font-bold text-slate-900">{g}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateUnits(g, units - 1)}
                  disabled={units <= 0}
                  className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center disabled:opacity-40"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-xl font-bold text-[#1D4ED8]">{units}</span>
                <button
                  type="button"
                  onClick={() => updateUnits(g, units + 1)}
                  className="w-10 h-10 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
