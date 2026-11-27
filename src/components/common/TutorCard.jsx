import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { Avatar } from './Avatar';
import { Button } from '../ui/Button';

const MODALITY_SHORT = {
  remota: 'Remota',
  presencial: 'Presencial',
  ambas: 'Presencial y remota',
};

export function TutorCard({ tutor, to }) {
  const targetUrl = to || `/tutores/${tutor.userId}`;
  const modLabel = MODALITY_SHORT[tutor.modality] || 'Remota';

  return (
    <article className="ulima-card-interactive p-6 flex flex-col items-center text-center h-full">
      <Avatar
        src={tutor.photoUrl}
        firstName={tutor.firstName}
        lastName={tutor.lastName}
        size="lg"
        className="mb-3.5 ring-2 ring-primary-soft"
      />

      <h3 className="text-[16px] font-bold text-ink leading-snug">
        {tutor.firstName} {tutor.lastName}
      </h3>
      <p className="text-[13px] text-ink-muted mt-0.5">
        {tutor.career} · {tutor.cycle} ciclo
      </p>

      {/* Chips de cursos declarados */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3.5">
        {(tutor.courses || []).slice(0, 3).map((course) => (
          <span
            key={course.courseCode}
            className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-primary-soft text-primary"
            title={course.courseName}
          >
            {course.courseCode}
          </span>
        ))}
        {(tutor.courses || []).length > 3 && (
          <span className="px-2 py-0.5 rounded-full text-[12px] font-medium bg-[#EFEFF6] text-ink-muted">
            +{tutor.courses.length - 3}
          </span>
        )}
      </div>

      {/* Calificación y modalidad */}
      <div className="mt-3.5 pt-3 border-t border-border/70 w-full flex flex-col items-center gap-1 text-[13px] text-ink-muted">
        <div className="inline-flex items-center gap-1 font-semibold text-ink">
          <Star className="w-3.5 h-3.5 fill-accent text-accent" />
          <span>{tutor.reviewCount > 0 ? tutor.averageRating.toFixed(1) : 'Nuevo'}</span>
          {tutor.reviewCount > 0 && (
            <span className="font-normal text-ink-muted">
              · {tutor.reviewCount} {tutor.reviewCount === 1 ? 'reseña' : 'reseñas'}
            </span>
          )}
        </div>
        <span className="text-[12px] text-ink-muted">{modLabel}</span>
      </div>

      <div className="mt-auto pt-4 w-full">
        <Link to={targetUrl} className="block">
          <Button variant="secondary" size="sm" className="w-full">
            Ver ficha
          </Button>
        </Link>
      </div>
    </article>
  );
}
