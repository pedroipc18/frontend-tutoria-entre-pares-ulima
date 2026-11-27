import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Pencil, Trash2 } from 'lucide-react';
import { Button, Select, ConfirmDialog, EmptyState } from '../../../components/ui';
import { Avatar } from '../../../components/common';
import { formatShortDate } from '../../../utils/dateUtils';
import { useMyReviews } from '../hooks/useReviews';
import { ReviewModal } from './ReviewModal';

export function MyReviewsPage() {
  const { reviews, courseFilter, setCourseFilter, loading, saving, remove, reload } =
    useMyReviews();

  const [editingReview, setEditingReview] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const courseOptions = useMemo(() => {
    const map = new Map();
    reviews.forEach((r) => map.set(r.courseCode, r.courseName));
    return Array.from(map.entries()).map(([code, name]) => ({
      value: code,
      label: `${code} · ${name}`,
    }));
  }, [reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Mis calificaciones</h1>
          <p className="text-sm text-ink-muted mt-1">
            Puedes editar o eliminar tus reseñas dentro de los 7 días posteriores al cierre de la
            sesión.
          </p>
        </div>

        <div className="w-full sm:w-60">
          <Select
            aria-label="Filtrar por curso"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            placeholder="Curso: todos"
            options={courseOptions}
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="ulima-card h-32 animate-pulse" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={Star}
          title="Todavía no calificas ninguna sesión"
          description="Cuando una sesión se cierre como realizada podrás calificar al tutor desde Mis sesiones."
          action={
            <Link to="/mis-sesiones">
              <Button>Ver mis sesiones</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <article key={rev.id} className="ulima-card p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <Avatar
                    src={rev.tutorPhoto}
                    firstName={rev.tutorName}
                    lastName=""
                    size="md"
                  />
                  <div>
                    <Link
                      to={`/tutores/${rev.tutorId}`}
                      className="text-base font-bold text-ink hover:text-primary"
                    >
                      {rev.tutorName}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      {rev.courseCode} {rev.courseName} · Sesión del{' '}
                      {formatShortDate(rev.sessionDate)}
                    </p>
                    <div className="flex items-center gap-1 mt-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-4 h-4 ${
                            n <= rev.overallRating ? 'fill-accent text-accent' : 'text-border'
                          }`}
                        />
                      ))}
                      <span className="text-xs font-bold text-ink ml-1">
                        {rev.overallRating}.0
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingReview(rev)}
                    leftIcon={<Pencil className="w-3.5 h-3.5" />}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="sm"
                    onClick={() => setDeletingId(rev.id)}
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Eliminar
                  </Button>
                </div>
              </div>

              <p className="text-sm text-ink leading-relaxed">{rev.comment}</p>

              <div className="flex flex-wrap gap-3 text-xs text-ink-muted pt-1">
                <span>
                  Claridad: <strong className="text-ink">{rev.aspects?.clarity}/5</strong>
                </span>
                <span>
                  Puntualidad: <strong className="text-ink">{rev.aspects?.punctuality}/5</strong>
                </span>
                <span>
                  Dominio: <strong className="text-ink">{rev.aspects?.mastery}/5</strong>
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ReviewModal
        isOpen={Boolean(editingReview)}
        onClose={() => setEditingReview(null)}
        existingReview={editingReview}
        onSaved={() => {
          setEditingReview(null);
          reload();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={async () => {
          await remove(deletingId);
          setDeletingId(null);
        }}
        title="¿Eliminar esta calificación?"
        message="Tu reseña dejará de aparecer en la ficha pública del tutor y se recalculará su promedio."
        confirmLabel="Eliminar"
        loading={saving}
      />
    </div>
  );
}
