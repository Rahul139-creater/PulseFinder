import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, HelpCircle, ShieldCheck, XCircle } from 'lucide-react';

export function FreshnessBadge({ freshness }) {
  const { t } = useTranslation();
  if (!freshness) return null;
  const { status, minutesAgo } = freshness;

  if (status === 'fresh') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>
          {t('freshness_fresh')}
          {minutesAgo !== null ? ` (${minutesAgo} ${t('m_ago')})` : ''}
        </span>
      </span>
    );
  }
  if (status === 'may_have_changed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-[#B45309] border border-amber-200">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>
          {t('freshness_may_have_changed')}
          {minutesAgo !== null ? ` (${Math.max(1, Math.round(minutesAgo / 60))} ${t('h_ago')})` : ''}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{t('freshness_call_to_confirm')}</span>
    </span>
  );
}

export function OpenStatusBadge({ isOpen, is24x7 }) {
  const { t } = useTranslation();
  if (isOpen) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-[#15803D] border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{is24x7 ? t('open_24x7') : t('open_now')}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{t('closed_now')}</span>
    </span>
  );
}

export function TrustBadge({ score }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1D4ED8] border border-blue-200">
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      <span>{t('trust')} {score ?? 100}/100</span>
    </span>
  );
}
