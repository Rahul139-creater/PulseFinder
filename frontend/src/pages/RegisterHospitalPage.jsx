import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  FileCheck2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  MapPin,
} from 'lucide-react';
import api from '../services/api';

const INITIAL_FORM = {
  name: '',
  type: 'private',
  pincode: '',
  address: '',
  phone: '',
  emergency_phone: '',
  is_24x7: true,
  registration_number: '',
};

export default function RegisterHospitalPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState(INITIAL_FORM);
  const [pinInfo, setPinInfo] = useState(null);
  const [pinLoading, setPinLoading] = useState(false);

  const [docFile, setDocFile] = useState(null); // { name, size, mime, dataUrl }
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [myRequests, setMyRequests] = useState([]);

  async function loadMyRequests() {
    try {
      const { data } = await api.get('/hospitals/my-requests');
      setMyRequests(data.hospitals || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadMyRequests();
  }, []);

  useEffect(() => {
    const clean = form.pincode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinInfo(null);
      return;
    }
    setPinLoading(true);
    api
      .get(`/public/pincode/${clean}`)
      .then((res) => setPinInfo(res.data))
      .catch(() => setPinInfo(null))
      .finally(() => setPinLoading(false));
  }, [form.pincode]);

  function handleFileChange(e) {
    setErr('');
    const file = e.target.files?.[0];
    if (!file) {
      setDocFile(null);
      return;
    }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowed.includes(file.type)) {
      setErr(t('reg_hosp_invalid_file_type'));
      e.target.value = '';
      setDocFile(null);
      return;
    }
    if (file.size < 5 * 1024) {
      setErr(t('reg_hosp_file_too_small'));
      e.target.value = '';
      setDocFile(null);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErr(t('reg_hosp_file_too_large'));
      e.target.value = '';
      setDocFile(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setDocFile({
        name: file.name,
        size: file.size,
        mime: file.type,
        dataUrl: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErr('');
    setSuccessMsg('');
    if (!docFile?.dataUrl) {
      setErr(t('reg_hosp_doc_required'));
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/hospitals/request-listing', {
        ...form,
        document_name: docFile.name,
        document_data_url: docFile.dataUrl,
      });
      setSuccessMsg(data.message || t('reg_hosp_success'));
      setForm(INITIAL_FORM);
      setDocFile(null);
      setPinInfo(null);
      await loadMyRequests();
    } catch (error) {
      setErr(error.response?.data?.error || t('reg_hosp_failed'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              {t('reg_hosp_title')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {t('reg_hosp_sub')}
            </p>
          </div>
        </div>

        <div className="mt-4 bg-blue-50/70 border border-blue-200 rounded-xl p-3 text-xs text-slate-700 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
          <span>{t('reg_hosp_verify_notice')}</span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
      >
        {err && (
          <div className="bg-red-50 border border-red-200 text-[#DC2626] p-3.5 rounded-xl text-sm font-semibold flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{err}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#15803D] p-3.5 rounded-xl text-sm font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reg_hosp_name_label')}
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('reg_hosp_name_placeholder')}
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reg_hosp_type_label')}
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="private">{t('type_private')}</option>
              <option value="government">{t('type_government')}</option>
              <option value="trust">{t('type_trust')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('area_pincode')}
            </label>
            <input
              type="text"
              required
              inputMode="numeric"
              maxLength={6}
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })}
              placeholder="e.g. 282001, 141001"
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
            {pinLoading && (
              <p className="text-[11px] text-slate-500 mt-1">{t('locating')}</p>
            )}
            {pinInfo && (
              <p className="text-[11px] text-[#15803D] font-semibold mt-1 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>{pinInfo.label}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reg_hosp_regno_label')}
            </label>
            <input
              type="text"
              required
              value={form.registration_number}
              onChange={(e) => setForm({ ...form, registration_number: e.target.value.toUpperCase() })}
              placeholder="CEA/UP/2023/12345 or NIN-1234567890"
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm font-mono uppercase"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {t('reg_hosp_address_label')}
          </label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder={t('reg_hosp_address_placeholder')}
            className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reg_hosp_phone_label')}
            </label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98XXXXXXXX"
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t('reg_hosp_emg_phone_label')}
            </label>
            <input
              type="text"
              required
              value={form.emergency_phone}
              onChange={(e) => setForm({ ...form, emergency_phone: e.target.value })}
              placeholder="+91 11-XXXXXXXX"
              className="w-full min-h-11 px-3 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* Official Document Upload */}
        <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4 bg-slate-50/70 space-y-2">
          <label className="block text-xs font-bold text-slate-800">
            {t('reg_hosp_doc_label')}
          </label>
          <p className="text-[11px] text-slate-500">{t('reg_hosp_doc_hint')}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="cursor-pointer min-h-10 px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#1D4ED8]" />
              <span>{docFile ? t('reg_hosp_change_file') : t('reg_hosp_choose_file')}</span>
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {docFile && (
              <span className="text-xs font-semibold text-[#15803D] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {docFile.name} ({Math.round(docFile.size / 1024)} KB)
                </span>
              </span>
            )}
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={form.is_24x7}
            onChange={(e) => setForm({ ...form, is_24x7: e.target.checked })}
            className="w-4 h-4 accent-[#1D4ED8]"
          />
          <span>{t('open_24x7')}</span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-sm disabled:opacity-60"
        >
          {submitting ? t('reg_hosp_verifying_btn') : t('reg_hosp_submit_btn')}
        </button>
      </form>

      {/* My Submitted Requests */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-900">{t('reg_hosp_my_requests')}</h2>
        {myRequests.length === 0 ? (
          <p className="text-sm text-slate-500">{t('reg_hosp_no_requests')}</p>
        ) : (
          <div className="space-y-2.5">
            {myRequests.map((h) => (
              <div
                key={h._id}
                className="border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-bold text-slate-900 text-sm">{h.name}</div>
                  <div className="text-xs text-slate-500">
                    {h.city_id?.name ? `${h.city_id.name}, ${h.city_id.state} • ` : ''}
                    {h.pincode} • Reg: <span className="font-mono">{h.registration_number}</span>
                  </div>
                  {h.verification_doc?.verified_checks?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {h.verification_doc.verified_checks.map((chk) => (
                        <span
                          key={chk}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-[#15803D] font-semibold border border-emerald-200"
                        >
                          {chk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase inline-flex items-center gap-1 ${
                    h.status === 'approved'
                      ? 'bg-emerald-100 text-[#15803D]'
                      : h.status === 'pending'
                        ? 'bg-amber-100 text-[#B45309]'
                        : 'bg-red-100 text-[#DC2626]'
                  }`}
                >
                  {h.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
