import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useToast } from '../../../context/ToastContext';
import { directoryService } from '../services/directoryService';
import {
  addDays,
  getCurrentWeekMondayIso,
  getWeekDates,
  isHourWithinException,
  isSlotInPast,
} from '../../../utils/dateUtils';

/**
 * Custom Hooks (Patrón Facade) para HU-3: Directorio de tutores
 */
export function useFeaturedTutors(limit = 4) {
  const toast = useToast();
  const [featured, setFeatured] = useState([]);
  const [quickCourses, setQuickCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      directoryService.getFeaturedTutors(limit),
      directoryService.getFilterMetadata(),
    ])
      .then(([list, meta]) => {
        if (!active) return;
        setFeatured(list || []);
        setQuickCourses((meta?.courses || []).slice(0, 5));
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'No pudimos cargar los tutores destacados.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [limit, toast]);

  return { featured, quickCourses, loading };
}

export function useDirectory() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [courseCode, setCourseCode] = useState(searchParams.get('curso') || '');
  const [career, setCareer] = useState(searchParams.get('carrera') || '');
  const [modality, setModality] = useState(searchParams.get('modalidad') || '');
  const [day, setDay] = useState(searchParams.get('dia') || '');
  const [sortBy, setSortBy] = useState('promedio');
  const [page, setPage] = useState(1);

  const [catalog, setCatalog] = useState([]);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, pageSize: 8 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    directoryService
      .getFilterMetadata()
      .then((meta) => setCatalog(meta.courses || []))
      .catch(() => {});
  }, []);

  const fetchTutors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await directoryService.searchTutors({
        query,
        courseCode,
        career,
        modality,
        day,
        sortBy,
        page,
        pageSize: 8,
      });
      setResult(data);
    } catch (err) {
      toast.error(err.message || 'No pudimos consultar el directorio de tutores.');
    } finally {
      setLoading(false);
    }
  }, [query, courseCode, career, modality, day, sortBy, page, toast]);

  useEffect(() => {
    fetchTutors();
  }, [fetchTutors]);

  // Sincronizar URL para enlaces compartibles
  useEffect(() => {
    const next = new URLSearchParams();
    if (query.trim()) next.set('q', query.trim());
    if (courseCode) next.set('curso', courseCode);
    if (career) next.set('carrera', career);
    if (modality) next.set('modalidad', modality);
    if (day) next.set('dia', day);
    setSearchParams(next, { replace: true });
  }, [query, courseCode, career, modality, day, setSearchParams]);

  const updateFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearAllFilters = () => {
    setQuery('');
    setCourseCode('');
    setCareer('');
    setModality('');
    setDay('');
    setPage(1);
  };

  return {
    query,
    setQuery: updateFilter(setQuery),
    courseCode,
    setCourseCode: updateFilter(setCourseCode),
    career,
    setCareer: updateFilter(setCareer),
    modality,
    setModality: updateFilter(setModality),
    day,
    setDay: updateFilter(setDay),
    sortBy,
    setSortBy: updateFilter(setSortBy),
    page,
    setPage,
    catalog,
    tutors: result.items,
    total: result.total,
    pageSize: result.pageSize,
    loading,
    clearAllFilters,
  };
}

export function useTutorDetail(tutorUserId) {
  const toast = useToast();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => getCurrentWeekMondayIso());
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [ratingFilter, setRatingFilter] = useState('all');

  const load = useCallback(async () => {
    if (!tutorUserId) return;
    setLoading(true);
    try {
      const data = await directoryService.getTutorDetail(tutorUserId, { weekStart });
      setBundle(data);
    } catch (err) {
      toast.error(err.message || 'No pudimos cargar el detalle del tutor.');
    } finally {
      setLoading(false);
    }
  }, [tutorUserId, weekStart, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const goPrevWeek = () => {
    setWeekStart((prev) => addDays(prev, -7));
    setSelectedSlot(null);
  };

  const goNextWeek = () => {
    setWeekStart((prev) => addDays(prev, 7));
    setSelectedSlot(null);
  };

  // Calcular si la semana consultada tiene al menos un bloque libre
  const hasFreeSlotsInWeek = (() => {
    if (!bundle?.tutor) return false;
    const { weeklyAvailability = [], exceptions = [] } = bundle.tutor;
    const occupied = bundle.occupiedSessions || [];
    const weekDays = getWeekDates(weekStart);

    return weekDays.some((d) =>
      weeklyAvailability
        .filter((b) => b.day === d.key)
        .some((b) => {
          const isEx = exceptions.some(
            (ex) => ex.date === d.iso && isHourWithinException(b.hour, ex.range)
          );
          if (isEx) return false;
          if (isSlotInPast(d.iso, b.hour)) return false;
          const isOcc = occupied.some(
            (s) =>
              s.date === d.iso &&
              (s.endHour ? b.hour >= s.startHour && b.hour < s.endHour : s.startHour === b.hour)
          );
          return !isOcc;
        })
    );
  })();

  const filteredReviews = (bundle?.reviews || []).filter((r) =>
    ratingFilter === 'all' ? true : r.overallRating === Number(ratingFilter)
  );

  return {
    tutor: bundle?.tutor || null,
    isVisibleInDirectory: bundle?.isVisibleInDirectory ?? false,
    occupiedSessions: bundle?.occupiedSessions || [],
    reviews: bundle?.reviews || [],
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
    reload: load,
  };
}
