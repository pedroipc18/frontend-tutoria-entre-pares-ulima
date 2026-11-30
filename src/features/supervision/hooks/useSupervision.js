import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../../context/ToastContext';
import { supervisionService } from '../services/supervisionService';

/**
 * Custom Hooks (Patrón Facade) para HU-7: Supervisión y métricas
 */

export function useCoordinatorTutors() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    items: [],
    summary: { activos: 0, enRevision: 0, suspendidos: 0 },
    courses: [],
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await supervisionService.getTutorsList({ search, courseCode, status });
      setData(res);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el listado de tutores.');
    } finally {
      setLoading(false);
    }
  }, [search, courseCode, status, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const suspend = async (tutorUserId, payload) => {
    setBusy(true);
    try {
      await supervisionService.suspendTutor(tutorUserId, payload);
      toast.warning('Tutor suspendido. Su ficha fue retirada del directorio.');
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reactivate = async (tutorUserId) => {
    setBusy(true);
    try {
      await supervisionService.reactivateTutor(tutorUserId);
      toast.success('Tutor reactivado correctamente.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return {
    ...data,
    search,
    setSearch: (v) => {
      setSearch(v);
      setPage(1);
    },
    courseCode,
    setCourseCode: (v) => {
      setCourseCode(v);
      setPage(1);
    },
    status,
    setStatus: (v) => {
      setStatus(v);
      setPage(1);
    },
    page,
    setPage,
    loading,
    busy,
    suspend,
    reactivate,
  };
}

export function useCoordinatorTutorDetail(tutorUserId) {
  const toast = useToast();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!tutorUserId) return;
    setLoading(true);
    try {
      const res = await supervisionService.getTutorSupervisionDetail(tutorUserId);
      setDetail(res);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el detalle del tutor.');
    } finally {
      setLoading(false);
    }
  }, [tutorUserId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const suspend = async (payload) => {
    setBusy(true);
    try {
      await supervisionService.suspendTutor(tutorUserId, payload);
      toast.warning('Tutor suspendido. Ya no aparece en el directorio.');
      await load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const reactivate = async () => {
    setBusy(true);
    try {
      await supervisionService.reactivateTutor(tutorUserId);
      toast.success('Tutor reactivado.');
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return { detail, loading, busy, suspend, reactivate };
}

export function useCoordinatorUsers() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    pageSize: 8,
    summary: { totalAccounts: 0, blockedAccounts: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await supervisionService.getUsersList({
        search,
        role,
        status,
        page,
        pageSize: 8,
      });
      setData(res);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el listado de usuarios.');
    } finally {
      setLoading(false);
    }
  }, [search, role, status, page, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleBlock = async (userId) => {
    setBusyId(userId);
    try {
      const nextStatus = await supervisionService.toggleUserBlock(userId);
      toast.info(
        nextStatus === 'bloqueado'
          ? 'Cuenta bloqueada. El usuario no podrá iniciar sesión.'
          : 'Cuenta reactivada correctamente.'
      );
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return {
    ...data,
    search,
    setSearch: (v) => {
      setSearch(v);
      setPage(1);
    },
    role,
    setRole: (v) => {
      setRole(v);
      setPage(1);
    },
    status,
    setStatus: (v) => {
      setStatus(v);
      setPage(1);
    },
    page,
    setPage,
    loading,
    busyId,
    toggleBlock,
  };
}

export function useCoordinatorDashboard() {
  const toast = useToast();
  const [dateFrom, setDateFrom] = useState('2026-05-01');
  const [dateTo, setDateTo] = useState('2026-12-31');
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    supervisionService
      .getDashboardMetrics({ dateFrom, dateTo })
      .then((res) => {
        if (active) setMetrics(res);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'No pudimos cargar las métricas del programa.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dateFrom, dateTo, toast]);

  return { dateFrom, setDateFrom, dateTo, setDateTo, metrics, loading };
}
