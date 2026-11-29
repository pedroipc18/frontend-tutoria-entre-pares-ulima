import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { reviewsService } from '../services/reviewsService';

/**
 * Custom Hooks (Patrón Facade) para HU-6: Valoraciones y Ranking
 */

export function useReviewForm({ isOpen, session, existingReview, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();

  const [overallRating, setOverallRating] = useState(5);
  const [clarity, setClarity] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [mastery, setMastery] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (existingReview) {
      setOverallRating(existingReview.overallRating);
      setClarity(existingReview.aspects?.clarity || existingReview.overallRating);
      setPunctuality(existingReview.aspects?.punctuality || existingReview.overallRating);
      setMastery(existingReview.aspects?.mastery || existingReview.overallRating);
      setComment(existingReview.comment || '');
    } else {
      setOverallRating(5);
      setClarity(5);
      setPunctuality(5);
      setMastery(5);
      setComment('');
    }
    setError('');
  }, [isOpen, existingReview, session]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (comment.trim().length < 10) {
      setError('Cuéntanos brevemente cómo fue la sesión (mínimo 10 caracteres).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        sessionId: session?.id || existingReview?.sessionId,
        overallRating,
        aspects: { clarity, punctuality, mastery },
        comment,
      };
      if (existingReview) {
        await reviewsService.updateReview(user.id, existingReview.id, payload);
        toast.success('Calificación actualizada.');
      } else {
        await reviewsService.createReview(user.id, payload);
        toast.success('¡Gracias! Tu calificación fue publicada en la ficha del tutor.');
      }
      onSaved?.();
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return {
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
  };
}

export function useMyReviews() {
  const { user } = useAuth();
  const toast = useToast();

  const [courseFilter, setCourseFilter] = useState('');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const list = await reviewsService.getStudentReviews(user.id, courseFilter);
      setReviews(list);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar tus calificaciones.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, courseFilter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (reviewId) => {
    setSaving(true);
    try {
      await reviewsService.deleteReview(user.id, reviewId);
      toast.info('Calificación eliminada.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return {
    reviews,
    courseFilter,
    setCourseFilter,
    loading,
    saving,
    remove,
    reload: load,
  };
}

export function useTutorRanking() {
  const toast = useToast();
  const [courseCode, setCourseCode] = useState('MA101');
  const [career, setCareer] = useState('');
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    reviewsService
      .getTutorRanking({ courseCode, career, minReviews: 5 })
      .then((res) => {
        if (!active) return;
        setItems(res.items || []);
        setCourses(res.courses || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'No pudimos cargar el ranking de tutores.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseCode, career, toast]);

  return {
    courseCode,
    setCourseCode,
    career,
    setCareer,
    items,
    courses,
    loading,
  };
}
