import React from 'react';
import { Star } from 'lucide-react';
import { Modal, Input, Button } from '../../../components/ui';
import { formatShortDate } from '../../../utils/dateUtils';
import { useReviewForm } from '../hooks/useReviews';

function StarRow({ value, onChange, size = 'md', label }) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={`${size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'} ${
              n <= value ? 'fill-accent text-accent' : 'text-border hover:text-accent/60'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

const RATING_TEXT = {
  1: 'Deficiente',
  2: 'Regular',
  3: 'Buena',
  4: 'Muy buena',
  5: 'Excelente',
};

export function ReviewModal({ isOpen, onClose, session = null, existingReview = null, onSaved }) {
  const {
    overallRating,
    setOverallRating,
    clarity,
    setClarity,
    punctuality,
    setPunctuality,
    mastery,
    setMastery,
    comment,
    setComment,
    error,
    setError,
    saving,
    handleSubmit,
  } = useReviewForm({ isOpen, session, existingReview, onSaved });

  if (!session && !existingReview) return null;

  const tutorName = existingReview?.tutorName || session?.tutorName;
  const courseLabel = existingReview
    ? `${existingReview.courseCode} ${existingReview.courseName}`
    : `${session.courseCode} ${session.courseName}`;
  const dateLabel = formatShortDate(existingReview?.sessionDate || session?.date);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={existingReview ? 'Editar calificación' : 'Califica tu sesión'}
      subtitle={`${tutorName} · ${courseLabel} · ${dateLabel}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Más tarde
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            {existingReview ? 'Guardar cambios' : 'Enviar calificación'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Calificación general */}
        <div className="text-center py-3 bg-bg rounded-card border border-border">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
            Puntaje general
          </p>
          <div className="flex justify-center">
            <StarRow
              value={overallRating}
              onChange={setOverallRating}
              size="lg"
              label="Puntaje general"
            />
          </div>
          <p className="text-xs font-semibold text-primary mt-1.5">
            {overallRating} de 5 · {RATING_TEXT[overallRating]}
          </p>
        </div>

        {/* Aspectos */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Claridad al explicar</span>
            <StarRow value={clarity} onChange={setClarity} label="Claridad" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Puntualidad</span>
            <StarRow value={punctuality} onChange={setPunctuality} label="Puntualidad" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Dominio del tema</span>
            <StarRow value={mastery} onChange={setMastery} label="Dominio del tema" />
          </div>
        </div>

        <Input
          label="Comentario"
          multiline
          rows={3}
          value={comment}
          onChange={(e) => {
            setComment(e.target.value);
            setError('');
          }}
          placeholder="Ej. Explicó con calma y nos dejó ejercicios para practicar. Llegó puntual y muy bien preparada."
          error={error}
          required
        />
      </form>
    </Modal>
  );
}
