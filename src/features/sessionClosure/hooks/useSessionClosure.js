import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { sessionsService } from '../../sessions/services/sessionsService';
import { sessionClosureService } from '../services/sessionClosureService';

/**
 * Custom Hooks (Patrón Facade) para HU-5: Desarrollo y cierre
 */

export function useCloseSession(sessionId) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    studentAttended: true,
    tutorAttended: true,
    durationMinutes: 60,
    workedOn: '',
    pendingTopics: '',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    sessionsService
      .getSessionDetail(sessionId)
      .then((data) => {
        if (!active) return;
        setSession(data);
        if (data) {
          setForm({
            studentAttended: data.attendance?.studentAttended ?? true,
            tutorAttended: data.attendance?.tutorAttended ?? true,
            durationMinutes: data.durationMinutes || 60,
            workedOn: data.closureNotes?.workedOn || '',
            pendingTopics: data.closureNotes?.pendingTopics || '',
          });
        }
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'No pudimos cargar la sesión.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId, toast]);

  const saveDraft = async () => {
    setSaving(true);
    try {
      await sessionClosureService.saveDraft(sessionId, user.id, form);
      toast.info('Borrador guardado.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const submitClose = async (e) => {
    e?.preventDefault();
    setError('');
    if (form.studentAttended && form.tutorAttended && form.workedOn.trim().length < 10) {
      setError('Describe brevemente lo trabajado en la sesión (mínimo 10 caracteres).');
      return;
    }

    setSaving(true);
    try {
      await sessionClosureService.closeSession(sessionId, user.id, form);
      toast.success(
        form.studentAttended && form.tutorAttended
          ? 'Sesión cerrada como realizada. El estudiante ya puede calificarte.'
          : 'Sesión cerrada como «No asistió».'
      );
      navigate(`/sesiones/${sessionId}`);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return {
    session,
    loading,
    saving,
    form,
    setForm,
    error,
    setError,
    saveDraft,
    submitClose,
  };
}

export function useSessionMaterials(sessionId) {
  const { user } = useAuth();
  const toast = useToast();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await sessionsService.getSessionDetail(sessionId);
      setSession(data);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el material de la sesión.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const isTutor = user?.id === session?.tutorId;

  const add = async (payload) => {
    setSaving(true);
    try {
      await sessionClosureService.addMaterial(sessionId, user.id, payload);
      await load();
      toast.success('Enlace agregado al material compartido.');
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const update = async (materialId, payload) => {
    setSaving(true);
    try {
      await sessionClosureService.updateMaterial(sessionId, user.id, materialId, payload);
      await load();
      toast.success('Enlace actualizado.');
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const remove = async (materialId) => {
    setSaving(true);
    try {
      await sessionClosureService.removeMaterial(sessionId, user.id, materialId);
      await load();
      toast.info('Enlace eliminado.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return { session, isTutor, loading, saving, add, update, remove };
}

export function useTutorHoursSummary() {
  const { user } = useAuth();
  const toast = useToast();
  const [dateFrom, setDateFrom] = useState('2026-05-01');
  const [dateTo, setDateTo] = useState('2026-12-31');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    setLoading(true);
    sessionClosureService
      .getTutorHoursSummary(user.id, { dateFrom, dateTo })
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'No pudimos cargar tu resumen de horas.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, dateFrom, dateTo, toast]);

  return { dateFrom, setDateFrom, dateTo, setDateTo, summary, loading };
}
