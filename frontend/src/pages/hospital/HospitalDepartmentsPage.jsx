import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import api from '../../services/api';

const EMERGENCY_OPTIONS = ['accident', 'heart', 'stroke', 'delivery', 'child', 'burn', 'breathing'];

export default function HospitalDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState('');
  const [doctor, setDoctor] = useState('');
  const [selectedTypes, setSelectedTypes] = useState(['accident']);

  async function load() {
    const { data } = await api.get('/hospital/departments');
    setDepartments(data.departments || []);
  }

  useEffect(() => {
    load();
  }, []);

  function toggleType(t) {
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post('/hospital/departments', {
      name,
      doctor_on_duty: doctor,
      emergency_types: selectedTypes,
    });
    setName('');
    setDoctor('');
    await load();
  }

  async function handleDelete(id) {
    await api.delete(`/hospital/departments/${id}`);
    setDepartments((prev) => prev.filter((d) => d._id !== id));
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-slate-900">Departments &amp; Doctors on Duty</h1>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Department name (e.g. Cardiology)"
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
          <input
            type="text"
            value={doctor}
            onChange={(e) => setDoctor(e.target.value)}
            placeholder="Doctor on duty (e.g. Dr. Mehta)"
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {EMERGENCY_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => toggleType(t)}
              className={`min-h-9 px-3 rounded-lg text-xs font-semibold border capitalize ${
                selectedTypes.includes(t)
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          type="submit"
          className="min-h-11 px-4 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {departments.map((d) => (
          <div
            key={d._id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-slate-900">{d.name}</div>
              <div className="text-xs text-slate-600">Doctor on duty: {d.doctor_on_duty || 'Not listed'}</div>
              <div className="flex flex-wrap gap-1 mt-1">
                {d.emergency_types?.map((et) => (
                  <span key={et} className="text-[11px] px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8]">
                    {et}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(d._id)}
              className="min-h-10 px-3 rounded-lg text-[#DC2626] hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
