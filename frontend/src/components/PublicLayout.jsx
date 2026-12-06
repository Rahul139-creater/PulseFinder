import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Navbar from './Navbar';
import Footer from './Footer';

export default function PublicLayout({ children }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Animated Navbar with location bar */}
      <Navbar />

      {/* Main content */}
      <main className="flex-1 max-w-full w-full px-4 sm:px-6 lg:px-8 py-4 lg:py-6">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
