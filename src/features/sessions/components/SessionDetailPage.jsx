import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Video,
  MapPin,
  ExternalLink,
  ClipboardCheck,
  FolderOpen,
  History,
  Star,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import { Button, ConfirmDialog, Input, EmptyState, Badge } from '../../../components/ui';
import { Avatar, StatusBadge } from '../../../components/common';
import { useAuth } from '../../../context/AuthContext';
import { SESSION_STATUS } from '../../../data/dataContract';
import { formatDateTime, formatLongDate, formatShortDate } from '../../../utils/dateUtils';
import { useSessionDetail } from '../hooks/useSessions';
import { ReviewModal } from '../../reviews/components/ReviewModal';

export function SessionDetailPage() {
  const { sessionId } = useParams();
  const { user, isCoordinator } = useAuth();
  const { session, loading, busy, cancel, respondProposal, reload } = useSessionDetail(sessionId);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);

  if (loading) {
    return <div className="ulima-card p-8 animate-pulse h-80" />;
  }

  if (!session) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Sesión no encontrada"
        description="El código de sesión no existe o no tienes acceso a este registro."
        action={
          <Link to="/mis-sesiones">
            <Button>Volver a mis sesiones</Button>
          </Link>
        }
      />
    );
  }

  const isTutorOfSession = user?.id === session.tutorId;
  const isStudentOfSession = user?.id === session.studentId;
  const canCancel =
    (isTutorOfSession || isStudentOfSession) &&
    [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.PENDIENTE, SESSION_STATUS.HORARIO_PROPUESTO].includes(
      session.status
    );
  const canClose = isTutorOfSession && session.status === SESSION_STATUS.PROGRAMADA;
  const canRate =
    isStudentOfSession && session.status === SESSION_STATUS.REALIZADA && !session.review;

  return (
    <div className="space-y-6">
      {/* Breadcrumb y cabecera */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            <Link
              to={isCoordinator ? '/coordinador/tutores' : '/mis-sesiones'}
              className="hover:text-primary"
            >
              {isCoordinator ? 'Panel del coordinador' : 'Mis sesiones'}
            </Link>{' '}
            › Sesión {session.code}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="screen-title">Sesión {session.code}</h1>
            <StatusBadge status={session.status} />
          </div>
          <p className="text-sm text-ink-muted mt-1">
            {formatLongDate(session.date)} · {session.startHour} a {session.endHour} · modalidad{' '}
            {session.modality}
          </p>
        </div>

        {/* Acciones */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canCancel && (
            <Button
              variant="danger-outline"
              size="sm"
              onClick={() => {
                setConfirmCancel(true);
                setCancelReason('');
              }}
            >
              Cancelar sesión
            </Button>
          )}
          {(isTutorOfSession || isStudentOfSession) && (
            <Link to={`/sesiones/${session.id}/material`}>
              <Button variant="secondary" size="sm" leftIcon={<FolderOpen className="w-4 h-4" />}>
                Material compartido ({session.materials?.length || 0})
              </Button>
            </Link>
          )}
          {canClose && (
            <Link to={`/sesiones/${session.id}/cerrar`}>
              <Button size="sm" leftIcon={<ClipboardCheck className="w-4 h-4" />}>
                Cerrar sesión
              </Button>
            </Link>
          )}
          {canRate && (
            <Button size="sm" onClick={() => setReviewOpen(true)} leftIcon={<Star className="w-4 h-4" />}>
              Calificar tutor
            </Button>
          )}
        </div>
      </div>

      {/* Propuesta pendiente para el estudiante */}
      {isStudentOfSession &&
        session.status === SESSION_STATUS.HORARIO_PROPUESTO &&
        session.proposedSlot && (
          <div className="ulima-card p-5 border-info/40 bg-[#EAF2FA]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm">
              <p className="font-bold text-info">El tutor propuso un horario alternativo</p>
              <p className="text-ink mt-0.5">
                {formatLongDate(session.proposedSlot.date)} · {session.proposedSlot.startHour} a{' '}
                {session.proposedSlot.endHour}
                {session.proposedSlot.note && ` — «${session.proposedSlot.note}»`}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                size="sm"
                loading={busy}
                onClick={() => respondProposal(true)}
                leftIcon={<Check className="w-4 h-4" />}
              >
                Aceptar
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={busy}
                onClick={() => respondProposal(false)}
                leftIcon={<X className="w-4 h-4" />}
              >
                Rechazar
              </Button>
            </div>
          </div>
        )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Participantes y detalles */}
        <div className="lg:col-span-8 space-y-5">
          {/* Participantes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="ulima-card p-5">
              <p className="field-label">Tutor</p>
              <div className="flex items-center gap-3 mt-2">
                <Avatar
                  src={session.tutorPhoto}
                  firstName={session.tutorName}
                  lastName=""
                  size="md"
                />
                <div>
                  <Link
                    to={`/tutores/${session.tutorId}`}
                    className="font-bold text-ink hover:text-primary"
                  >
                    {session.tutorName}
                  </Link>
                  <p className="text-xs text-ink-muted">
                    {session.tutorCareer} · {session.tutorCycle} ciclo
                    {session.tutorAvgRating > 0 && ` · ★ ${session.tutorAvgRating}`}
                  </p>
                </div>
              </div>
            </div>

            <div className="ulima-card p-5">
              <p className="field-label">Estudiante</p>
              <div className="flex items-center gap-3 mt-2">
                <Avatar
                  src={session.studentPhoto}
                  firstName={session.studentName}
                  lastName=""
                  size="md"
                />
                <div>
                  <p className="font-bold text-ink">{session.studentName}</p>
                  <p className="text-xs text-ink-muted">
                    {session.studentCareer} · {session.studentCycle} ciclo
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Curso, tema y enlace/ubicación */}
          <div className="ulima-card p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="field-label mb-0">Curso y tema</p>
              <Badge tone="primary">{session.courseCode}</Badge>
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">{session.courseName}</h2>
              <p className="text-[15px] text-ink-muted mt-1">«{session.topic}»</p>
            </div>

            <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {session.modality === 'remota' ? (
                <div className="flex items-center gap-2.5 text-sm">
                  <Video className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <span className="text-xs text-ink-muted block">Sala virtual de la tutoría</span>
                    {session.status === SESSION_STATUS.PROGRAMADA && (isTutorOfSession || isStudentOfSession) ? (
                      <span className="text-ink">
                        Videollamada propia con pizarra, chat y subtítulos. Se habilita poco antes del inicio; al entrar verás cuánto falta.
                      </span>
                    ) : session.status === SESSION_STATUS.PROGRAMADA ? (
                      <span className="text-ink-muted">Solo el tutor y el estudiante pueden entrar.</span>
                    ) : (
                      <span className="text-ink-muted">
                        Se habilitará al confirmarse la sesión.
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-sm">
                  <MapPin className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <span className="text-xs text-ink-muted block">Lugar de encuentro</span>
                    <span className="font-semibold text-ink">
                      {session.location || session.tutorCampus || 'Campus Monterrico'}
                    </span>
                  </div>
                </div>
              )}
              {session.modality === 'remota' &&
                session.status === SESSION_STATUS.PROGRAMADA &&
                (isTutorOfSession || isStudentOfSession) && (
                  <Link to={`/sesiones/${session.id}/sala`} className="shrink-0">
                    <Button leftIcon={<Video className="w-4 h-4" />}>Entrar a la sala</Button>
                  </Link>
                )}
            </div>

            <div className="p-3.5 rounded-card bg-bg border border-border text-xs text-ink-muted">
              <span className="font-bold text-ink">Ventana permitida: </span>
              La cancelación es posible hasta 12 horas antes. El cierre se habilita al terminar el
              bloque y hasta 72 horas después.
            </div>
          </div>

          {/* Notas de cierre y asistencia (HU-5) */}
          {(session.status === SESSION_STATUS.REALIZADA ||
            session.status === SESSION_STATUS.NO_ASISTIO) && (
            <div className="ulima-card p-6 space-y-4">
              <h2 className="section-title">Registro de desarrollo y cierre</h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="p-3 rounded-card bg-bg border border-border">
                  <span className="text-xs text-ink-muted block">Asistencia estudiante</span>
                  <span className="font-bold text-ink">
                    {session.attendance?.studentAttended ? 'Asistió' : 'No asistió'}
                  </span>
                </div>
                <div className="p-3 rounded-card bg-bg border border-border">
                  <span className="text-xs text-ink-muted block">Asistencia tutor</span>
                  <span className="font-bold text-ink">
                    {session.attendance?.tutorAttended ? 'Asistió' : 'No asistió'}
                  </span>
                </div>
                <div className="p-3 rounded-card bg-bg border border-border">
                  <span className="text-xs text-ink-muted block">Duración real</span>
                  <span className="font-bold text-ink">{session.durationMinutes} minutos</span>
                </div>
              </div>

              {session.closureNotes?.workedOn && (
                <div>
                  <p className="field-label">Notas sobre lo trabajado</p>
                  <p className="text-sm text-ink leading-relaxed bg-bg p-3.5 rounded-card border border-border">
                    {session.closureNotes.workedOn}
                  </p>
                </div>
              )}

              {session.closureNotes?.pendingTopics && (
                <div>
                  <p className="field-label">Temas pendientes</p>
                  <p className="text-sm text-ink leading-relaxed bg-bg p-3.5 rounded-card border border-border">
                    {session.closureNotes.pendingTopics}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Vista previa de material compartido */}
          <div className="ulima-card p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="section-title">Material compartido</h2>
              <Link
                to={`/sesiones/${session.id}/material`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {isTutorOfSession ? 'Gestionar enlaces' : 'Ver todos'}
              </Link>
            </div>
            {(session.materials || []).length === 0 ? (
              <p className="text-sm text-ink-muted">
                Aún no se han compartido enlaces de material para esta sesión.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {session.materials.map((m) => (
                  <li key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{m.title}</p>
                      {m.description && (
                        <p className="text-xs text-ink-muted truncate">{m.description}</p>
                      )}
                    </div>
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      Abrir enlace
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Columna derecha: Trazabilidad */}
        <aside className="lg:col-span-4 ulima-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            <h2 className="text-base font-bold text-ink">Trazabilidad</h2>
          </div>

          {session.cancellationReason && (
            <div className="p-3 rounded-card bg-[#FDECEC] border border-danger/25 text-xs text-danger">
              <span className="font-bold">Motivo cancelación:</span> {session.cancellationReason}
            </div>
          )}

          {session.rejectionReason && (
            <div className="p-3 rounded-card bg-[#FDECEC] border border-danger/25 text-xs text-danger">
              <span className="font-bold">Motivo rechazo:</span> {session.rejectionReason}
            </div>
          )}

          <ol className="relative border-l border-border ml-2 space-y-4">
            {(session.history || []).map((ev, idx) => (
              <li key={idx} className="ml-4">
                <span className="absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-4 ring-white" />
                <p className="text-sm font-bold text-ink">{ev.action}</p>
                <p className="text-xs text-ink-muted">
                  {formatDateTime(ev.timestamp)} · {ev.actorName}
                </p>
                {ev.note && <p className="text-xs text-ink mt-1">{ev.note}</p>}
              </li>
            ))}
          </ol>
        </aside>
      </div>

      <ConfirmDialog
        isOpen={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={async () => {
          const ok = await cancel(cancelReason);
          if (ok) setConfirmCancel(false);
        }}
        title={`¿Cancelar la sesión del ${formatShortDate(session.date)}?`}
        message="Se notificará a la otra parte y el bloque quedará libre. Esta acción no se puede deshacer."
        confirmLabel="Cancelar sesión"
        loading={busy}
      >
        <Input
          label="Motivo (opcional)"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Ej. Imprevisto académico"
        />
      </ConfirmDialog>

      <ReviewModal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        session={session}
        onSaved={() => {
          setReviewOpen(false);
          reload();
        }}
      />
    </div>
  );
}
