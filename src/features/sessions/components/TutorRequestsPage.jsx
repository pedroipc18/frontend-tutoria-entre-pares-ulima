import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, CalendarClock, CheckCircle2, Clock } from 'lucide-react';
import { Button, Input, Modal, EmptyState } from '../../../components/ui';
import { StatusBadge, AvailabilityGrid } from '../../../components/common';
import { SESSION_STATUS } from '../../../data/dataContract';
import {
  addDays,
  formatLongDate,
  formatDateTime,
  getCurrentWeekMondayIso,
} from '../../../utils/dateUtils';
import { useTutorRequests } from '../hooks/useSessions';

export function TutorRequestsPage() {
  const { pending, counts, tutorProfile, allSessions, loading, busyId, accept, reject, propose } =
    useTutorRequests();

  // Modal rechazar con motivo
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Modal proponer horario alternativo
  const [proposeTarget, setProposeTarget] = useState(null);
  const [weekStart, setWeekStart] = useState(() => getCurrentWeekMondayIso());
  const [proposedSlot, setProposedSlot] = useState(null);
  const [proposeNote, setProposeNote] = useState('');

  const handleConfirmReject = async () => {
    if (rejectReason.trim().length < 5) {
      setRejectError('Ingresa el motivo del rechazo (mínimo 5 caracteres).');
      return;
    }
    const ok = await reject(rejectTarget.id, rejectReason);
    if (ok) {
      setRejectTarget(null);
      setRejectReason('');
      setRejectError('');
    }
  };

  const handleConfirmPropose = async () => {
    if (!proposedSlot) return;
    const ok = await propose(proposeTarget.id, {
      date: proposedSlot.date,
      startHour: proposedSlot.hour,
      note: proposeNote,
    });
    if (ok) {
      setProposeTarget(null);
      setProposedSlot(null);
      setProposeNote('');
    }
  };

  if (loading) {
    return <div className="ulima-card p-8 animate-pulse h-64" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Solicitudes recibidas</h1>
          <p className="text-sm text-ink-muted mt-1">
            Responde en menos de 48 horas para mantener tu ficha publicada y activa.
          </p>
        </div>

        {/* Contadores */}
        <div className="grid grid-cols-3 gap-3">
          <div className="ulima-card px-4 py-2.5 text-center">
            <p className="text-xl font-bold text-warning">{counts.pending}</p>
            <p className="text-[11px] font-semibold text-ink-muted">pendientes</p>
          </div>
          <div className="ulima-card px-4 py-2.5 text-center">
            <p className="text-xl font-bold text-success">{counts.accepted}</p>
            <p className="text-[11px] font-semibold text-ink-muted">aceptadas</p>
          </div>
          <div className="ulima-card px-4 py-2.5 text-center">
            <p className="text-xl font-bold text-ink-muted">{counts.rejected}</p>
            <p className="text-[11px] font-semibold text-ink-muted">rechazadas</p>
          </div>
        </div>
      </div>

      {pending.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No tienes solicitudes pendientes"
          description="Amplía tu disponibilidad semanal o agrega otro curso para recibir más solicitudes de estudiantes."
          action={
            <Link to="/tutor/disponibilidad">
              <Button>Editar disponibilidad</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {pending.map((req) => {
            const isProposalSent = req.status === SESSION_STATUS.HORARIO_PROPUESTO;
            return (
              <article key={req.id} className="ulima-card p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-primary bg-primary-soft px-2 py-0.5 rounded">
                        {req.code}
                      </span>
                      <StatusBadge status={req.status} />
                      <span className="text-xs text-ink-muted">
                        Recibida el {formatDateTime(req.createdAt)}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-ink">
                      {req.studentName}{' '}
                      <span className="text-xs font-normal text-ink-muted">
                        ({req.studentCareer} · {req.studentCycle} ciclo)
                      </span>
                    </h2>

                    <p className="text-sm text-ink">
                      <span className="font-semibold">
                        {req.courseCode} {req.courseName}
                      </span>{' '}
                      — «{req.topic}»
                    </p>

                    <p className="text-xs font-semibold text-primary flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Bloque solicitado: {formatLongDate(req.date)} · {req.startHour} a{' '}
                      {req.endHour} · modalidad {req.modality}
                    </p>

                    {isProposalSent && req.proposedSlot && (
                      <p className="text-xs text-info font-semibold">
                        Propuesta enviada: {formatLongDate(req.proposedSlot.date)} ·{' '}
                        {req.proposedSlot.startHour} a {req.proposedSlot.endHour}. Esperando
                        confirmación del estudiante.
                      </p>
                    )}
                  </div>

                  {!isProposalSent && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        loading={busyId === req.id}
                        onClick={() => accept(req.id)}
                        leftIcon={<Check className="w-4 h-4" />}
                      >
                        Aceptar
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setProposeTarget(req);
                          setProposedSlot(null);
                          setProposeNote('');
                        }}
                        leftIcon={<CalendarClock className="w-4 h-4" />}
                      >
                        Proponer otro horario
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="sm"
                        onClick={() => {
                          setRejectTarget(req);
                          setRejectReason('');
                          setRejectError('');
                        }}
                        leftIcon={<X className="w-4 h-4" />}
                      >
                        Rechazar
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal rechazar con motivo */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Rechazar solicitud"
        subtitle={
          rejectTarget
            ? `${rejectTarget.studentName} · ${rejectTarget.courseCode} (${formatLongDate(
                rejectTarget.date
              )})`
            : ''
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={busyId === rejectTarget?.id}
              onClick={handleConfirmReject}
            >
              Confirmar rechazo
            </Button>
          </>
        }
      >
        <Input
          label="Motivo del rechazo"
          multiline
          rows={3}
          value={rejectReason}
          onChange={(e) => {
            setRejectReason(e.target.value);
            setRejectError('');
          }}
          placeholder="Ej. Tengo una evaluación reprogramada en ese horario y no podré atenderte."
          error={rejectError}
          required
        />
      </Modal>

      {/* Modal proponer horario alternativo */}
      <Modal
        isOpen={Boolean(proposeTarget)}
        onClose={() => setProposeTarget(null)}
        title="Proponer horario alternativo"
        subtitle={
          proposeTarget
            ? `Solicitud de ${proposeTarget.studentName} · ${proposeTarget.courseCode}`
            : ''
        }
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setProposeTarget(null)}>
              Cancelar
            </Button>
            <Button
              disabled={!proposedSlot}
              loading={busyId === proposeTarget?.id}
              onClick={handleConfirmPropose}
            >
              Enviar propuesta
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {proposeTarget && (
            <div className="p-3 rounded-card bg-bg border border-border text-xs text-ink-muted">
              Bloque original solicitado:{' '}
              <span className="font-semibold text-ink">
                {formatLongDate(proposeTarget.date)} · {proposeTarget.startHour} a{' '}
                {proposeTarget.endHour}
              </span>
            </div>
          )}

          <AvailabilityGrid
            weekStartIso={weekStart}
            onPrevWeek={() => setWeekStart((w) => addDays(w, -7))}
            onNextWeek={() => setWeekStart((w) => addDays(w, 7))}
            weeklyAvailability={tutorProfile?.weeklyAvailability || []}
            exceptions={tutorProfile?.exceptions || []}
            occupiedSessions={allSessions.filter((s) => s.id !== proposeTarget?.id)}
            selectedSlot={proposedSlot}
            onSelectSlot={setProposedSlot}
            compactHours
          />

          {proposedSlot && (
            <div className="p-3 rounded-card bg-primary-soft text-primary text-xs font-semibold">
              Nuevo bloque elegido: {formatLongDate(proposedSlot.date)}, {proposedSlot.hour} a{' '}
              {proposedSlot.endHour}
            </div>
          )}

          <Input
            label="Mensaje para el estudiante (opcional)"
            value={proposeNote}
            onChange={(e) => setProposeNote(e.target.value)}
            placeholder="Ej. Ese día tengo laboratorio, ¿te sirve este bloque?"
          />
        </div>
      </Modal>
    </div>
  );
}
