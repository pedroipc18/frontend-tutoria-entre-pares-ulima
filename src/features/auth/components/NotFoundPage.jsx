import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle } from 'lucide-react';
import { Button } from '../../../components/ui';

export function NotFoundPage() {
  return (
    <div className="app-container py-20">
      <div className="max-w-lg mx-auto ulima-card p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-primary-soft text-primary flex items-center justify-center mx-auto mb-4">
          <HelpCircle className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Error 404</p>
        <h1 className="text-2xl font-bold text-ink mt-1">No encontramos esta página</h1>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          El enlace puede haber cambiado o la ficha del tutor ya no está publicada en el directorio.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/">
            <Button variant="secondary">Ir al inicio</Button>
          </Link>
          <Link to="/directorio">
            <Button>Buscar un tutor</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
