import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, RefreshCw, ArrowLeft } from 'lucide-react';
import api from '../services/api';

export default function DevInboxPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get('/public/dev-inbox');
      setMessages(data.messages || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="min-h-10 px-3 rounded-lg border border-slate-300 bg-white flex items-center gap-1.5 text-sm font-semibold">
              <ArrowLeft className="w-4 h-4" />
              <span>Home</span>
            </Link>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#1D4ED8]" />
              <span>Dev Inbox (Mock OTP / SMS)</span>
            </h1>
          </div>
          <button
            type="button"
            onClick={load}
            className="min-h-10 px-3 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <div className="h-32 bg-white rounded-xl animate-pulse" />
        ) : messages.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            No mock messages yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {messages.map((m) => (
              <div key={m._id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] font-bold uppercase">
                    {m.channel}
                  </span>
                  <span className="text-slate-500">{new Date(m.createdAt).toLocaleString()}</span>
                </div>
                <div className="text-sm font-semibold text-slate-900">To: {m.to}</div>
                <div className="text-sm text-slate-700">{m.body}</div>
                {m.otp_code && (
                  <div className="text-xs font-mono font-bold text-emerald-700 pt-1">
                    OTP: {m.otp_code} {m.verified ? '(Verified)' : '(Pending)'}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
