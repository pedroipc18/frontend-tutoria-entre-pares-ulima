import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { sessionsService } from '../services/sessionsService';
import { MODALITIES, SESSION_STATUS } from '../../../data/dataContract';

/**
 * Custom Hooks (Patrón Facade) para HU-4: Agenda y solicitudes de sesiones
 */

export function useSessionRequest({ isOpen, tutor, selectedSlot, onSuccess }) {
  const { user } = useAuth();
  const toast = useToast();

  const [courseCode, setCourseCode] = useState('');
  const [modality, setModality] = useState(MODALITIES.REMOTA);
  const [topic, setTopic] = useState('');
  const [errors, setErrors] = useState({});
  const [overlapMsg, setOverlapMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdSession, setCreatedSession] = useState(null);

  useEffect(() => {
    if (!isOpen || !tutor || !selectedSlot) return;
    setCourseCode(tutor.courses?.[0]?.courseCode || '');
    setModality(
      tutor.modality === MODALITIES.PRESENCIAL ? MODALITIES.PRESENCIAL : MODALITIES.REMOTA
    );
    setTopic('');
    setErrors({});
    setOverlapMsg('');
    setCreatedSession(null);

    if (user?.id) {
      sessionsService
        .checkOverlap({
          studentId: user.id,
          tutorId: tutor.userId,
          date: selectedSlot.date,
          startHour: selectedSlot.hour,
        })
        .then((res) => {
          if (res.hasConflict) setOverlapMsg(res.message);
        })
        .catch((err) => {
          setOverlapMsg(err.message || '');
        });
    }
  }, [isOpen, tutor, selectedSlot, user?.id]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const errs = {};
    if (!courseCode) errs.courseCode = 'Selecciona el curso que deseas reforzar.';
    if (!topic.trim() || topic.trim().length < 8) {
      errs.topic = 'Describe el tema o ejercicios que deseas trabajar (mínimo 8 caracteres).';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const ses = await sessionsService.createSessionRequest({
        studentId: user.id,
        tutorId: tutor.userId,
        courseCode,
        topic,
        modality,
        date: selectedSlot.date,
        startHour: selectedSlot.hour,
      });
      setCreatedSession(ses);
      toast.success('Solicitud enviada al tutor. Te avisaremos cuando responda.');
      onSuccess?.(ses);
    } catch (err) {
      setOverlapMsg(err.message || 'No pudimos enviar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    courseCode,
    setCourseCode,
    modality,
    setModality,
    topic,
    setTopic,
    errors,
    setErrors,
    overlapMsg,
    submitting,
    createdSession,
    handleSubmit,
  };
}

export function useMySessions() {
  const { user, activeMode } = useAuth();
  const toast = useToast();

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [filters, setFilters] = useState({
    status: '',
    courseCode: '',
    dateFrom: '',
    dateTo: '',
  });

  const viewMode = activeMode === 'tutor' ? 'tutor' : 'estudiante';

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const list = await sessionsService.getSessionsForUser(user.id, viewMode, filters);
      setSessions(list);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar tus sesiones.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, viewMode, filters, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const upcoming = sessions.filter((s) =>
    [SESSION_STATUS.PROGRAMADA, SESSION_STATUS.PENDIENTE, SESSION_STATUS.HORARIO_PROPUESTO].includes(
      s.status
    )
  );

  const history = sessions.filter((s) =>
    [
      SESSION_STATUS.REALIZADA,
      SESSION_STATUS.NO_ASISTIO,
      SESSION_STATUS.CANCELADA,
      SESSION_STATUS.RECHAZADA,
    ].includes(s.status)
  );

  const cancelSession = async (sessionId, reason) => {
    setBusyId(sessionId);
    try {
      await sessionsService.cancelSession(sessionId, user.id, reason);
      toast.info('Sesión cancelada. El bloque horario quedó nuevamente libre.');
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const respondProposal = async (sessionId, accept) => {
    setBusyId(sessionId);
    try {
      await sessionsService.respondToProposedSlot(sessionId, user.id, accept);
      toast.success(
        accept
          ? 'Horario propuesto aceptado. La sesión quedó programada.'
          : 'Horario alternativo rechazado.'
      );
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return {
    viewMode,
    sessions,
    upcoming,
    history,
    loading,
    busyId,
    filters,
    setFilters,
    cancelSession,
    respondProposal,
    reload: load,
  };
}

export function useTutorRequests() {
  const { user } = useAuth();
  const toast = useToast();

  const [bundle, setBundle] = useState({
    pending: [],
    counts: { pending: 0, accepted: 0, rejected: 0 },
    tutorProfile: null,
    allSessions: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await sessionsService.getTutorRequests(user.id);
      setBundle(data);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar tus solicitudes.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const accept = async (sessionId) => {
    setBusyId(sessionId);
    try {
      await sessionsService.acceptRequest(sessionId, user.id);
      toast.success('Solicitud aceptada. La sesión ya figura en tu agenda.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (sessionId, reason) => {
    setBusyId(sessionId);
    try {
      await sessionsService.rejectRequest(sessionId, user.id, reason);
      toast.info('Solicitud rechazada con motivo registrado.');
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const propose = async (sessionId, payload) => {
    setBusyId(sessionId);
    try {
      await sessionsService.proposeAlternative(sessionId, user.id, payload);
      toast.success('Propuesta de horario alternativo enviada al estudiante.');
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  return {
    ...bundle,
    loading,
    busyId,
    accept,
    reject,
    propose,
    reload: load,
  };
}

export function useSessionDetail(sessionId) {
  const { user } = useAuth();
  const toast = useToast();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const data = await sessionsService.getSessionDetail(sessionId);
      setSession(data);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el detalle de la sesión.');
    } finally {
      setLoading(false);
    }
  }, [sessionId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (reason) => {
    setBusy(true);
    try {
      const updated = await sessionsService.cancelSession(sessionId, user.id, reason);
      setSession(updated);
      toast.info('Sesión cancelada correctamente.');
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const respondProposal = async (accept) => {
    setBusy(true);
    try {
      const updated = await sessionsService.respondToProposedSlot(sessionId, user.id, accept);
      setSession(updated);
      toast.success(accept ? 'Horario confirmado.' : 'Propuesta rechazada.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return {
    session,
    loading,
    busy,
    cancel,
    respondProposal,
    reload: load,
  };
}
