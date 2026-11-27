import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Trophy, ArrowRight } from 'lucide-react';
import { Select, Button, EmptyState } from '../../../components/ui';
import { Avatar } from '../../../components/common';
import { ULIMA_CAREERS } from '../../../data/dataContract';
import { useTutorRanking } from '../hooks/useReviews';

export function TutorRankingPage() {
  const { courseCode, setCourseCode, career, setCareer, items, courses, loading } =
    useTutorRanking();

  return (
    <div className="app-container py-7 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary mb-1">
            <Trophy className="w-4 h-4 text-accent" />
            Valoraciones verificadas
          </div>
          <h1 className="screen-title">Ranking de tutores</h1>
          <p className="text-sm text-ink-muted mt-1">
            Ordenado por promedio recibido. Solo se listan tutores activos con 5 o más
            calificaciones.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
          <Select
            aria-label="Filtrar ranking por curso"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            placeholder="Todos los cursos"
            options={courses.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }))}
            className="min-w-[220px]"
          />
          <Select
            aria-label="Filtrar ranking por carrera"
            value={career}
            onChange={(e) => setCareer(e.target.value)}
            placeholder="Carrera: todas"
            options={ULIMA_CAREERS}
            className="min-w-[200px]"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ulima-card h-24 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No hay tutores suficientes para este filtro"
          description="El ranking muestra tutores con al menos 5 calificaciones en el curso y carrera seleccionados."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCourseCode('');
                setCareer('');
              }}
            >
              Ver ranking general
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((tutor, index) => {
            const rank = index + 1;
            const rankBadgeStyle =
              rank === 1
                ? 'bg-accent text-white'
                : rank === 2
                ? 'bg-primary text-white'
                : rank === 3
                ? 'bg-primary-soft text-primary'
                : 'bg-bg text-ink-muted border border-border';

            return (
              <div
                key={tutor.userId}
                className="ulima-card-interactive p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full font-bold text-sm flex items-center justify-center shrink-0 ${rankBadgeStyle}`}
                  >
                    {rank}
                  </div>
                  <Avatar
                    src={tutor.photoUrl}
                    firstName={tutor.firstName}
                    lastName={tutor.lastName}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-ink truncate">{tutor.fullName}</h2>
                    <p className="text-xs text-ink-muted truncate">
                      {tutor.career} · {tutor.courses.map((c) => c.courseCode).join(' · ')} ·{' '}
                      {tutor.modality}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                  <div className="text-right">
                    <div className="flex items-center gap-1 justify-end font-bold text-ink">
                      <Star className="w-4 h-4 fill-accent text-accent" />
                      <span>{tutor.averageRating.toFixed(1)}</span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {tutor.reviewCount} reseñas · {tutor.completedSessions} sesiones
                    </p>
                  </div>

                  <Link to={`/tutores/${tutor.userId}`}>
                    <Button
                      variant="secondary"
                      size="sm"
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Ver ficha
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
