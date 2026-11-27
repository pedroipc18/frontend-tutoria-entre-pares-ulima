import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { directoryService } from '../services/directoryService';
import {
  addDays,
  getWeekDates,
  isHourWithinException,
  REFERENCE_WEEK_START,
} from '../../../utils/dateUtils';

/**
 * Custom Hooks (Patrón Facade) para HU-3: Directorio de tutores
 */
export function useFeaturedTutors(limit = 4) {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    directoryService
      .getFeaturedTutors(limit)
      .then((list) => {
        if (active) setFeatured(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [limit]);

  return { featured, loading };
}

export function useDirectory() {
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
    directoryService.getFilterMetadata().then((meta) => setCatalog(meta.courses));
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
    } finally {
      setLoading(false);
    }
  }, [query, courseCode, career, modality, day, sortBy, page]);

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
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(REFERENCE_WEEK_START);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [ratingFilter, setRatingFilter] = useState('all');

  const load = useCallback(async () => {
    if (!tutorUserId) return;
    setLoading(true);
    try {
      const data = await directoryService.getTutorDetail(tutorUserId);
      setBundle(data);
    } finally {
      setLoading(false);
    }
  }, [tutorUserId]);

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
          const isOcc = occupied.some((s) => s.date === d.iso && s.startHour === b.hour);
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
