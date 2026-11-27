import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ArrowRight, Save } from 'lucide-react';
import { Button, Input, Select, EmptyState } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { SESSION_STATUS } from '../../../data/dataContract';
import { formatLongDate } from '../../../utils/dateUtils';
import { useCloseSession } from '../hooks/useSessionClosure';

export function CloseSessionPage() {
  const { sessionId } = useParams();
  const { user } = useAuth();
  const { session, loading, saving, form, setForm, error, setError, saveDraft, submitClose } =
    useCloseSession(sessionId);

  if (loading) return <div className="ulima-card p-8 animate-pulse h-80" />;

  if (!session || session.tutorId !== user?.id) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="No puedes cerrar esta sesión"
        description="Solo el tutor asignado a una sesión programada puede registrar el cierre."
        action={
          <Link to="/mis-sesiones">
            <Button>Volver a mis sesiones</Button>
          </Link>
        }
      />
    );
  }

  if (session.status !== SESSION_STATUS.PROGRAMADA) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Esta sesión ya no está abierta para cierre"
        description={`Su estado actual es «${session.status}».`}
        action={
          <Link to={`/sesiones/${session.id}`}>
            <Button>Ver detalle de la sesión</Button>
          </Link>
        }
      />
    );
  }

  const isNoShow = !form.studentAttended || !form.tutorAttended;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-ink-muted mb-1">
          <Link to="/mis-sesiones" className="hover:text-primary">
            Mis sesiones
          </Link>{' '}
          ›{' '}
          <Link to={`/sesiones/${session.id}`} className="hover:text-primary">
            {session.code}
          </Link>{' '}
          › Cerrar sesión
        </p>
        <h1 className="screen-title">Cerrar sesión {session.code}</h1>
        <p className="text-sm text-ink-muted mt-1">
          {session.studentName} · {session.courseCode} {session.courseName} ·{' '}
          {formatLongDate(session.date)}, {session.startHour} a {session.endHour} ·{' '}
          {session.modality}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={submitClose} className="lg:col-span-8 ulima-card p-6 space-y-5">
          {/* Bloque Asistencia */}
          <div className="space-y-4">
            <h2 className="section-title">Asistencia</h2>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-border/70">
              <span className="text-sm font-semibold text-ink">
                ¿Asistió el estudiante ({session.studentName})?
              </span>
              <div className="inline-flex rounded-card border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, studentAttended: true }))}
                  className={`px-4 py-1.5 text-xs font-bold transition-colors ${
                    form.studentAttended ? 'bg-success text-white' : 'bg-white text-ink-muted'
                  }`}
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, studentAttended: false }))}
                  className={`px-4 py-1.5 text-xs font-bold transition-colors ${
                    !form.studentAttended ? 'bg-danger text-white' : 'bg-white text-ink-muted'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-b border-border/70">
              <span className="text-sm font-semibold text-ink">¿Asistí como tutor?</span>
              <div className="inline-flex rounded-card border border-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tutorAttended: true }))}
                  className={`px-4 py-1.5 text-xs font-bold transition-colors ${
                    form.tutorAttended ? 'bg-success text-white' : 'bg-white text-ink-muted'
                  }`}
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tutorAttended: false }))}
                  className={`px-4 py-1.5 text-xs font-bold transition-colors ${
                    !form.tutorAttended ? 'bg-danger text-white' : 'bg-white text-ink-muted'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            {isNoShow && (
              <div
                role="alert"
                className="p-4 rounded-card bg-[#FDECEC] border border-danger/30 text-danger text-sm flex items-start gap-2.5"
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>
                  Al marcar inasistencia, la sesión se cierra como <strong>«No asistió»</strong>,
                  no se solicitan notas sobre lo trabajado y se contabiliza en la tasa de
                  inasistencia del programa.
                </span>
              </div>
            )}

            <Select
              label="Duración real"
              value={String(form.durationMinutes)}
              onChange={(e) => setForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
              disabled={isNoShow}
              options={[
                { value: '60', label: '60 minutos' },
                { value: '90', label: '90 minutos' },
                { value: '120', label: '120 minutos' },
              ]}
              className="max-w-xs"
            />
          </div>

          {/* Notas del tutor */}
          <div className="space-y-4 pt-2">
            <Input
              label="Notas sobre lo trabajado"
              multiline
              rows={4}
              value={form.workedOn}
              onChange={(e) => {
                setForm((f) => ({ ...f, workedOn: e.target.value }));
                setError('');
              }}
              disabled={isNoShow}
              placeholder={
                isNoShow
                  ? 'Deshabilitado por inasistencia.'
                  : 'Ej. Resolvimos seis ejercicios de integración por partes y revisamos el criterio para elegir u y dv...'
              }
              error={error}
              required={!isNoShow}
            />

            <Input
              label="Temas pendientes (visible para el estudiante)"
              multiline
              rows={3}
              value={form.pendingTopics}
              onChange={(e) => setForm((f) => ({ ...f, pendingTopics: e.target.value }))}
              disabled={isNoShow}
              placeholder={
                isNoShow
                  ? 'Deshabilitado por inasistencia.'
                  : 'Ej. Integrales trigonométricas y sustitución. Sugiero una segunda sesión antes del parcial.'
              }
            />
          </div>

          {/* Botones */}
          <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <Link to={`/sesiones/${session.id}`}>
              <Button variant="ghost">Volver</Button>
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              {!isNoShow && (
                <Button
                  variant="secondary"
                  onClick={saveDraft}
                  loading={saving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Guardar borrador
                </Button>
              )}
              <Button
                type="submit"
                variant={isNoShow ? 'danger' : 'primary'}
                loading={saving}
              >
                {isNoShow ? 'Cerrar como no asistió' : 'Cerrar sesión como realizada'}
              </Button>
            </div>
          </div>
        </form>

        {/* Panel derecho de estado */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="ulima-card p-5 space-y-2">
            <p className="field-label">Transición de estado</p>
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <span className="badge-pill badge-primary">Programada</span>
              <ArrowRight className="w-4 h-4 text-ink-muted" />
              <span className={`badge-pill ${isNoShow ? 'badge-danger' : 'badge-success'}`}>
                {isNoShow ? 'No asistió' : 'Realizada'}
              </span>
            </div>
            <p className="text-xs text-ink-muted leading-relaxed pt-1">
              {isNoShow
                ? 'Las sesiones marcadas como «No asistió» no habilitan calificación ni suman horas acumuladas.'
                : 'Al cerrar como realizada, el estudiante podrá calificarte durante los siguientes 7 días y tus horas se sumarán a tu resumen.'}
            </p>
          </div>

          <div className="ulima-card p-5 space-y-2 text-sm">
            <p className="field-label">Datos de la sesión</p>
            <div className="flex justify-between">
              <span className="text-ink-muted">Código</span>
              <span className="font-semibold text-ink">{session.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Curso</span>
              <span className="font-semibold text-ink">{session.courseCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Modalidad</span>
              <span className="font-semibold text-ink capitalize">{session.modality}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Bloque</span>
              <span className="font-semibold text-ink">
                {session.startHour} – {session.endHour}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
