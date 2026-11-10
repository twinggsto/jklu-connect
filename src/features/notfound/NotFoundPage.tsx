import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Home, AlertTriangle } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <Badge variant="neutral" size="sm" className="mb-2">404 Error</Badge>
      <h1 className="text-4xl font-heading font-bold text-slate-900 mb-2">
        Page Not Found
      </h1>
      <p className="text-slate-600 max-w-md mb-6 text-sm">
        The route you requested could not be located in the JKLU CONNECT directory or feature tree.
      </p>
      <Link to="/">
        <Button variant="primary" size="md">
          <Home className="w-4 h-4 mr-2" />
          Return to Home
        </Button>
      </Link>
    </div>
  );
};

export default NotFoundPage;
