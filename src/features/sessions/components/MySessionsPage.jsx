import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Star,
  Video,
  MapPin,
  ArrowRight,
  Check,
  X,
  ClipboardCheck,
  BarChart3,
} from 'lucide-react';
import {
  Button,
  Select,
  Input,
  ConfirmDialog,
  EmptyState,
  Pagination,
} from '../../../components/ui';
import { StatusBadge } from '../../../components/common';
import { SESSION_STATUS, SESSION_STATUS_LABELS } from '../../../data/dataContract';
import { formatLongDate, formatShortDate } from '../../../utils/dateUtils';
import { useMySessions } from '../hooks/useSessions';
import { ReviewModal } from '../../reviews/components/ReviewModal';

export function MySessionsPage() {
  const {
    viewMode,
    upcoming,
    history,
    loading,
    busyId,
    filters,
    setFilters,
    cancelSession,
    respondProposal,
    reload,
  } = useMySessions();

  const [tab, setTab] = useState('proximas'); // 'proximas' | 'historial'
  const [page, setPage] = useState(1);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [ratingSession, setRatingSession] = useState(null);

  const isTutor = viewMode === 'tutor';
  const activeList = tab === 'proximas' ? upcoming : history;
  const pageSize = 6;
  const pagedList = useMemo(() => {
    const start = (page - 1) * pageSize;
    return activeList.slice(start, start + pageSize);
  }, [activeList, page]);

  // Cursos únicos presentes en las sesiones del usuario
  const courseOptions = useMemo(() => {
    const map = new Map();
    [...upcoming, ...history].forEach((s) => map.set(s.courseCode, s.courseName));
    return Array.from(map.entries()).map(([code, name]) => ({
      value: code,
      label: `${code} · ${name}`,
    }));
  }, [upcoming, history]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const ok = await cancelSession(cancelTarget.id, cancelReason);
    if (ok) {
      setCancelTarget(null);
      setCancelReason('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">
            {isTutor ? 'Mis sesiones como tutor' : 'Mis sesiones'}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {upcoming.length} {upcoming.length === 1 ? 'próxima' : 'próximas'} · {history.length}{' '}
            en el historial
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isTutor ? (
            <>
              <Link to="/tutor/solicitudes">
                <Button variant="secondary" size="sm">
                  Ver solicitudes
                </Button>
              </Link>
              <Link to="/tutor/resumen">
                <Button size="sm" leftIcon={<BarChart3 className="w-4 h-4" />}>
                  Resumen de horas
                </Button>
              </Link>
            </>
          ) : (
            <Link to="/directorio">
              <Button size="sm">Solicitar nueva sesión</Button>
            </Link>
          )}
        </div>
      </div>

      {/* Pestañas + filtros */}
      <div className="ulima-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex p-0.5 rounded-card bg-[#F2F1F9] border border-border self-start">
          <button
            type="button"
            onClick={() => {
              setTab('proximas');
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-[6px] text-xs font-semibold transition-colors ${
              tab === 'proximas' ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Próximas ({upcoming.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('historial');
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-[6px] text-xs font-semibold transition-colors ${
              tab === 'historial' ? 'bg-primary text-white shadow-sm' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Historial ({history.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 flex-1 max-w-3xl">
          <Select
            aria-label="Filtrar por estado"
            value={filters.status}
            onChange={(e) => {
              setFilters((f) => ({ ...f, status: e.target.value }));
              setPage(1);
            }}
            placeholder="Estado: todos"
            options={Object.entries(SESSION_STATUS_LABELS).map(([value, label]) => ({
              value,
              label,
            }))}
          />
          <Select
            aria-label="Filtrar por curso"
            value={filters.courseCode}
            onChange={(e) => {
              setFilters((f) => ({ ...f, courseCode: e.target.value }));
              setPage(1);
            }}
            placeholder="Curso: todos"
            options={courseOptions}
          />
          <Input
            type="date"
            aria-label="Desde fecha"
            value={filters.dateFrom}
            onChange={(e) => {
              setFilters((f) => ({ ...f, dateFrom: e.target.value }));
              setPage(1);
            }}
          />
          <Input
            type="date"
            aria-label="Hasta fecha"
            value={filters.dateTo}
            onChange={(e) => {
              setFilters((f) => ({ ...f, dateTo: e.target.value }));
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* Listado */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="ulima-card h-28 animate-pulse" />
          ))}
        </div>
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={
            tab === 'proximas'
              ? 'No tienes sesiones próximas'
              : 'Aún no hay sesiones en tu historial'
          }
          description={
            isTutor
              ? 'Cuando aceptes solicitudes o cierres sesiones aparecerán listadas aquí.'
              : 'Busca un tutor en el directorio y solicita tu primera sesión de refuerzo.'
          }
          action={
            <Link to={isTutor ? '/tutor/solicitudes' : '/directorio'}>
              <Button>{isTutor ? 'Revisar solicitudes' : 'Ir al directorio'}</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {pagedList.map((ses) => {
              const counterpartName = isTutor ? ses.studentName : ses.tutorName;
              const canCancel = [
                SESSION_STATUS.PROGRAMADA,
                SESSION_STATUS.PENDIENTE,
                SESSION_STATUS.HORARIO_PROPUESTO,
              ].includes(ses.status);

              const canClose = isTutor && ses.status === SESSION_STATUS.PROGRAMADA;
              const canRate =
                !isTutor && ses.status === SESSION_STATUS.REALIZADA && !ses.review;
              const canJoinRoom = ses.modality === 'remota' && ses.status === SESSION_STATUS.PROGRAMADA;

              return (
                <article
                  key={ses.id}
                  className="ulima-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-primary bg-primary-soft px-2 py-0.5 rounded">
                        {ses.code}
                      </span>
                      <StatusBadge status={ses.status} />
                      <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                        {ses.modality === 'remota' ? (
                          <Video className="w-3.5 h-3.5" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" />
                        )}
                        {ses.modality === 'remota' ? 'Remota' : 'Presencial'}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-ink">{counterpartName}</h2>
                    <p className="text-sm text-ink-muted">
                      <span className="font-semibold text-ink">
                        {ses.courseCode} {ses.courseName}
                      </span>{' '}
                      · «{ses.topic}»
                    </p>

                    <p className="text-xs text-ink-muted flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {formatLongDate(ses.date)} · {ses.startHour} a {ses.endHour} (
                      {ses.durationMinutes} min)
                    </p>

                    {/* Propuesta alternativa recibida por el estudiante */}
                    {!isTutor &&
                      ses.status === SESSION_STATUS.HORARIO_PROPUESTO &&
                      ses.proposedSlot && (
                        <div className="mt-2 p-3 rounded-card bg-[#EAF2FA] border border-info/30 text-xs text-ink space-y-2">
                          <p>
                            <span className="font-bold text-info">Horario propuesto por el tutor:</span>{' '}
                            {formatLongDate(ses.proposedSlot.date)} · {ses.proposedSlot.startHour} a{' '}
                            {ses.proposedSlot.endHour}
                            {ses.proposedSlot.note && ` — «${ses.proposedSlot.note}»`}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              loading={busyId === ses.id}
                              onClick={() => respondProposal(ses.id, true)}
                              leftIcon={<Check className="w-3.5 h-3.5" />}
                            >
                              Aceptar propuesta
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={busyId === ses.id}
                              onClick={() => respondProposal(ses.id, false)}
                              leftIcon={<X className="w-3.5 h-3.5" />}
                            >
                              Rechazar
                            </Button>
                          </div>
                        </div>
                      )}
                  </div>

                  {/* Acciones */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canJoinRoom && (
                      <Link to={`/sesiones/${ses.id}/sala`}>
                        <Button size="sm" leftIcon={<Video className="w-3.5 h-3.5" />}>
                          Entrar a la sala
                        </Button>
                      </Link>
                    )}

                    {canClose && (
                      <Link to={`/sesiones/${ses.id}/cerrar`}>
                        <Button size="sm" leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}>
                          Cerrar sesión
                        </Button>
                      </Link>
                    )}

                    {canRate && (
                      <Button
                        size="sm"
                        onClick={() => setRatingSession(ses)}
                        leftIcon={<Star className="w-3.5 h-3.5" />}
                      >
                        Calificar
                      </Button>
                    )}

                    {!isTutor && ses.review && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF5E7] text-warning text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-accent text-accent" />
                        Calificada {ses.review.overallRating}.0
                      </span>
                    )}

                    {canCancel && (
                      <Button
                        variant="danger-outline"
                        size="sm"
                        onClick={() => {
                          setCancelTarget(ses);
                          setCancelReason('');
                        }}
                      >
                        Cancelar
                      </Button>
                    )}

                    <Link to={`/sesiones/${ses.id}`}>
                      <Button
                        variant="secondary"
                        size="sm"
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        Ver detalle
                      </Button>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination
            currentPage={page}
            totalItems={activeList.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="sesiones"
          />
        </>
      )}

      {/* Diálogo confirmación de cancelación */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title={
          cancelTarget
            ? `¿Cancelar la sesión del ${formatShortDate(cancelTarget.date)}?`
            : 'Cancelar sesión'
        }
        message="Se notificará a la otra parte y el bloque horario quedará nuevamente libre. Esta acción no se puede deshacer."
        confirmLabel="Cancelar sesión"
        loading={busyId === cancelTarget?.id}
      >
        <Input
          label="Motivo de cancelación (opcional)"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Ej. Cruce con una práctica evaluada"
        />
      </ConfirmDialog>

      {/* Modal de calificación rápida (HU-6) */}
      <ReviewModal
        isOpen={Boolean(ratingSession)}
        onClose={() => setRatingSession(null)}
        session={ratingSession}
        onSaved={() => {
          setRatingSession(null);
          reload();
        }}
      />
    </div>
  );
}
