import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PhoneCall, Navigation, ArrowLeft, AlertTriangle, Stethoscope, Droplet, Clock, Flag } from 'lucide-react';
import { fetchHospitalDetail } from '../services/publicApi';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { FreshnessBadge, OpenStatusBadge, TrustBadge } from '../components/StatusBadges';

const RESOURCE_LABEL_KEYS = {
  general: 'general_beds',
  icu: 'icu_beds',
  nicu: 'nicu_beds',
  emergency: 'emergency_beds',
  ventilator: 'ventilators',
  oxygen: 'oxygen_beds',
};

export default function HospitalDetailPage() {
  const { t, i18n } = useTranslation();
  const { slug } = useParams();
  const navigate = useNavigate();
  const socket = useSocket();
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Bed Hold + I am coming modal state
  const [holdOpen, setHoldOpen] = useState(false);
  const [holdForm, setHoldForm] = useState({
    name: '',
    email: '',
    phone: '',
    otp: '',
    resource_type: 'icu',
    eta_min: 15,
    note: '',
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [holdErr, setHoldErr] = useState('');

  // Report wrong info modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: 'no_beds_available', note: '' });
  const [reportMsg, setReportMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchHospitalDetail(slug)
      .then(setHospital)
      .catch((err) => setError(err.response?.data?.error || 'Hospital not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!socket) return;
    function onResourceUpdated(payload) {
      setHospital((prev) => {
        if (!prev || String(prev._id) !== String(payload.hospitalId)) return prev;
        const nextResources = { ...prev.resources };
        if (payload.type) {
          nextResources[payload.type] = {
            total: payload.total,
            available: payload.available,
            updated_at: payload.updated_at,
          };
        }
        return {
          ...prev,
          resources: nextResources,
          freshness: payload.freshness || prev.freshness,
        };
      });
    }
    socket.on('resource:updated', onResourceUpdated);
    return () => socket.off('resource:updated', onResourceUpdated);
  }, [socket]);

  if (loading) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  if (error || !hospital) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#B45309] mx-auto" />
        <p className="font-semibold text-slate-900">{error || 'Hospital not found'}</p>
        <Link to="/search" className="inline-block text-[#1D4ED8] font-semibold underline">
          {t('back_to_search')}
        </Link>
      </div>
    );
  }

  const [lng, lat] = hospital.location?.coordinates || [77.209, 28.6139];
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const displayName =
    i18n.language === 'hi'
      ? t(`hospitals_hi.${hospital.slug}`, { defaultValue: hospital.name })
      : hospital.name;

  async function handleSendOtp() {
    setHoldErr('');
    setSendingOtp(true);
    try {
      await api.post('/otp/send', { email: holdForm.email });
      setOtpSent(true);
    } catch (err) {
      setHoldErr(err.response?.data?.error || 'Could not send OTP to email');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    setHoldErr('');
    try {
      await api.post('/otp/verify', { email: holdForm.email, otp: holdForm.otp });
      setOtpVerified(true);
    } catch (err) {
      setHoldErr(err.response?.data?.error || 'Invalid OTP');
    }
  }

  async function handleHoldSubmit(e) {
    e.preventDefault();
    setHoldErr('');
    try {
      const { data } = await api.post('/bed-requests', {
        hospital_id: hospital._id,
        resource_type: holdForm.resource_type,
        patient_name: holdForm.name,
        patient_email: holdForm.email,
        patient_phone: holdForm.phone,
        eta_min: Number(holdForm.eta_min),
        note: holdForm.note,
      });
      navigate(`/request/${data.request.tracking_code}`);
    } catch (err) {
      setHoldErr(err.response?.data?.error || 'Could not submit bed hold');
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    await api.post('/reports', {
      hospital_id: hospital._id,
      reason: reportForm.reason,
      note: reportForm.note,
    });
    setReportMsg('Thank you. Your report has been sent for review.');
    setTimeout(() => {
      setReportOpen(false);
      setReportMsg('');
    }, 1500);
  }

  return (
    <div className="space-y-5">
      <Link
        to="/search"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('back_to_search')}</span>
      </Link>

      {/* Header Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {t(`type_${hospital.type}`, { defaultValue: hospital.type })}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{displayName}</h1>
            <p className="text-sm text-slate-600 mt-1">
              {hospital.address} — {hospital.pincode}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OpenStatusBadge isOpen={hospital.is_open_now} is24x7={hospital.is_24x7} />
            <FreshnessBadge freshness={hospital.freshness} />
            <TrustBadge score={hospital.trust_score} />
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2 text-sm text-[#B45309] font-medium">
          {t('disclaimer')}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <a
            href={`tel:${hospital.emergency_phone || hospital.phone}`}
            className="min-h-12 px-4 rounded-xl bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-800"
          >
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span>{t('call_emergency')}</span>
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="min-h-12 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <Navigation className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>{t('directions')}</span>
          </a>
          <button
            type="button"
            onClick={() => setHoldOpen(true)}
            className="min-h-12 px-4 rounded-xl bg-[#15803D] hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>{t('hold_bed_btn')}</span>
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="min-h-12 px-4 rounded-xl border border-amber-300 bg-amber-50 text-[#B45309] font-bold text-sm flex items-center justify-center gap-2 hover:bg-amber-100"
          >
            <Flag className="w-4 h-4 shrink-0" />
            <span>{t('report_btn')}</span>
          </button>
        </div>
      </section>

      {/* Live Resources */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">{t('bed_status_title')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Object.entries(RESOURCE_LABEL_KEYS).map(([key, labelKey]) => {
            const r = hospital.resources?.[key] || { available: 0, total: 0 };
            return (
              <div key={key} className="border border-slate-200 rounded-xl p-3 bg-slate-50">
                <div className="text-xs font-semibold text-slate-600">{t(labelKey)}</div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className={`text-2xl font-bold ${
                      r.available > 0 ? 'text-[#15803D]' : 'text-slate-500'
                    }`}
                  >
                    {r.available}
                  </span>
                  <span className="text-xs text-slate-500">/ {r.total} {t('total')}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Departments & Schemes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-[#1D4ED8]" />
            <span>{t('departments_title')}</span>
          </h2>
          {hospital.departments?.length ? (
            <ul className="space-y-2.5">
              {hospital.departments.map((d) => (
                <li key={d._id} className="border border-slate-200 rounded-xl p-3">
                  <div className="font-semibold text-slate-900">{d.name}</div>
                  {d.doctor_on_duty && (
                    <div className="text-sm text-slate-600">{t('on_duty')}: {d.doctor_on_duty}</div>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {d.emergency_types?.map((et) => (
                      <span
                        key={et}
                        className="text-xs px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] font-medium"
                      >
                        {t(`em_short_${et}`, { defaultValue: et })}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">{t('no_departments')}</p>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">{t('schemes_title')}</h2>
            <div className="flex flex-wrap gap-2">
              {hospital.schemes?.length ? (
                hospital.schemes.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full bg-emerald-50 text-[#15803D] border border-emerald-200 text-xs font-semibold"
                  >
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-500">{t('contact_billing')}</span>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-2">
              <Droplet className="w-5 h-5 text-[#DC2626]" />
              <span>{t('blood_stock_title')}</span>
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {(hospital.blood_stock || [])
                .filter((b) => b.component === 'whole_blood')
                .map((b) => (
                  <div
                    key={`${b.group}-${b.component}`}
                    className="border border-slate-200 rounded-lg p-2 text-center bg-slate-50"
                  >
                    <div className="text-xs font-bold text-slate-800">{b.group}</div>
                    <div
                      className={`text-sm font-bold ${
                        b.units > 0 ? 'text-[#15803D]' : 'text-slate-400'
                      }`}
                    >
                      {b.units} u
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </div>

      {/* Hold Bed Modal */}
      {holdOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleHoldSubmit} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3.5 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">{t('hold_modal_title')}</h3>
            <p className="text-xs text-slate-600">
              {t('hold_modal_sub')}
            </p>
            {holdErr && <p className="text-xs text-[#DC2626] font-semibold">{holdErr}</p>}

            <input
              type="text"
              required
              placeholder={t('patient_full_name')}
              value={holdForm.name}
              onChange={(e) => setHoldForm({ ...holdForm, name: e.target.value })}
              className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              placeholder={t('phone_10_digits')}
              value={holdForm.phone}
              onChange={(e) => setHoldForm({ ...holdForm, phone: e.target.value })}
              className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
            />

            <div className="flex gap-2">
              <input
                type="email"
                required
                disabled={otpVerified}
                placeholder={t('email_for_otp')}
                value={holdForm.email}
                onChange={(e) => setHoldForm({ ...holdForm, email: e.target.value })}
                className="flex-1 min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
              {!otpVerified && (
                <button
                  type="button"
                  disabled={sendingOtp || !holdForm.email}
                  onClick={handleSendOtp}
                  className="min-h-10 px-3 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold disabled:opacity-50"
                >
                  {sendingOtp ? t('sending') : otpSent ? t('resend') : t('send_otp')}
                </button>
              )}
            </div>

            {otpSent && !otpVerified && (
              <div className="space-y-1.5">
                <p className="text-xs text-emerald-700 font-medium">
                  {t('otp_sent_to')} <strong>{holdForm.email}</strong>. {t('check_inbox')}
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder={t('enter_6_otp')}
                    value={holdForm.otp}
                    onChange={(e) => setHoldForm({ ...holdForm, otp: e.target.value })}
                    className="flex-1 min-h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="min-h-10 px-3 rounded-lg bg-[#15803D] text-white text-xs font-bold"
                  >
                    {t('verify_otp')}
                  </button>
                </div>
              </div>
            )}

            {otpVerified && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={holdForm.resource_type}
                    onChange={(e) => setHoldForm({ ...holdForm, resource_type: e.target.value })}
                    className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm uppercase"
                  >
                    <option value="icu">{t('res_icu')}</option>
                    <option value="ventilator">{t('res_ventilator')}</option>
                    <option value="oxygen">{t('res_oxygen')}</option>
                    <option value="general">{t('res_general')}</option>
                    <option value="nicu">{t('res_nicu')}</option>
                    <option value="emergency">{t('res_emergency')}</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={holdForm.eta_min}
                    onChange={(e) => setHoldForm({ ...holdForm, eta_min: e.target.value })}
                    placeholder={t('eta_min_placeholder')}
                    className="min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <input
                  type="text"
                  value={holdForm.note}
                  onChange={(e) => setHoldForm({ ...holdForm, note: e.target.value })}
                  placeholder={t('optional_note_trauma')}
                  className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setHoldOpen(false)}
                className="min-h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold"
              >
                {t('close')}
              </button>
              <button
                type="submit"
                disabled={!otpVerified}
                className="flex-1 min-h-10 rounded-lg bg-[#15803D] text-white text-sm font-bold disabled:opacity-40"
              >
                {t('send_hold_request')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Wrong Info Modal */}
      {reportOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleReportSubmit} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3.5 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">{t('report_wrong_info')}</h3>
            {reportMsg ? (
              <p className="text-sm font-semibold text-[#15803D]">{t('report_sent_msg')}</p>
            ) : (
              <>
                <select
                  value={reportForm.reason}
                  onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
                  className="w-full min-h-10 px-3 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="no_beds_available">{t('report_no_beds')}</option>
                  <option value="wrong_phone">{t('report_wrong_phone')}</option>
                  <option value="closed">{t('report_closed')}</option>
                  <option value="wrong_blood_stock">{t('report_wrong_blood')}</option>
                  <option value="other">{t('report_other')}</option>
                </select>
                <textarea
                  rows={3}
                  value={reportForm.note}
                  onChange={(e) => setReportForm({ ...reportForm, note: e.target.value })}
                  placeholder={t('additional_details')}
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="min-h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold"
                  >
                    {t('cancel')}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 min-h-10 rounded-lg bg-[#B45309] text-white text-sm font-bold"
                  >
                    {t('submit_report')}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
