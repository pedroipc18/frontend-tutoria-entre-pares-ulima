import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import {
  Button,
  Input,
  Select,
  Modal,
  ConfirmDialog,
  Pagination,
  EmptyState,
} from '../../../components/ui';
import { TUTOR_STATUS } from '../../../data/dataContract';
import { useCoordinatorTutors } from '../hooks/useSupervision';

const SUSPENSION_REASONS = [
  'Tasa de inasistencia superior al 20 % en los últimos 30 días',
  'Falta de respuesta a solicitudes dentro del plazo de 48 horas',
  'Reporte reiterado de incumplimiento del reglamento',
  'Solicitud temporal del estudiante',
];

function TutorStatusPill({ status }) {
  if (status === TUTOR_STATUS.ACTIVO) {
    return (
      <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#E7F4ED] text-success border border-success/45">
        Activo
      </span>
    );
  }
  if (status === TUTOR_STATUS.EN_REVISION) {
    return (
      <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#FDF3E3] text-warning border border-warning/50">
        En revisión
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3 py-0.5 rounded-full text-xs font-semibold bg-[#EFEFF6] text-ink-muted border border-border">
      Suspendido
    </span>
  );
}

export function CoordinatorTutorsPage() {
  const {
    items,
    summary,
    courses,
    search,
    setSearch,
    courseCode,
    setCourseCode,
    status,
    setStatus,
    page,
    setPage,
    loading,
    busy,
    suspend,
    reactivate,
  } = useCoordinatorTutors();

  const [suspendTarget, setSuspendTarget] = useState(null);
  const [reason, setReason] = useState(SUSPENSION_REASONS[0]);
  const [note, setNote] = useState('');
  const [reactivateTarget, setReactivateTarget] = useState(null);

  const pageSize = 7;
  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page]);

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return;
    const ok = await suspend(suspendTarget.userId, { reason, note });
    if (ok) {
      setSuspendTarget(null);
      setNote('');
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabecera y filtros alineados en una misma fila (Screen 7.1) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Tutores del programa</h1>
          <p className="text-[13px] text-ink-muted mt-1">
            {summary.activos} tutores activos · {summary.enRevision} en revisión ·{' '}
            {summary.suspendidos} suspendidos
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o correo"
            className="sm:w-60"
          />
          <Select
            aria-label="Filtrar por curso"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            placeholder="Curso: todos"
            options={courses.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }))}
            className="sm:w-44"
          />
          <Select
            aria-label="Filtrar por estado"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Estado: todos"
            options={[
              { value: TUTOR_STATUS.ACTIVO, label: 'Activo' },
              { value: TUTOR_STATUS.EN_REVISION, label: 'En revisión' },
              { value: TUTOR_STATUS.SUSPENDIDO, label: 'Suspendido' },
            ]}
            className="sm:w-40"
          />
        </div>
      </div>

      {/* Tabla */}
      {loading ? (
        <div className="ulima-card h-64 animate-pulse" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No se encontraron tutores"
          description="Ajusta el filtro de búsqueda, curso o estado para ver registros."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setCourseCode('');
                setStatus('');
              }}
            >
              Limpiar filtros
            </Button>
          }
        />
      ) : (
        <>
          <div className="ulima-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="ulima-table-head">
                    <th className="py-3.5 px-5">Tutor</th>
                    <th className="py-3.5 px-4">Cursos</th>
                    <th className="py-3.5 px-4 text-right">Sesiones</th>
                    <th className="py-3.5 px-4 text-right">Promedio</th>
                    <th className="py-3.5 px-4 text-right">Inasistencia</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[14px]">
                  {paged.map((tutor) => {
                    const noShowColor =
                      tutor.noShowRate >= 20
                        ? 'text-danger'
                        : tutor.noShowRate >= 10
                        ? 'text-warning'
                        : 'text-success';

                    return (
                      <tr key={tutor.id} className="hover:bg-[#FAFAFD] transition-colors">
                        <td className="py-3.5 px-5 font-bold text-ink">{tutor.fullName}</td>
                        <td className="py-3.5 px-4 text-[13px] text-ink-muted">
                          {tutor.courses.map((c) => c.courseCode).join(' · ') || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right text-ink">{tutor.sessionsCount}</td>
                        <td className="py-3.5 px-4 text-right text-ink">
                          {tutor.reviewCount > 0 ? tutor.averageRating.toFixed(1) : '—'}
                        </td>
                        <td className={`py-3.5 px-4 text-right font-bold ${noShowColor}`}>
                          {tutor.noShowRate} %
                        </td>
                        <td className="py-3.5 px-4">
                          <TutorStatusPill status={tutor.status} />
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3.5 text-[13px] font-semibold">
                            <Link
                              to={`/coordinador/tutores/${tutor.userId}`}
                              className="text-primary hover:underline"
                            >
                              Ver ficha
                            </Link>
                            {tutor.status === TUTOR_STATUS.SUSPENDIDO ? (
                              <button
                                type="button"
                                onClick={() => setReactivateTarget(tutor)}
                                className="text-success hover:underline"
                              >
                                Reactivar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSuspendTarget(tutor);
                                  setReason(SUSPENSION_REASONS[0]);
                                  setNote('');
                                }}
                                className="text-danger hover:underline"
                              >
                                Suspender
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            currentPage={page}
            totalItems={items.length}
            pageSize={pageSize}
            onPageChange={setPage}
            itemLabel="tutores"
          />
        </>
      )}

      {/* Modal Suspender tutor (Screen 7.2) */}
      <Modal
        isOpen={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={suspendTarget ? `Suspender a ${suspendTarget.fullName}` : 'Suspender tutor'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSuspendTarget(null)}>
              Volver
            </Button>
            <Button variant="danger" loading={busy} onClick={handleConfirmSuspend}>
              Suspender tutor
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
            options={SUSPENSION_REASONS}
            required
          />

          <Input
            label="Detalle para el registro"
            multiline
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ej. Se le contactó previamente y no respondió al aviso del coordinador."
          />
        </div>
      </Modal>

      {/* Confirmar reactivación */}
      <ConfirmDialog
        isOpen={Boolean(reactivateTarget)}
        onClose={() => setReactivateTarget(null)}
        onConfirm={async () => {
          await reactivate(reactivateTarget.userId);
          setReactivateTarget(null);
        }}
        title={reactivateTarget ? `¿Reactivar a ${reactivateTarget.fullName}?` : 'Reactivar tutor'}
        message="Su ficha volverá a mostrarse como activa en el directorio de tutores."
        confirmLabel="Reactivar tutor"
        variant="primary"
        loading={busy}
      />
    </div>
  );
}
