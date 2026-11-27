import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star, ShieldAlert, RotateCcw, Ban, ArrowLeft } from 'lucide-react';
import { Button, Modal, Input, Select, EmptyState } from '../../../components/ui';
import { Avatar, StatusBadge } from '../../../components/common';
import { TUTOR_STATUS } from '../../../data/dataContract';
import { formatShortDate } from '../../../utils/dateUtils';
import { useCoordinatorTutorDetail } from '../hooks/useSupervision';

const REASONS = [
  'Tasa de inasistencia superior al 20 % en los últimos 30 días',
  'Falta de respuesta a solicitudes dentro del plazo de 48 horas',
  'Incumplimiento de normas del programa',
];

export function CoordinatorTutorDetailPage() {
  const { tutorId } = useParams();
  const { detail, loading, busy, suspend, reactivate } = useCoordinatorTutorDetail(tutorId);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');

  if (loading) return <div className="ulima-card h-80 animate-pulse" />;

  if (!detail) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Tutor no encontrado"
        description="No existe una ficha de tutor asociada a este identificador."
        action={
          <Link to="/coordinador/tutores">
            <Button>Volver al listado</Button>
          </Link>
        }
      />
    );
  }

  const { user, profile, sessions, averageRating, reviewCount } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/coordinador/tutores"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver a tutores del programa
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="screen-title">
              {user.firstName} {user.lastName}
            </h1>
            <StatusBadge status={profile.status} />
          </div>
          <p className="text-sm text-ink-muted">
            {user.career} · {user.cycle} ciclo · {user.email}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {profile.status === TUTOR_STATUS.SUSPENDIDO ? (
            <Button
              loading={busy}
              onClick={reactivate}
              leftIcon={<RotateCcw className="w-4 h-4" />}
            >
              Reactivar tutor
            </Button>
          ) : (
            <Button
              variant="danger"
              onClick={() => setSuspendOpen(true)}
              leftIcon={<Ban className="w-4 h-4" />}
            >
              Suspender tutor
            </Button>
          )}
        </div>
      </div>

      {profile.status === TUTOR_STATUS.SUSPENDIDO && (
        <div className="ulima-card p-5 border-danger/40 bg-[#FDECEC]/70 text-sm text-danger">
          <p className="font-bold">Motivo de suspensión registrado:</p>
          <p className="mt-0.5 text-ink">{profile.suspensionReason}</p>
          {profile.suspensionNote && (
            <p className="text-xs text-ink-muted mt-1">Nota: {profile.suspensionNote}</p>
          )}
        </div>
      )}

      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="ulima-card p-5 flex items-center gap-3">
          <Avatar
            src={user.photoUrl}
            firstName={user.firstName}
            lastName={user.lastName}
            size="md"
          />
          <div>
            <p className="text-xs text-ink-muted">Modalidad</p>
            <p className="font-bold text-ink capitalize">{profile.modality}</p>
          </div>
        </div>
        <div className="ulima-card p-5">
          <p className="field-label">Cursos declarados</p>
          <p className="text-2xl font-bold text-ink">{profile.courses.length}</p>
          <p className="text-xs text-ink-muted truncate">
            {profile.courses.map((c) => c.courseCode).join(' · ')}
          </p>
        </div>
        <div className="ulima-card p-5">
          <p className="field-label">Sesiones registradas</p>
          <p className="text-2xl font-bold text-ink">{sessions.length}</p>
        </div>
        <div className="ulima-card p-5">
          <p className="field-label">Valoración</p>
          <p className="text-2xl font-bold text-ink inline-flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-accent text-accent" />
            {reviewCount > 0 ? averageRating.toFixed(1) : '—'}
          </p>
          <p className="text-xs text-ink-muted">{reviewCount} reseñas</p>
        </div>
      </div>

      {/* Historial de sesiones del tutor */}
      <section className="ulima-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="section-title">Historial de sesiones del tutor</h2>
        </div>

        {sessions.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">Este tutor aún no registra sesiones.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="ulima-table-head">
                  <th className="py-3.5 px-4">Código</th>
                  <th className="py-3.5 px-4">Fecha</th>
                  <th className="py-3.5 px-4">Estudiante</th>
                  <th className="py-3.5 px-4">Curso</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-bg/50">
                    <td className="py-3 px-4 font-semibold text-primary">{s.code}</td>
                    <td className="py-3 px-4 text-ink-muted">{formatShortDate(s.date)}</td>
                    <td className="py-3 px-4 font-medium text-ink">{s.studentName}</td>
                    <td className="py-3 px-4">
                      {s.courseCode} · {s.courseName}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/sesiones/${s.id}`}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Ver sesión
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={suspendOpen}
        onClose={() => setSuspendOpen(false)}
        title={`Suspender a ${user.firstName} ${user.lastName}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSuspendOpen(false)}>
              Volver
            </Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={async () => {
                const ok = await suspend({ reason, note });
                if (ok) setSuspendOpen(false);
              }}
            >
              Confirmar suspensión
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-card bg-[#FCEBEA] border border-danger/50 text-danger text-[13px] font-semibold">
            Dejará de aparecer en el directorio y no podrá recibir nuevas solicitudes hasta que un
            coordinador lo reactive.
          </div>
          <Select
            label="Motivo de la suspensión (obligatorio)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            options={REASONS}
            required
          />
          <Input
            label="Detalle para el registro"
            multiline
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Detalle para el registro administrativo"
          />
        </div>
      </Modal>
    </div>
  );
}
