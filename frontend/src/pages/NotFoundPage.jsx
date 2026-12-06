import { Link } from 'react-router-dom';
import { Home, Search, ArrowLeft } from 'lucide-react';
import { Button, Card, CardContent } from '@/components/ui';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-slate-200 shadow-sm">
        <CardContent className="p-8 text-center space-y-4">
          <div className="text-5xl font-extrabold text-blue-600">404</div>
          <h1 className="text-xl font-bold text-slate-900">Page Not Found</h1>
          <p className="text-sm text-slate-500">
            The page you are looking for does not exist or has been moved.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link to="/">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                <Home className="w-4 h-4" />
                <span>Go Home</span>
              </Button>
            </Link>
            <Link to="/search">
              <Button variant="outline" className="gap-1.5">
                <Search className="w-4 h-4" />
                <span>Find Hospitals</span>
              </Button>
            </Link>
          </div>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
