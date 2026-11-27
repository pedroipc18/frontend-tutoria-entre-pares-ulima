import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const STYLES = {
  success: {
    container: 'bg-[#E8F5EE] border-[#1E7F4D]/30 text-[#145A36]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-[#FDECEC] border-[#B4322B]/30 text-[#8F241F]',
    Icon: AlertCircle,
  },
  warning: {
    container: 'bg-[#FEF5E7] border-[#B7791F]/30 text-[#8A5A14]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#EAF2FA] border-[#3B6FA8]/30 text-[#284E78]',
    Icon: Info,
  },
};

export function Toast({ toast, onDismiss }) {
  const { container, Icon } = STYLES[toast.type] || STYLES.info;

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-card border shadow-lg max-w-md w-full ${container}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 text-sm font-medium leading-snug">{toast.message}</div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Cerrar notificación"
        className="opacity-70 hover:opacity-100 p-0.5 rounded"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
