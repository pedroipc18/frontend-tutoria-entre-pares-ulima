import React from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  CalendarClock,
  ShieldAlert,
  ShieldCheck,
  Ban,
} from 'lucide-react';
import { Badge } from '../ui/Badge';

const STATUS_CONFIG = {
  pendiente: { label: 'Pendiente', tone: 'warning', Icon: Clock },
  horario_propuesto: { label: 'Horario propuesto', tone: 'info', Icon: CalendarClock },
  programada: { label: 'Programada', tone: 'primary', Icon: CalendarCheck },
  realizada: { label: 'Realizada', tone: 'success', Icon: CheckCircle2 },
  no_asistio: { label: 'No asistió', tone: 'danger', Icon: AlertTriangle },
  cancelada: { label: 'Cancelada', tone: 'neutral', Icon: XCircle },
  rechazada: { label: 'Rechazada', tone: 'danger', Icon: Ban },

  activo: { label: 'Activo', tone: 'success', Icon: ShieldCheck },
  en_revision: { label: 'En revisión', tone: 'warning', Icon: ShieldAlert },
  suspendido: { label: 'Suspendido', tone: 'danger', Icon: Ban },
  bloqueado: { label: 'Bloqueado', tone: 'danger', Icon: Ban },
  inactivo: { label: 'Inactivo', tone: 'neutral', Icon: Clock },
};

export function StatusBadge({ status, className = '' }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status || 'Sin estado',
    tone: 'neutral',
    Icon: Clock,
  };
  const { label, tone, Icon } = cfg;

  return (
    <Badge
      tone={tone}
      icon={<Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      className={className}
    >
      {label}
    </Badge>
  );
}
