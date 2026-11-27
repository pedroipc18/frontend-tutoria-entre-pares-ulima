import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar, Footer } from '../components/common';

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
