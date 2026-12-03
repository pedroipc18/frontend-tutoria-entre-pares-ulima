import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../../../components/common';

/**
 * Estructura de las pantallas previas y posteriores a la llamada: usa la misma barra de
 * navegación, márgenes y ruta de navegación que el resto de la plataforma.
 */
export function RoomShell({ sessionId, sessionCode, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Navbar />
      <main className="flex-1 app-container py-7">
        <nav aria-label="Ruta de navegación" className="text-xs text-ink-muted mb-4">
          <Link to="/mis-sesiones" className="hover:text-primary">Mis sesiones</Link>
          {' › '}
          <Link to={`/sesiones/${sessionId}`} className="hover:text-primary">
            {sessionCode ? `Sesión ${sessionCode}` : 'Sesión'}
          </Link>
          {' › '}
          <span className="text-ink">Sala virtual</span>
        </nav>
        {children}
      </main>
    </div>
  );
}
