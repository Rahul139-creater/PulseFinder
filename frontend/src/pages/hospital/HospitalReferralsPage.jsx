import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import api from '../../services/api';

const RESOURCE_TYPES = ['icu', 'ventilator', 'oxygen', 'general', 'nicu', 'emergency'];

export default function HospitalReferralsPage() {
  const [data, setData] = useState({ incoming: [], outgoing: [], otherHospitals: [] });
  const [toHospital, setToHospital] = useState('');
  const [resourceType, setResourceType] = useState('icu');
  const [note, setNote] = useState('');

  async function load() {
    const res = await api.get('/hospital/referrals');
    setData(res.data);
    if (!toHospital && res.data.otherHospitals?.length) {
      setToHospital(res.data.otherHospitals[0]._id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSend(e) {
    e.preventDefault();
    if (!toHospital) return;
    await api.post('/hospital/referrals', {
      to_hospital_id: toHospital,
      resource_type: resourceType,
      note,
    });
    setNote('');
    await load();
  }

  async function respond(id, status) {
    await api.patch(`/hospital/referrals/${id}`, { status });
    await load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Hospital-to-Hospital Referrals</h1>

      <form onSubmit={handleSend} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h2 className="font-bold text-slate-900">Send New Referral</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={toHospital}
            onChange={(e) => setToHospital(e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          >
            {data.otherHospitals.map((h) => (
              <option key={h._id} value={h._id}>
                {h.name}
              </option>
            ))}
          </select>
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm uppercase"
          >
            {RESOURCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Patient condition / transfer note"
            className="min-h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          className="min-h-11 px-4 rounded-xl bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span>Send Referral Request</span>
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h2 className="font-bold text-slate-900">Incoming Referrals</h2>
          {data.incoming.length === 0 ? (
            <p className="text-xs text-slate-500">No incoming referrals.</p>
          ) : (
            data.incoming.map((r) => (
              <div key={r._id} className="border border-slate-200 rounded-lg p-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-bold">{r.from_hospital_id?.name}</span>
                  <span className="text-xs font-bold uppercase text-[#1D4ED8]">{r.status}</span>
                </div>
                <div className="text-xs text-slate-600">
                  Needs: <strong className="uppercase">{r.resource_type}</strong> {r.note ? `— ${r.note}` : ''}
                </div>
                {r.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => respond(r._id, 'accepted')}
                      className="px-3 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-bold"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => respond(r._id, 'rejected')}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-[#DC2626] text-xs font-bold"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h2 className="font-bold text-slate-900">Outgoing Referrals</h2>
          {data.outgoing.length === 0 ? (
            <p className="text-xs text-slate-500">No outgoing referrals.</p>
          ) : (
            data.outgoing.map((r) => (
              <div key={r._id} className="border border-slate-200 rounded-lg p-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="font-bold">{r.to_hospital_id?.name}</span>
                  <span className="text-xs font-bold uppercase text-[#1D4ED8]">{r.status}</span>
                </div>
                <div className="text-xs text-slate-600">
                  Requested: <strong className="uppercase">{r.resource_type}</strong> {r.note ? `— ${r.note}` : ''}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
