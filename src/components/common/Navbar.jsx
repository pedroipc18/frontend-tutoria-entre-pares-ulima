import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Avatar } from './Avatar';
import { Button } from '../ui/Button';

export function Navbar() {
  const { user, activeMode, isAuthenticated, isCoordinator, switchMode, logout, resetDemoData } =
    useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleModeSwitch = (mode) => {
    switchMode(mode);
    setMobileOpen(false);
    if (mode === 'tutor') {
      navigate('/tutor/perfil');
    } else {
      navigate('/directorio');
    }
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    toast.info('Sesión cerrada correctamente.');
    navigate('/');
  };

  const handleResetDemo = async () => {
    setMenuOpen(false);
    await resetDemoData();
    toast.success('Datos semilla restaurados correctamente.');
    navigate('/');
  };

  const publicLinks = [
    { to: '/', label: 'Inicio', end: true },
    { to: '/directorio', label: 'Directorio' },
    { to: '/#como-funciona', label: 'Cómo funciona', anchor: 'como-funciona' },
    { to: '/#preguntas-frecuentes', label: 'Preguntas frecuentes', anchor: 'preguntas-frecuentes' },
  ];

  const handleAnchorClick = (e, anchorId) => {
    setMobileOpen(false);
    const el = document.getElementById(anchorId);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      e.preventDefault();
      navigate('/');
      setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  const studentLinks = [
    { to: '/directorio', label: 'Directorio' },
    { to: '/mis-sesiones', label: 'Mis sesiones' },
    { to: '/mis-calificaciones', label: 'Mis calificaciones' },
    { to: '/ranking', label: 'Ranking' },
  ];

  const tutorLinks = [
    { to: '/tutor/perfil', label: 'Mi perfil de tutor' },
    { to: '/tutor/cursos', label: 'Mis cursos' },
    { to: '/tutor/disponibilidad', label: 'Disponibilidad' },
    { to: '/tutor/solicitudes', label: 'Solicitudes' },
    { to: '/mis-sesiones', label: 'Mis sesiones' },
    { to: '/tutor/resumen', label: 'Resumen' },
  ];

  const coordLinks = [
    { to: '/coordinador/tutores', label: 'Tutores' },
    { to: '/coordinador/usuarios', label: 'Usuarios' },
    { to: '/coordinador/tablero', label: 'Tablero' },
  ];

  const navLinks = !isAuthenticated
    ? publicLinks
    : isCoordinator
    ? coordLinks
    : activeMode === 'tutor'
    ? tutorLinks
    : studentLinks;

  const isDark = isCoordinator;

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors ${
        isDark
          ? 'bg-primary-dark border-white/10 text-white'
          : 'bg-surface border-border text-ink'
      }`}
    >
      <div className="w-full max-w-[1720px] mx-auto px-5 md:px-10 xl:px-14 h-[74px] flex items-center justify-between gap-6">
        {/* Izquierda: marca tipográfica limpia + navegación (en modo autenticado) */}
        <div className="flex items-center gap-8 min-w-0">
          <Link
            to={
              isCoordinator
                ? '/coordinador/tablero'
                : isAuthenticated && activeMode === 'tutor'
                ? '/tutor/perfil'
                : '/'
            }
            className="flex items-center gap-3 shrink-0"
          >
            <span
              className={`font-bold text-[18px] tracking-tight ${
                isDark ? 'text-white' : 'text-primary'
              }`}
            >
              Tutorías entre pares
            </span>
            {isDark && (
              <span className="hidden sm:inline-flex items-center px-3 py-0.5 rounded-full bg-accent text-[#1C1B2E] text-[10px] font-bold uppercase tracking-wider">
                Panel del coordinador
              </span>
            )}
          </Link>

          {isAuthenticated && (
            <nav
              aria-label="Navegación principal"
              className="hidden lg:flex items-center gap-1 h-[74px]"
            >
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `h-full inline-flex items-center px-3 text-[14px] font-semibold transition-colors border-b-2 ${
                      isDark
                        ? isActive
                          ? 'text-white border-accent'
                          : 'text-white/75 border-transparent hover:text-white'
                        : isActive
                        ? 'text-primary border-primary'
                        : 'text-ink-muted border-transparent hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>

        {/* Derecha: navegación pública + botones / conmutador + cuenta */}
        <div className="hidden lg:flex items-center gap-5 shrink-0">
          {!isAuthenticated ? (
            <>
              <nav
                aria-label="Navegación principal"
                className="flex items-center gap-1 h-[74px]"
              >
                {navLinks.map((item) =>
                  item.anchor ? (
                    <a
                      key={item.to}
                      href={item.to}
                      onClick={(e) => handleAnchorClick(e, item.anchor)}
                      className="h-full inline-flex items-center px-3 text-[14px] font-semibold transition-colors border-b-2 text-ink-muted border-transparent hover:text-ink"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `h-full inline-flex items-center px-3 text-[14px] font-semibold transition-colors border-b-2 ${
                          isActive
                            ? 'text-primary border-primary'
                            : 'text-ink-muted border-transparent hover:text-ink'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  )
                )}
              </nav>

              <div className="flex items-center gap-3 pl-2">
                <Link to="/iniciar-sesion">
                  <Button variant="secondary" size="sm">
                    Iniciar sesión
                  </Button>
                </Link>
                <Link to="/registro">
                  <Button variant="primary" size="sm">
                    Crear cuenta
                  </Button>
                </Link>
              </div>
            </>
          ) : (
            <>
              {!isCoordinator && (
                <div
                  role="group"
                  aria-label="Cambiar vista entre estudiante y tutor"
                  className="inline-flex items-center p-0.5 rounded-full bg-[#F2F1F9] border border-border"
                >
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('estudiante')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      activeMode === 'estudiante'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Estudiante
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('tutor')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                      activeMode === 'tutor'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    Tutor
                  </button>
                </div>
              )}

              {/* Menú de cuenta */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full transition-colors ${
                    isDark
                      ? 'hover:bg-white/10 text-white'
                      : 'border border-border hover:bg-[#F5F4FA] text-ink pr-2.5'
                  }`}
                >
                  <Avatar
                    src={user.photoUrl}
                    firstName={user.firstName}
                    lastName={user.lastName}
                    size="xs"
                    variant="primary"
                  />
                  <span className="text-[13px] font-semibold max-w-[180px] truncate">
                    {isDark
                      ? `${user.firstName} ${user.lastName.split(' ')[0]} · coordinadora`
                      : `${user.firstName.split(' ')[0]} ${user.lastName.charAt(0)}.`}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-60 ulima-card py-1.5 text-ink z-50">
                    <div className="px-4 py-2.5 border-b border-border">
                      <p className="text-sm font-bold truncate">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-ink-muted truncate">{user.email}</p>
                    </div>

                    <Link
                      to="/mi-cuenta"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-bg"
                    >
                      <UserIcon className="w-4 h-4 text-ink-muted" />
                      Mi cuenta
                    </Link>

                    <button
                      type="button"
                      onClick={handleResetDemo}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-ink hover:bg-bg text-left"
                    >
                      <RotateCcw className="w-4 h-4 text-ink-muted" />
                      Restaurar datos demo
                    </button>

                    <div className="border-t border-border my-1" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-danger hover:bg-[#FCEBEA] text-left font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Botón móvil */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Abrir menú de navegación"
          className={`lg:hidden p-2 rounded-card ${
            isDark ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-bg'
          }`}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Menú móvil desplegable */}
      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-4 py-4 space-y-3 ${
            isDark
              ? 'bg-primary-dark border-white/10 text-white'
              : 'bg-surface border-border text-ink'
          }`}
        >
          {isAuthenticated && !isCoordinator && (
            <div className="flex items-center gap-2 pb-2 border-b border-border/60">
              <button
                type="button"
                onClick={() => handleModeSwitch('estudiante')}
                className={`flex-1 py-2 rounded-card text-xs font-semibold ${
                  activeMode === 'estudiante'
                    ? 'bg-primary text-white'
                    : 'bg-bg text-ink-muted border border-border'
                }`}
              >
                Modo Estudiante
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('tutor')}
                className={`flex-1 py-2 rounded-card text-xs font-semibold ${
                  activeMode === 'tutor'
                    ? 'bg-primary text-white'
                    : 'bg-bg text-ink-muted border border-border'
                }`}
              >
                Modo Tutor
              </button>
            </div>
          )}

          <nav className="flex flex-col gap-1">
            {navLinks.map((item) =>
              item.anchor ? (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={(e) => handleAnchorClick(e, item.anchor)}
                  className="px-3 py-2.5 rounded-card text-sm font-semibold text-ink hover:bg-bg"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-3 py-2.5 rounded-card text-sm font-semibold ${
                      isDark
                        ? isActive
                          ? 'bg-white/15 text-white'
                          : 'text-white/80 hover:bg-white/10'
                        : isActive
                        ? 'bg-primary-soft text-primary'
                        : 'text-ink hover:bg-bg'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="pt-3 border-t border-border/40 flex flex-col gap-2">
            {!isAuthenticated ? (
              <>
                <Link to="/iniciar-sesion" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Iniciar sesión
                  </Button>
                </Link>
                <Link to="/registro" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Crear cuenta
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/mi-cuenta"
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2 rounded-card text-sm font-medium ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-bg'
                  }`}
                >
                  Mi cuenta ({user.firstName})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-card text-sm font-semibold text-left text-danger bg-[#FCEBEA]"
                >
                  Cerrar sesión
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
