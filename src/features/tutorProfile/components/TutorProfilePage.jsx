import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Clock,
  Star,
  Inbox,
  Power,
  ShieldAlert,
} from 'lucide-react';
import { Button, Input, Select, ConfirmDialog } from '../../../components/ui';
import { MODALITIES, TUTOR_STATUS, ULIMA_CAMPUSES } from '../../../data/dataContract';
import { formatShortDate } from '../../../utils/dateUtils';
import { useTutorProfile } from '../hooks/useTutorProfile';

export function TutorProfilePage() {
  const {
    user,
    profile,
    stats,
    loading,
    saving,
    hasBio,
    hasCourses,
    hasAvailability,
    missingStepsCount,
    isPublished,
    activate,
    deactivate,
    saveBioModality,
  } = useTutorProfile();

  const [bio, setBio] = useState('');
  const [modality, setModality] = useState(MODALITIES.REMOTA);
  const [campus, setCampus] = useState(ULIMA_CAMPUSES[0]);
  const [bioError, setBioError] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  useEffect(() => {
    if (profile) {
      setBio(profile.bio || '');
      setModality(profile.modality || MODALITIES.REMOTA);
      setCampus(
        profile.campus && profile.campus !== 'Solo atención remota'
          ? profile.campus
          : ULIMA_CAMPUSES[0]
      );
    }
  }, [profile]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-56 bg-border/60 rounded" />
        <div className="h-28 bg-surface border border-border rounded-card" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-surface border border-border rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!bio.trim() || bio.trim().length < 20) {
      setBioError('Escribe una biografía de al menos 20 caracteres sobre tu experiencia.');
      return;
    }
    setBioError('');
    await saveBioModality({ bio, modality, campus });
  };

  const isSuspended = profile?.status === TUTOR_STATUS.SUSPENDIDO;
  const isInactive = !profile || !profile.isActive;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">Inicio › Mi perfil de tutor</p>
          <h1 className="screen-title">Mi perfil de tutor</h1>
          <p className="text-sm text-ink-muted mt-1">
            Al estar activo te comprometes a responder solicitudes en menos de 48 horas y asistir a
            las sesiones aceptadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isInactive && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeactivate(true)}
              leftIcon={<Power className="w-4 h-4" />}
            >
              Desactivarme
            </Button>
          )}
          {isPublished && (
            <Link to={`/tutores/${user.id}`}>
              <Button size="sm" rightIcon={<ExternalLink className="w-4 h-4" />}>
                Ver mi ficha pública
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Estado de publicación — barra blanca con acento lateral fiel a Screen 2.1 */}
      {isSuspended ? (
        <div className="ulima-card border-l-4 border-l-danger p-5 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-danger shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-bold text-danger">Perfil suspendido por coordinación</h2>
            <p className="text-sm text-ink-muted mt-1">
              Motivo registrado: <span className="font-semibold text-ink">{profile.suspensionReason}</span>.
              Tu ficha no aparece en el directorio hasta que coordinación la reactive.
            </p>
          </div>
        </div>
      ) : isInactive ? (
        <div className="ulima-card border-l-4 border-l-primary p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink">Perfil de tutor desactivado</h2>
            <p className="text-sm text-ink-muted mt-1">
              No apareces en el directorio y no puedes recibir nuevas solicitudes de tutoría.
            </p>
          </div>
          <Button onClick={activate} loading={saving}>
            Activarme
          </Button>
        </div>
      ) : missingStepsCount > 0 ? (
        <div className="ulima-card border-l-4 border-l-warning p-5 space-y-3">
          <div className="flex items-center gap-2 text-warning font-bold text-sm">
            <AlertCircle className="w-5 h-5" />
            <span>
              Activo · no publicado. Faltan {missingStepsCount}{' '}
              {missingStepsCount === 1 ? 'paso' : 'pasos'} para aparecer en el directorio.
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {!hasBio && (
              <div className="bg-bg rounded-card border border-border p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Completar biografía</span>
                <span className="text-primary font-bold">Abajo</span>
              </div>
            )}
            {!hasCourses && (
              <div className="bg-bg rounded-card border border-border p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Declarar al menos un curso</span>
                <Link to="/tutor/cursos" className="text-primary font-bold hover:underline">
                  Completar
                </Link>
              </div>
            )}
            {!hasAvailability && (
              <div className="bg-bg rounded-card border border-border p-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Marcar disponibilidad semanal</span>
                <Link to="/tutor/disponibilidad" className="text-primary font-bold hover:underline">
                  Completar
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="ulima-card border-l-4 border-l-success p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-ink">Publicado en el directorio</h2>
              <p className="text-sm text-ink-muted">
                Desde el {formatShortDate(profile.publishedAt)} · apareces en las búsquedas de{' '}
                <span className="font-semibold text-ink">
                  {profile.courses.map((c) => c.courseCode).join(', ')}
                </span>
                .
              </p>
            </div>
          </div>
          <span className="badge-pill badge-success self-start sm:self-center">Perfil activo</span>
        </div>
      )}

      {/* Métricas del tutor */}
      {!isInactive && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/tutor/cursos" className="ulima-card-interactive p-5 block">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <span>Cursos declarados</span>
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{stats.coursesCount}</p>
              <p className="text-xs text-ink-muted mt-1 truncate">
                {profile.courses.length > 0
                  ? profile.courses.map((c) => c.courseCode).join(' · ')
                  : 'Agrega tus cursos'}
              </p>
            </Link>

            <Link to="/tutor/disponibilidad" className="ulima-card-interactive p-5 block">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <span>Horas semanales</span>
                <Clock className="w-4 h-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{stats.weeklyHours} h</p>
              <p className="text-xs text-ink-muted mt-1">
                en {stats.weeklyHours} bloques de 60 minutos
              </p>
            </Link>

            <div className="ulima-card p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <span>Promedio recibido</span>
                <Star className="w-4 h-4 text-accent fill-accent" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">
                {stats.reviewCount > 0 ? stats.averageRating.toFixed(1) : '—'}
              </p>
              <p className="text-xs text-ink-muted mt-1">
                sobre {stats.reviewCount} {stats.reviewCount === 1 ? 'calificación' : 'calificaciones'}
              </p>
            </div>

            <Link to="/tutor/solicitudes" className="ulima-card-interactive p-5 block">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <span>Solicitudes pendientes</span>
                <Inbox className="w-4 h-4 text-warning" />
              </div>
              <p className="text-3xl font-bold text-ink mt-2">{stats.pendingRequestsCount}</p>
              <p className="text-xs text-ink-muted mt-1">
                {stats.pendingRequestsCount > 0 ? 'Requieren respuesta' : 'Al día'}
              </p>
            </Link>
          </div>

          {/* Checklist de publicación */}
          <div className="ulima-card p-5">
            <h2 className="text-sm font-bold text-ink mb-3">
              Requisitos para mantener la ficha publicada
            </h2>
            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <span
                className={`badge-pill ${hasBio ? 'badge-success' : 'badge-warning'}`}
              >
                {hasBio ? '✓' : '!'} Biografía completada
              </span>
              <span
                className={`badge-pill ${hasCourses ? 'badge-success' : 'badge-warning'}`}
              >
                {hasCourses ? '✓' : '!'} Al menos un curso declarado
              </span>
              <span
                className={`badge-pill ${hasAvailability ? 'badge-success' : 'badge-warning'}`}
              >
                {hasAvailability ? '✓' : '!'} Disponibilidad semanal marcada
              </span>
            </div>
          </div>

          {/* Formulario Biografía, Modalidad y Sede */}
          <form onSubmit={handleSaveDetails} className="ulima-card p-6 space-y-5">
            <div>
              <h2 className="section-title">Presentación y modalidad de atención</h2>
              <p className="text-sm text-ink-muted mt-0.5">
                Esta información aparece en tu ficha pública del directorio.
              </p>
            </div>

            <Input
              label="Biografía y enfoque de enseñanza"
              multiline
              rows={4}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                setBioError('');
              }}
              placeholder="Cuéntales a otros estudiantes tu ciclo, metodología y cómo sueles estructurar tus sesiones..."
              error={bioError}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="field-label">Modalidad de atención *</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: MODALITIES.PRESENCIAL, label: 'Presencial' },
                    { value: MODALITIES.REMOTA, label: 'Remota' },
                    { value: MODALITIES.AMBAS, label: 'Ambas' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setModality(opt.value)}
                      className={`h-10 rounded-card text-xs font-semibold border transition-colors ${
                        modality === opt.value
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-ink border-border hover:bg-bg'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <Select
                label="Sede / punto de encuentro preferido"
                value={modality === MODALITIES.REMOTA ? 'Solo atención remota' : campus}
                onChange={(e) => setCampus(e.target.value)}
                options={ULIMA_CAMPUSES}
                disabled={modality === MODALITIES.REMOTA}
                hint={
                  modality === MODALITIES.REMOTA
                    ? 'Aplica cuando atiendes de forma presencial o en ambas modalidades.'
                    : 'Lugar sugerido en Campus Monterrico.'
                }
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={saving}>
                Guardar presentación
              </Button>
            </div>
          </form>
        </>
      )}

      <ConfirmDialog
        isOpen={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={async () => {
          await deactivate();
          setConfirmDeactivate(false);
        }}
        title="¿Desactivar perfil de tutor?"
        message="Dejarás de aparecer en el directorio y no recibirás nuevas solicitudes. Podrás reactivarte en cualquier momento conservando tus cursos y disponibilidad."
        confirmLabel="Sí, desactivarme"
        loading={saving}
      />
    </div>
  );
}
