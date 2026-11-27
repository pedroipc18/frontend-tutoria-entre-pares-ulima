import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar, Footer } from '../components/common';

/**
 * DashboardLayout — Contenedor estándar de vistas autenticadas (Estudiante, Tutor y Coordinador)
 * con márgenes laterales consistentes y cabecera adaptativa según rol.
 */
export function DashboardLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Navbar />
      <main className="flex-1 app-container py-7">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
