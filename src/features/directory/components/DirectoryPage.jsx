import React from 'react';
import { Link } from 'react-router-dom';
import { Search, X, SlidersHorizontal, Trophy } from 'lucide-react';
import { Input, Select, Button, EmptyState, Pagination } from '../../../components/ui';
import { TutorCard } from '../../../components/common';
import { MODALITIES, ULIMA_CAREERS, WEEK_DAYS } from '../../../data/dataContract';
import { useDirectory } from '../hooks/useDirectory';

export function DirectoryPage() {
  const {
    query,
    setQuery,
    courseCode,
    setCourseCode,
    career,
    setCareer,
    modality,
    setModality,
    day,
    setDay,
    sortBy,
    setSortBy,
    page,
    setPage,
    catalog,
    tutors,
    total,
    pageSize,
    loading,
    clearAllFilters,
  } = useDirectory();

  const activeChips = [];
  if (query.trim()) {
    activeChips.push({
      key: 'q',
      label: `Búsqueda: «${query.trim()}»`,
      onRemove: () => setQuery(''),
    });
  }
  if (courseCode) {
    activeChips.push({
      key: 'course',
      label: `Curso: ${courseCode}`,
      onRemove: () => setCourseCode(''),
    });
  }
  if (career) {
    activeChips.push({
      key: 'career',
      label: `Carrera: ${career}`,
      onRemove: () => setCareer(''),
    });
  }
  if (modality) {
    activeChips.push({
      key: 'modality',
      label: `Modalidad: ${modality}`,
      onRemove: () => setModality(''),
    });
  }
  if (day) {
    const dayObj = WEEK_DAYS.find((d) => d.key === day);
    activeChips.push({
      key: 'day',
      label: `Día: ${dayObj?.label || day}`,
      onRemove: () => setDay(''),
    });
  }

  return (
    <div className="app-container py-7">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel lateral de filtros */}
        <aside className="lg:col-span-3 ulima-card p-5 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-primary" />
              Filtros
            </h2>
            {activeChips.length > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Limpiar todo
              </button>
            )}
          </div>

          <Input
            label="Buscar"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nombre, curso o tema..."
            leftIcon={<Search className="w-4 h-4" />}
          />

          <Select
            label="Curso"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            placeholder="Todos los cursos"
            options={catalog.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }))}
          />

          <Select
            label="Carrera"
            value={career}
            onChange={(e) => setCareer(e.target.value)}
            placeholder="Todas las carreras"
            options={ULIMA_CAREERS}
          />

          <div>
            <span className="field-label">Modalidad</span>
            <div className="space-y-1.5">
              {[
                { value: '', label: 'Todas' },
                { value: MODALITIES.PRESENCIAL, label: 'Presencial' },
                { value: MODALITIES.REMOTA, label: 'Remota' },
                { value: MODALITIES.AMBAS, label: 'Ambas' },
              ].map((opt) => (
                <label
                  key={opt.value || 'all'}
                  className="flex items-center gap-2 text-sm text-ink cursor-pointer py-0.5"
                >
                  <input
                    type="radio"
                    name="modality"
                    checked={modality === opt.value}
                    onChange={() => setModality(opt.value)}
                    className="text-primary focus:ring-primary"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">Día de atención</span>
            <div className="grid grid-cols-3 gap-1.5">
              {WEEK_DAYS.map((d) => {
                const active = day === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setDay(active ? '' : d.key)}
                    className={`py-1.5 rounded-card text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-ink border-border hover:border-primary/40 hover:text-primary'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>
          </div>

          {activeChips.length > 0 && (
            <Button variant="secondary" size="sm" onClick={clearAllFilters} className="w-full">
              Limpiar filtros
            </Button>
          )}
        </aside>

        {/* Zona de resultados */}
        <section className="lg:col-span-9 space-y-5">
          {/* Cabecera + ordenamiento */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="screen-title">Directorio de tutores</h1>
                <Link
                  to="/ranking"
                  className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-primary bg-primary-soft px-2.5 py-1 rounded-full hover:bg-[#DDD9F4] transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Ver ranking por curso
                </Link>
              </div>
              <p className="text-sm text-ink-muted">
                {loading
                  ? 'Buscando tutores disponibles…'
                  : `${total} ${total === 1 ? 'tutor encontrado' : 'tutores encontrados'}`}
              </p>
            </div>

            <div className="w-full sm:w-60">
              <Select
                aria-label="Ordenar tutores"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                options={[
                  { value: 'promedio', label: 'Ordenar: mejor promedio' },
                  { value: 'disponibilidad', label: 'Ordenar: disponibilidad más próxima' },
                  { value: 'cursos', label: 'Ordenar: mayor n.º de cursos' },
                  { value: 'nombre', label: 'Ordenar: nombre (A–Z)' },
                ]}
              />
            </div>
          </div>

          {/* Chips de filtros activos */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Quitar filtro ${chip.label}`}
                    className="p-0.5 rounded-full hover:bg-primary/15"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-ink-muted hover:text-primary px-2 py-1"
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Resultados / Skeleton / Vacío */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div key={n} className="ulima-card p-5 h-64 animate-pulse bg-white" />
              ))}
            </div>
          ) : tutors.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Ningún tutor coincide con estos filtros"
              description="Prueba quitando el día de atención o busca en otra modalidad para ver más opciones disponibles."
              action={<Button onClick={clearAllFilters}>Quitar filtros</Button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {tutors.map((tutor) => (
                  <TutorCard key={tutor.id} tutor={tutor} />
                ))}
              </div>
              <Pagination
                currentPage={page}
                totalItems={total}
                pageSize={pageSize}
                onPageChange={setPage}
                itemLabel="tutores"
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
