import React from 'react';
import { X } from 'lucide-react';

/** Panel lateral blanco (estilo Meet) con la tipografía y los bordes de la web. */
export function SidePanel({ title, subtitle, onClose, children, footer = null }) {
  return (
    <aside
      className="absolute inset-0 z-20 sm:static sm:inset-auto sm:w-[360px] shrink-0 rounded-lg bg-white text-ink flex flex-col overflow-hidden"
      aria-label={title}
    >
      <header className="flex items-start justify-between gap-3 pl-5 pr-3 pt-4 pb-3">
        <div>
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Cerrar ${title.toLowerCase()}`}
          className="h-9 w-9 rounded-full flex items-center justify-center text-ink-muted hover:bg-[#F1F0F8] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <X className="w-5 h-5" />
        </button>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-5">{children}</div>
      {footer}
    </aside>
  );
}
