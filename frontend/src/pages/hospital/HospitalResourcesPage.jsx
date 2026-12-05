import { useEffect, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import api from '../../services/api';

export default function HospitalResourcesPage() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [undoStack, setUndoStack] = useState([]);
  const [savingType, setSavingType] = useState('');

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/hospital/overview');
      setResources(data.resources || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function adjust(r, delta) {
    const prevAvailable = r.available;
    setSavingType(r.type);
    try {
      const { data } = await api.patch(`/hospital/resources/${r.type}`, { delta });
      setResources((prev) =>
        prev.map((item) => (item.type === r.type ? data.resource : item))
      );
      setUndoStack((s) => [{ type: r.type, available: prevAvailable }, ...s.slice(0, 9)]);
    } finally {
      setSavingType('');
    }
  }

  async function handleUndo() {
    const last = undoStack[0];
    if (!last) return;
    setSavingType(last.type);
    try {
      const { data } = await api.patch(`/hospital/resources/${last.type}`, {
        available: last.available,
      });
      setResources((prev) =>
        prev.map((item) => (item.type === last.type ? data.resource : item))
      );
      setUndoStack((s) => s.slice(1));
    } finally {
      setSavingType('');
    }
  }

  if (loading) {
    return <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Beds, Ventilators &amp; Oxygen</h1>
          <p className="text-sm text-slate-600">
            Tap - or + to update live availability. Public screens update automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={handleUndo}
          disabled={!undoStack.length}
          className="min-h-11 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Undo</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {resources.map((r) => (
          <div
            key={r._id}
            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
          >
            <div>
              <div className="text-sm font-bold uppercase text-slate-700">{r.type}</div>
              <div className="text-xs text-slate-500">Total capacity: {r.total}</div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={savingType === r.type || r.available <= 0}
                onClick={() => adjust(r, -1)}
                className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-800 disabled:opacity-40"
              >
                <Minus className="w-5 h-5" />
              </button>
              <span className="w-12 text-center text-2xl font-bold text-[#1D4ED8]">
                {r.available}
              </span>
              <button
                type="button"
                disabled={savingType === r.type || r.available >= r.total}
                onClick={() => adjust(r, 1)}
                className="w-12 h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 flex items-center justify-center text-white disabled:opacity-40"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
