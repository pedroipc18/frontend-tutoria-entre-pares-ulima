import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { tutorProfileService } from '../services/tutorProfileService';
import { TUTOR_STATUS } from '../../../data/dataContract';

/**
 * Custom Hook (Patrón Facade) para HU-2: Ficha y disponibilidad del tutor.
 */
export function useTutorProfile() {
  const { user, updateCurrentUser } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [profileBundle, coursesCatalog] = await Promise.all([
        tutorProfileService.getMyProfile(user.id),
        tutorProfileService.getCatalog(),
      ]);
      setData(profileBundle);
      setCatalog(coursesCatalog);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar tu perfil de tutor.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const profile = data?.profile || null;
  const stats = data?.stats || {
    coursesCount: 0,
    weeklyHours: 0,
    averageRating: 0,
    reviewCount: 0,
    pendingRequestsCount: 0,
  };

  const hasBio = Boolean(profile?.bio?.trim());
  const hasCourses = (profile?.courses?.length || 0) > 0;
  const hasAvailability = (profile?.weeklyAvailability?.length || 0) > 0;
  const missingStepsCount = [hasBio, hasCourses, hasAvailability].filter((v) => !v).length;
  const isPublished =
    Boolean(profile?.isActive) &&
    profile?.status !== TUTOR_STATUS.SUSPENDIDO &&
    hasBio &&
    hasCourses &&
    hasAvailability;

  const activate = async () => {
    setSaving(true);
    try {
      await tutorProfileService.activateAsTutor(user.id);
      updateCurrentUser({ isTutor: true });
      await load();
      toast.success('Perfil de tutor activado. Completa tus datos para aparecer en el directorio.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async () => {
    setSaving(true);
    try {
      await tutorProfileService.deactivateTutor(user.id);
      await load();
      toast.info('Perfil de tutor desactivado. Ya no aparecerás en el directorio.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveBioModality = async (payload) => {
    setSaving(true);
    try {
      await tutorProfileService.updateBioAndModality(user.id, payload);
      await load();
      toast.success('Biografía y modalidad actualizadas.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveCourse = async (courseData, editingCode = null) => {
    setSaving(true);
    try {
      await tutorProfileService.upsertCourse(user.id, courseData, editingCode);
      await load();
      toast.success(editingCode ? 'Curso actualizado.' : 'Curso agregado a tu ficha.');
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteCourse = async (courseCode) => {
    setSaving(true);
    try {
      await tutorProfileService.removeCourse(user.id, courseCode);
      await load();
      toast.info(`Curso ${courseCode} retirado de tu ficha.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveAvailability = async (blocks) => {
    setSaving(true);
    try {
      await tutorProfileService.saveWeeklyAvailability(user.id, blocks);
      await load();
      toast.success('Disponibilidad semanal guardada correctamente.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const addException = async (exceptionData) => {
    setSaving(true);
    try {
      const { cancelledCount } = await tutorProfileService.addException(user.id, exceptionData);
      await load();
      if (cancelledCount > 0) {
        toast.warning(
          `Excepción registrada. Se cancelaron ${cancelledCount} sesión(es) programada(s) en esa fecha.`
        );
      } else {
        toast.success('Excepción por fecha agregada.');
      }
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const removeException = async (exceptionId) => {
    setSaving(true);
    try {
      await tutorProfileService.removeException(user.id, exceptionId);
      await load();
      toast.info('Excepción eliminada.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return {
    user,
    profile,
    stats,
    catalog,
    scheduledSessions: data?.scheduledSessions || [],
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
    saveCourse,
    deleteCourse,
    saveAvailability,
    addException,
    removeException,
    reload: load,
  };
}
