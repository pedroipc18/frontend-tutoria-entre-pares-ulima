import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';

export function AccessDeniedView() {
  const { isCoordinator } = useAuth();

  return (
    <div className="app-container py-16">
      <div className="max-w-lg mx-auto ulima-card p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-[#FDECEC] text-danger flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-danger">Error 403</p>
        <h1 className="text-2xl font-bold text-ink mt-1">
          No tienes permiso para ver esta página
        </h1>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          Esta sección pertenece a otro perfil de acceso dentro del programa. Si crees que es un
          error, escribe a{' '}
          <a href="mailto:tutorias@ulima.edu.pe" className="text-primary font-semibold">
            tutorias@ulima.edu.pe
          </a>{' '}
          indicando tu código de alumno.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {isCoordinator ? (
            <Link to="/coordinador/tablero">
              <Button>Ir al panel del coordinador</Button>
            </Link>
          ) : (
            <>
              <Link to="/directorio">
                <Button variant="secondary">Volver al directorio</Button>
              </Link>
              <Link to="/mis-sesiones">
                <Button>Ir a mis sesiones</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * ProtectedRoute — Protege rutas por autenticación y roles permitidos ('estudiante' | 'coordinador').
 * Muestra la pantalla 403 AccessDenied si el usuario está autenticado pero no tiene el rol requerido.
 */
export function ProtectedRoute({ allowedRoles = [] }) {
  const { user, initializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="app-container py-16 text-center text-sm text-ink-muted">
        Cargando sesión…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/iniciar-sesion" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <AccessDeniedView />;
  }

  return <Outlet />;
}
