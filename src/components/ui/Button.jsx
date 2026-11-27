import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Botones alineados a la guía de componentes del mockup:
 * - Primario: fondo #3B3596, texto blanco
 * - Secundario: fondo blanco, borde #3B3596 (o borde gris suave en acciones neutras), texto #3B3596
 * - Terciario: fondo lavanda suave #EAE8F7 / transparente, texto #3B3596
 * - Destructivo: fondo #B4322B, texto blanco
 */
const VARIANT_CLASSES = {
  primary:
    'bg-primary text-white hover:bg-primary-dark border border-primary hover:border-primary-dark shadow-[0_1px_2px_rgba(28,27,46,0.08)]',
  secondary:
    'bg-white text-primary border border-primary/45 hover:bg-primary-soft/50 hover:border-primary',
  neutral:
    'bg-white text-ink border border-border hover:bg-[#F5F4FA] hover:border-[#C7C3E4]',
  tertiary:
    'bg-primary-soft/75 text-primary border border-transparent hover:bg-primary-soft',
  danger:
    'bg-danger text-white border border-danger hover:bg-[#962923] shadow-[0_1px_2px_rgba(28,27,46,0.08)]',
  'danger-outline':
    'bg-white text-danger border border-danger/40 hover:bg-[#FCEBEA] hover:border-danger',
  ghost:
    'bg-transparent text-ink-muted border border-transparent hover:bg-[#EFEFF6] hover:text-ink',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-[14px] gap-2',
  lg: 'h-11 px-5 text-[15px] gap-2',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  leftIcon = null,
  rightIcon = null,
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-semibold rounded-card transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
