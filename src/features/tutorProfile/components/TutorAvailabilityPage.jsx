import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Trash2, AlertCircle, Save, RotateCcw } from 'lucide-react';
import { Button, Input, Select, ConfirmDialog, EmptyState } from '../../../components/ui';
import { EXCEPTION_RANGES, TIME_BLOCKS, WEEK_DAYS } from '../../../data/dataContract';
import { formatLongDate, getTodayIso } from '../../../utils/dateUtils';
import { useTutorProfile } from '../hooks/useTutorProfile';

export function TutorAvailabilityPage() {
  const {
    profile,
    loading,
    saving,
    saveAvailability,
    addException,
    removeException,
    activate,
  } = useTutorProfile();

  const [tab, setTab] = useState('recurrente'); // 'recurrente' | 'excepciones'

  // Estado editable de bloques recurrentes
  const [selectedSet, setSelectedSet] = useState(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState('add'); // 'add' | 'remove'
  const [dirty, setDirty] = useState(false);

  // Estado formulario de excepción
  const [exDate, setExDate] = useState(() => getTodayIso());
  const [exRange, setExRange] = useState('todo_el_dia');
  const [exReason, setExReason] = useState('');
  const [exError, setExError] = useState('');
  const [deletingExId, setDeletingExId] = useState(null);

  useEffect(() => {
    if (profile) {
      const next = new Set(
        (profile.weeklyAvailability || []).map((b) => `${b.day}|${b.hour}`)
      );
      setSelectedSet(next);
      setDirty(false);
    }
  }, [profile]);

  useEffect(() => {
    const stopDrag = () => setIsDragging(false);
    window.addEventListener('mouseup', stopDrag);
    return () => window.removeEventListener('mouseup', stopDrag);
  }, []);

  const hoursByDay = useMemo(() => {
    return WEEK_DAYS.map((d) => {
      let count = 0;
      TIME_BLOCKS.forEach((h) => {
        if (selectedSet.has(`${d.key}|${h}`)) count += 1;
      });
      return { ...d, count };
    });
  }, [selectedSet]);

  const applyCell = (key, mode) => {
    setSelectedSet((prev) => {
      const next = new Set(prev);
      if (mode === 'add') next.add(key);
      else next.delete(key);
      return next;
    });
    setDirty(true);
  };

  const handleMouseDown = (key) => {
    const mode = selectedSet.has(key) ? 'remove' : 'add';
    setDragMode(mode);
    setIsDragging(true);
    applyCell(key, mode);
  };

  const handleMouseEnter = (key) => {
    if (!isDragging) return;
    applyCell(key, dragMode);
  };

  const handleSaveGrid = async () => {
    const blocks = [];
    WEEK_DAYS.forEach((d) => {
      TIME_BLOCKS.forEach((h) => {
        if (selectedSet.has(`${d.key}|${h}`)) {
          blocks.push({ day: d.key, hour: h });
        }
      });
    });
    await saveAvailability(blocks);
    setDirty(false);
  };

  const handleAddException = async (e) => {
    e.preventDefault();
    if (!exDate) {
      setExError('Selecciona una fecha.');
      return;
    }
    setExError('');
    const ok = await addException({ date: exDate, range: exRange, reason: exReason });
    if (ok) {
      setExReason('');
    }
  };

  if (loading) return <div className="ulima-card p-8 animate-pulse h-80" />;

  if (!profile || !profile.isActive) {
    return (
      <EmptyState
        icon={Clock}
        title="Activa tu perfil de tutor primero"
        description="Necesitas tener tu perfil de tutor activo para configurar tu disponibilidad semanal."
        action={
          <Button onClick={activate} loading={saving}>
            Activarme como tutor
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            <Link to="/tutor/perfil" className="hover:text-primary">
              Mi perfil de tutor
            </Link>{' '}
            › Disponibilidad
          </p>
          <h1 className="screen-title">
            {tab === 'recurrente' ? 'Disponibilidad semanal' : 'Excepciones por fecha'}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {tab === 'recurrente'
              ? 'Marca los bloques recurrentes de 60 minutos en los que puedes atender. Haz clic o arrastra para seleccionar varios.'
              : 'Registra fechas puntuales en las que no podrás atender aunque tengas disponibilidad recurrente.'}
          </p>
        </div>

        {/* Conmutador de pestaña */}
        <div className="inline-flex p-1 rounded-card bg-surface border border-border self-start">
          <button
            type="button"
            onClick={() => setTab('recurrente')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'recurrente' ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Disponibilidad recurrente
          </button>
          <button
            type="button"
            onClick={() => setTab('excepciones')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'excepciones' ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Excepciones ({profile.exceptions?.length || 0})
          </button>
        </div>
      </div>

      {tab === 'recurrente' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Grilla interactiva */}
          <div className="lg:col-span-9 ulima-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold">
                {dirty ? (
                  <span className="badge-pill badge-warning">Tienes cambios sin guardar</span>
                ) : (
                  <span className="text-ink-muted">Todos los cambios están guardados</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelectedSet(new Set());
                    setDirty(true);
                  }}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Limpiar semana
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveGrid}
                  loading={saving}
                  disabled={!dirty}
                  leftIcon={<Save className="w-3.5 h-3.5" />}
                >
                  Guardar disponibilidad
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-[72px_repeat(6,minmax(0,1fr))] gap-1.5 mb-1.5">
                  <div className="text-xs font-semibold uppercase text-ink-muted py-2 text-center">
                    Hora
                  </div>
                  {WEEK_DAYS.map((d) => (
                    <div
                      key={d.key}
                      className="text-center py-1.5 rounded-md bg-bg border border-border/60 text-xs font-bold text-ink"
                    >
                      {d.label}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {TIME_BLOCKS.map((hour) => (
                    <div
                      key={hour}
                      className="grid grid-cols-[72px_repeat(6,minmax(0,1fr))] gap-1.5"
                    >
                      <div className="flex items-center justify-center text-xs font-semibold text-ink-muted">
                        {hour}
                      </div>
                      {WEEK_DAYS.map((d) => {
                        const cellKey = `${d.key}|${hour}`;
                        const active = selectedSet.has(cellKey);
                        return (
                          <button
                            key={cellKey}
                            type="button"
                            onMouseDown={() => handleMouseDown(cellKey)}
                            onMouseEnter={() => handleMouseEnter(cellKey)}
                            className={`slot-cell h-9 flex items-center justify-center ${
                              active ? 'slot-selected' : 'slot-unavailable hover:border-primary/40'
                            }`}
                          >
                            {active ? 'Disponible' : '—'}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Resumen lateral */}
          <aside className="lg:col-span-3 space-y-4">
            <div className="ulima-card p-5">
              <p className="field-label">Horas declaradas</p>
              <p className="text-3xl font-bold text-primary">{selectedSet.size} h</p>
              <p className="text-xs text-ink-muted mt-0.5">
                por semana, en {selectedSet.size} bloques de 60 minutos
              </p>

              <div className="mt-4 pt-4 border-t border-border space-y-2">
                <p className="field-label">Horas por día</p>
                {hoursByDay.map((d) => (
                  <div key={d.key} className="flex items-center justify-between text-sm">
                    <span className="text-ink-muted">{d.label}</span>
                    <span className="font-semibold text-ink">{d.count} h</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="ulima-card p-4 bg-primary-soft/40 border-primary/20 text-xs text-ink-muted leading-relaxed">
              Los bloques ocupados por sesiones ya aceptadas permanecen comprometidos hasta que se
              completen o cancelen.
            </div>
          </aside>
        </div>
      ) : (
        /* Pestaña Excepciones por fecha */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Listado */}
          <div className="lg:col-span-7 space-y-3">
            {(profile.exceptions || []).length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No tienes excepciones registradas"
                description="Si algún día puntual no podrás dictar tutorías (examen, viaje o actividad), regístralo aquí."
              />
            ) : (
              profile.exceptions.map((ex) => {
                const rangeObj = EXCEPTION_RANGES.find((r) => r.value === ex.range);
                return (
                  <div
                    key={ex.id}
                    className="ulima-card p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {formatLongDate(ex.date)} · {rangeObj ? rangeObj.label : ex.range}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {ex.reason || 'Sin motivo indicado'}
                      </p>
                    </div>
                    <Button
                      variant="danger-outline"
                      size="sm"
                      onClick={() => setDeletingExId(ex.id)}
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Quitar
                    </Button>
                  </div>
                );
              })
            )}

            <div className="p-3.5 rounded-card bg-[#FEF5E7] border border-warning/30 text-xs text-warning flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Las sesiones ya aceptadas en fechas bloqueadas por una excepción se cancelarán
                automáticamente con aviso al estudiante.
              </span>
            </div>
          </div>

          {/* Formulario agregar excepción */}
          <form onSubmit={handleAddException} className="lg:col-span-5 ulima-card p-6 space-y-4">
            <h2 className="section-title">Nueva excepción</h2>
            <Input
              label="Fecha"
              type="date"
              min={getTodayIso()}
              value={exDate}
              onChange={(e) => {
                setExDate(e.target.value);
                setExError('');
              }}
              error={exError}
              required
            />
            <Select
              label="Rango horario"
              value={exRange}
              onChange={(e) => setExRange(e.target.value)}
              options={EXCEPTION_RANGES.map((r) => ({ value: r.value, label: r.label }))}
            />
            <Input
              label="Motivo (opcional)"
              value={exReason}
              onChange={(e) => setExReason(e.target.value)}
              placeholder="Ej. Examen parcial de Física II"
            />
            <Button type="submit" loading={saving} className="w-full">
              Agregar excepción
            </Button>
          </form>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingExId)}
        onClose={() => setDeletingExId(null)}
        onConfirm={async () => {
          await removeException(deletingExId);
          setDeletingExId(null);
        }}
        title="¿Eliminar esta excepción?"
        message="Tus bloques recurrentes de esa fecha volverán a mostrarse como disponibles en el directorio."
        confirmLabel="Eliminar"
        loading={saving}
      />
    </div>
  );
}
