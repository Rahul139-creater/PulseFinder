import { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import api from '../../services/api';

export default function SuperSettingsPage() {
  const [announcements, setAnnouncements] = useState([]);
  const [textEn, setTextEn] = useState('');
  const [textHi, setTextHi] = useState('');

  async function load() {
    const { data } = await api.get('/super/announcements');
    setAnnouncements(data.announcements || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    await api.post('/super/announcements', { text_en: textEn, text_hi: textHi, active: true });
    setTextEn('');
    setTextHi('');
    await load();
  }

  async function handleDelete(id) {
    await api.delete(`/super/announcements/${id}`);
    await load();
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">Announcements &amp; Settings</h1>

      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h2 className="font-bold text-slate-900">New Public Announcement</h2>
        <input
          type="text"
          required
          value={textEn}
          onChange={(e) => setTextEn(e.target.value)}
          placeholder="Announcement in English"
          className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
        />
        <input
          type="text"
          required
          value={textHi}
          onChange={(e) => setTextHi(e.target.value)}
          placeholder="Announcement in Hindi"
          className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
        />
        <button
          type="submit"
          className="min-h-10 px-4 rounded-lg bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Publish Announcement</span>
        </button>
      </form>

      <div className="space-y-2">
        {announcements.map((a) => (
          <div
            key={a._id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3"
          >
            <div className="text-sm space-y-1">
              <div className="font-semibold text-slate-900">{a.text_en}</div>
              <div className="text-slate-600">{a.text_hi}</div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(a._id)}
              className="p-2 rounded-lg text-[#DC2626] hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
