import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity, MapPin, PhoneCall, Mail, Clock, ShieldCheck, Globe, ArrowUpRight
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Separator } from './ui';

const footerLinks = {
  en: {
    company: [
      { label: 'About PulseFinder', to: '/' },
      { label: 'How it works', to: '/' },
      { label: 'Privacy Policy', to: '/' },
      { label: 'Terms of Service', to: '/' },
    ],
    resources: [
      { label: 'Hospital Directory', to: '/search' },
      { label: 'Blood Bank Search', to: '/blood' },
      { label: 'Emergency SOS', to: '/sos' },
      { label: 'Contact Support', to: '/' },
    ],
  },
  hi: {
    company: [
      { label: 'पल्सफाइंडर के बारे में', to: '/' },
      { label: 'यह कैसे काम करता है', to: '/' },
      { label: 'गोपनीयता नीति', to: '/' },
      { label: 'सेवा की शर्तें', to: '/' },
    ],
    resources: [
      { label: 'अस्पताल निर्देशिका', to: '/search' },
      { label: 'रक्त बैंक खोज', to: '/blood' },
      { label: 'आपातकालीन एसओएस', to: '/sos' },
      { label: 'सहायता संपर्क करें', to: '/' },
    ],
  },
};

export default function Footer() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'hi' ? 'hi' : 'en';
  const links = footerLinks[lang];

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
          <div className="col-span-2 md:col-span-3">
            <div className="flex items-center gap-2 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold text-white tracking-tight">{t('app_name')}</span>
                <p className="text-[10px] text-blue-400 font-medium uppercase tracking-wider">
                  {t('tagline_short')}
                </p>
              </div>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed max-w-xs">
              {t('footer_about')}
            </p>
            <div className="flex items-center gap-3 mt-6">
              <a
                href="https://pulsefinder.demo"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 hover:bg-blue-600 hover:text-white transition-all group"
              >
                <Globe className="w-5 h-5" />
              </a>
              <a
                href="mailto:support@pulsefinder.demo"
                className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-blue-400 hover:bg-blue-600 hover:text-white transition-all group"
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>
          <div className="md:col-span-1 lg:col-span-2">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-6">
              {t('quick_links')}
            </h3>
            <div className="space-y-3">
              {links.company.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="text-sm text-slate-400 hover:text-blue-400 transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-3 h-3 text-blue-500/50 group-hover:text-blue-400 transition-all" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="lg:col-span-2 hidden lg:block">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-6">
              {t('emergency_contacts')}
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <PhoneCall className="w-5 h-5 text-red-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-white">{t('emergency_helpline')}</div>
                  <a href="tel:108" className="text-blue-400 hover:text-blue-300 font-bold">
                    108
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-blue-500 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-white">{t('location')}</div>
                  <div className="text-sm text-slate-400">{t('city')}, {t('state')}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-emerald-500 shrink-0" />
                <div className="text-sm text-slate-400">{t('available_24x7')}</div>
              </div>
            </div>
          </div>
        </div>

        <Separator className="my-8 border-slate-800" />

        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-xs text-slate-500">
            {t('footer_copyright')}
          </div>
          <div className="flex items-center gap-6 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-blue-500" />
              {t('secure_encrypted')}
            </span>
            <span>{t('not_for_emergency')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
