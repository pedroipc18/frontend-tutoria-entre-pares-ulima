import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Star,
  MapPin,
  Video,
  Globe,
  BookOpen,
  CalendarX,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { Button, Badge, Select, EmptyState } from '../../../components/ui';
import { Avatar, AvailabilityGrid } from '../../../components/common';
import { useAuth } from '../../../context/AuthContext';
import { MODALITY_LABELS } from '../../../data/dataContract';
import { formatLongDate, formatShortDate, addDays } from '../../../utils/dateUtils';
import { useTutorDetail } from '../hooks/useDirectory';
import { SessionRequestModal } from '../../sessions/components/SessionRequestModal';

export function TutorDetailPage() {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isCoordinator } = useAuth();

  const {
    tutor,
    isVisibleInDirectory,
    occupiedSessions,
    reviews,
    filteredReviews,
    ratingFilter,
    setRatingFilter,
    loading,
    weekStart,
    goPrevWeek,
    goNextWeek,
    hasFreeSlotsInWeek,
    selectedSlot,
    setSelectedSlot,
    reload,
  } = useTutorDetail(tutorId);

  const [requestModalOpen, setRequestModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="app-container py-8 space-y-5 animate-pulse">
        <div className="h-36 ulima-card" />
        <div className="h-72 ulima-card" />
      </div>
    );
  }

  if (!tutor || (!isVisibleInDirectory && user?.id !== tutor.userId && !isCoordinator)) {
    return (
      <div className="app-container py-12">
        <EmptyState
          icon={CalendarX}
          title="Ficha no disponible"
          description="El tutor no existe o su perfil ya no está publicado en el directorio."
          action={
            <Link to="/directorio">
              <Button>Volver al directorio</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isOwnProfile = user?.id === tutor.userId;
  const canBook = isAuthenticated && !isCoordinator && !isOwnProfile;

  // Distribución de reseñas y promedios por aspecto (HU-6)
  const ratingCounts = [5, 4, 3, 2, 1].map((score) => ({
    score,
    count: reviews.filter((r) => r.overallRating === score).length,
  }));

  const aspectAvg = (key) => {
    if (reviews.length === 0) return '—';
    const sum = reviews.reduce((acc, r) => acc + (r.aspects?.[key] || r.overallRating), 0);
    return (sum / reviews.length).toFixed(1);
  };

  const handleContinueRequest = () => {
    if (!isAuthenticated) {
      navigate('/iniciar-sesion');
      return;
    }
    setRequestModalOpen(true);
  };

  const primaryCourseCode = tutor.courses[0]?.courseCode;

  return (
    <div className="app-container py-7 space-y-6">
      {/* Breadcrumb */}
      <p className="text-xs text-ink-muted">
        <Link to="/" className="hover:text-primary">
          Inicio
        </Link>{' '}
        ›{' '}
        <Link to="/directorio" className="hover:text-primary">
          Directorio
        </Link>{' '}
        › {tutor.fullName}
      </p>

      {/* Cabecera de la ficha del tutor */}
      <section className="ulima-card p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <Avatar
              src={tutor.photoUrl}
              firstName={tutor.firstName}
              lastName={tutor.lastName}
              size="xl"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="screen-title">{tutor.fullName}</h1>
                {isOwnProfile && <Badge tone="primary">Tu ficha pública</Badge>}
              </div>
              <p className="text-sm text-ink-muted font-medium">
                {tutor.career} · {tutor.cycle} ciclo
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted pt-1">
                <span className="inline-flex items-center gap-1.5">
                  {tutor.modality === 'remota' ? (
                    <Video className="w-4 h-4 text-primary" />
                  ) : tutor.modality === 'presencial' ? (
                    <MapPin className="w-4 h-4 text-primary" />
                  ) : (
                    <Globe className="w-4 h-4 text-primary" />
                  )}
                  {MODALITY_LABELS[tutor.modality]}
                </span>
                {tutor.modality !== 'remota' && tutor.campus && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                    {tutor.campus}
                  </span>
                )}
              </div>

              <p className="text-[15px] text-ink leading-relaxed max-w-2xl pt-2">{tutor.bio}</p>
            </div>
          </div>

          {/* Promedio destacado */}
          <div className="shrink-0 bg-bg border border-border rounded-card px-5 py-4 text-center min-w-[140px]">
            <div className="flex items-center justify-center gap-1.5 text-3xl font-bold text-ink">
              <Star className="w-6 h-6 fill-accent text-accent" />
              {tutor.reviewCount > 0 ? tutor.averageRating.toFixed(1) : '—'}
            </div>
            <p className="text-xs text-ink-muted mt-1">
              {tutor.reviewCount} {tutor.reviewCount === 1 ? 'reseña' : 'reseñas'}
            </p>
            <p className="text-[11px] text-ink-muted">
              {tutor.completedSessionsCount} sesiones cerradas
            </p>
          </div>
        </div>

        {/* Cursos que enseña */}
        <div className="mt-6 pt-6 border-t border-border">
          <h2 className="text-sm font-bold text-ink flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-primary" />
            Cursos que enseña ({tutor.courses.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tutor.courses.map((c) => (
              <div key={c.courseCode} className="p-4 rounded-card bg-bg border border-border/80">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="primary">{c.courseCode}</Badge>
                  <span className="text-[11px] font-semibold text-ink-muted">{c.level}</span>
                </div>
                <h3 className="text-sm font-bold text-ink mt-2">{c.courseName}</h3>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{c.experience}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Disponibilidad de la semana (HU-3 / HU-4) */}
      <section className="ulima-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="section-title">
              {canBook ? 'Elige un bloque disponible' : 'Disponibilidad semanal'}
            </h2>
            <p className="text-sm text-ink-muted">
              {canBook
                ? 'Haz clic sobre cualquier bloque libre para solicitar una sesión de tutoría.'
                : !isAuthenticated
                ? 'Inicia sesión con tu cuenta ULima para solicitar una sesión sobre un bloque libre.'
                : 'Vista de consulta de horarios disponibles.'}
            </p>
          </div>

          {!isAuthenticated && (
            <Link to="/iniciar-sesion">
              <Button size="sm" leftIcon={<Lock className="w-3.5 h-3.5" />}>
                Iniciar sesión para solicitar
              </Button>
            </Link>
          )}
        </div>

        {!hasFreeSlotsInWeek ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                Semana del {formatShortDate(weekStart)} — {formatShortDate(addDays(weekStart, 5))}
              </span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={goPrevWeek}>
                  ‹ Semana anterior
                </Button>
                <Button variant="secondary" size="sm" onClick={goNextWeek}>
                  Semana siguiente ›
                </Button>
              </div>
            </div>
            <EmptyState
              icon={CalendarX}
              title="No hay bloques libres esta semana"
              description={`${tutor.firstName} no cuenta con bloques disponibles en el rango consultado (puede tener excepciones registradas o todos los horarios ocupados).`}
              action={
                <Button onClick={goNextWeek}>
                  Ver semana del {formatShortDate(addDays(weekStart, 7))}
                </Button>
              }
              secondaryAction={
                primaryCourseCode && (
                  <Link to={`/directorio?curso=${primaryCourseCode}`}>
                    <Button variant="secondary">Ver otros tutores de {primaryCourseCode}</Button>
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            <AvailabilityGrid
              weekStartIso={weekStart}
              onPrevWeek={goPrevWeek}
              onNextWeek={goNextWeek}
              weeklyAvailability={tutor.weeklyAvailability}
              exceptions={tutor.exceptions}
              occupiedSessions={occupiedSessions}
              selectedSlot={selectedSlot}
              onSelectSlot={canBook ? setSelectedSlot : null}
              readOnly={!canBook}
              compactHours
            />

            {selectedSlot && canBook && (
              <div className="p-4 rounded-card bg-primary-soft border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-ink">
                  <span className="font-bold text-primary">Bloque elegido:</span>{' '}
                  {formatLongDate(selectedSlot.date)}, {selectedSlot.hour} a {selectedSlot.endHour}{' '}
                  · modalidad {tutor.modality === 'ambas' ? 'a elegir' : tutor.modality}
                </div>
                <Button
                  onClick={handleContinueRequest}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continuar con la solicitud
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Sección de Reseñas y Valoraciones (HU-6) */}
      <section className="ulima-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Reseñas de estudiantes</h2>
            <p className="text-sm text-ink-muted">
              Valoraciones emitidas únicamente tras sesiones cerradas como realizadas.
            </p>
          </div>

          {reviews.length > 0 && (
            <div className="w-48">
              <Select
                aria-label="Filtrar reseñas por puntaje"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                options={[
                  { value: 'all', label: 'Puntaje: todos' },
                  { value: '5', label: '5 estrellas' },
                  { value: '4', label: '4 estrellas' },
                  { value: '3', label: '3 estrellas' },
                  { value: '2', label: '2 estrellas' },
                  { value: '1', label: '1 estrella' },
                ]}
              />
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-ink-muted py-4">
            Este tutor todavía no recibe calificaciones. Sé el primero tras completar una sesión.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Resumen estadístico */}
            <div className="lg:col-span-4 space-y-4">
              <div className="p-4 rounded-card bg-bg border border-border">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold text-ink">
                    {tutor.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-ink-muted">de 5.0</span>
                </div>
                <div className="flex items-center gap-0.5 mt-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= Math.round(tutor.averageRating)
                          ? 'fill-accent text-accent'
                          : 'text-border'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-ink-muted mt-1">{reviews.length} reseñas verificadas</p>

                {/* Distribución por puntaje */}
                <div className="mt-4 space-y-1.5">
                  {ratingCounts.map(({ score, count }) => {
                    const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                    return (
                      <div key={score} className="flex items-center gap-2 text-xs">
                        <span className="w-3 font-semibold text-ink">{score}</span>
                        <div className="flex-1 h-2 bg-border/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-ink-muted">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Promedio por aspectos */}
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Claridad', val: aspectAvg('clarity') },
                  { label: 'Puntualidad', val: aspectAvg('punctuality') },
                  { label: 'Dominio', val: aspectAvg('mastery') },
                ].map((item) => (
                  <div key={item.label} className="p-3 rounded-card bg-bg border border-border">
                    <p className="text-[11px] font-semibold text-ink-muted">{item.label}</p>
                    <p className="text-lg font-bold text-primary mt-0.5">{item.val}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Listado de comentarios */}
            <div className="lg:col-span-8 space-y-3">
              {filteredReviews.length === 0 ? (
                <p className="text-sm text-ink-muted py-6 text-center bg-bg rounded-card border border-border">
                  No hay reseñas con el puntaje seleccionado.
                </p>
              ) : (
                filteredReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-4 rounded-card border border-border bg-white space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-ink">{rev.studentName}</p>
                        <p className="text-xs text-ink-muted">
                          {rev.courseCode} {rev.courseName} · {formatShortDate(rev.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${
                              n <= rev.overallRating ? 'fill-accent text-accent' : 'text-border'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-ink leading-relaxed">{rev.comment}</p>
                  </article>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Modal de solicitud de sesión (HU-4) */}
      <SessionRequestModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        tutor={tutor}
        selectedSlot={selectedSlot}
        onSuccess={() => {
          setSelectedSlot(null);
          reload();
        }}
      />
    </div>
  );
}
