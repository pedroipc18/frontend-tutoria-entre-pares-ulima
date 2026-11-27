import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'resultados',
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    pages.push(i);
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4">
      <p className="text-[13px] text-ink-muted">
        Mostrando <span className="font-semibold text-ink">{start}</span> a{' '}
        <span className="font-semibold text-ink">{end}</span> de{' '}
        <span className="font-semibold text-ink">{totalItems}</span> {itemLabel}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Paginación" className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Página anterior"
            className="w-8 h-8 rounded-card border border-border bg-white flex items-center justify-center text-ink-muted hover:text-primary hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === currentPage ? 'page' : undefined}
              className={`w-8 h-8 rounded-card text-[13px] font-semibold transition-colors ${
                p === currentPage
                  ? 'bg-primary text-white border border-primary'
                  : 'bg-white text-ink border border-border hover:border-primary/40 hover:text-primary'
              }`}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Página siguiente"
            className="w-8 h-8 rounded-card border border-border bg-white flex items-center justify-center text-ink-muted hover:text-primary hover:border-primary/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
