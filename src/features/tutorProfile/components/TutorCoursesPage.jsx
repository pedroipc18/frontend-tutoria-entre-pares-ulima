import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, BookOpen } from 'lucide-react';
import {
  Button,
  Input,
  Select,
  Modal,
  ConfirmDialog,
  EmptyState,
  Badge,
} from '../../../components/ui';
import { COURSE_LEVELS } from '../../../data/dataContract';
import { useTutorProfile } from '../hooks/useTutorProfile';

export function TutorCoursesPage() {
  const { profile, catalog, loading, saving, saveCourse, deleteCourse, activate } =
    useTutorProfile();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deletingCode, setDeletingCode] = useState(null);

  const [form, setForm] = useState({
    courseCode: '',
    level: COURSE_LEVELS[2],
    experience: '',
  });
  const [errors, setErrors] = useState({});

  const courses = profile?.courses || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.courseCode.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q) ||
        c.experience.toLowerCase().includes(q)
    );
  }, [courses, search]);

  const availableCatalogOptions = useMemo(() => {
    const taken = new Set(courses.map((c) => c.courseCode));
    return catalog
      .filter((c) => !taken.has(c.code) || c.code === editingCourse?.courseCode)
      .map((c) => ({ value: c.code, label: `${c.code} · ${c.name}` }));
  }, [catalog, courses, editingCourse]);

  const openNew = () => {
    setEditingCourse(null);
    setForm({
      courseCode: availableCatalogOptions[0]?.value || '',
      level: COURSE_LEVELS[2],
      experience: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditingCourse(course);
    setForm({
      courseCode: course.courseCode,
      level: course.level,
      experience: course.experience,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.courseCode) errs.courseCode = 'Selecciona un curso.';
    if (!form.level) errs.level = 'Indica tu nivel de dominio.';
    if (!form.experience.trim() || form.experience.trim().length < 10) {
      errs.experience = 'Describe brevemente tu experiencia en este curso (mínimo 10 caracteres).';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const ok = await saveCourse(form, editingCourse?.courseCode || null);
    if (ok) setModalOpen(false);
  };

  if (loading) {
    return <div className="ulima-card p-8 animate-pulse h-64" />;
  }

  if (!profile || !profile.isActive) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Activa tu perfil de tutor primero"
        description="Para declarar los cursos que enseñas debes activar tu perfil de tutor."
        action={
          <Button onClick={activate} loading={saving}>
            Activarme como tutor
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            <Link to="/tutor/perfil" className="hover:text-primary">
              Mi perfil de tutor
            </Link>{' '}
            › Mis cursos
          </p>
          <h1 className="screen-title">Mis cursos</h1>
          <p className="text-sm text-ink-muted mt-1">
            {courses.length} {courses.length === 1 ? 'curso declarado' : 'cursos declarados'}. Los
            estudiantes te encontrarán en el directorio por estos códigos.
          </p>
        </div>

        <Button
          onClick={openNew}
          disabled={availableCatalogOptions.length === 0}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Agregar curso
        </Button>
      </div>

      {courses.length > 0 && (
        <div className="max-w-md">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar curso por código o nombre: «FI202»"
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
      )}

      {courses.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="Todavía no declaras cursos"
          description="Agrega los cursos que dominas para aparecer en el directorio y recibir solicitudes."
          action={<Button onClick={openNew}>Agregar mi primer curso</Button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Sin coincidencias"
          description="No encontramos cursos declarados con ese texto."
          action={
            <Button variant="secondary" onClick={() => setSearch('')}>
              Limpiar búsqueda
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((course) => (
            <div
              key={course.courseCode}
              className="ulima-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">{course.courseCode}</Badge>
                  <h2 className="text-base font-bold text-ink">{course.courseName}</h2>
                  <Badge tone="neutral">{course.level}</Badge>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">{course.experience}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEdit(course)}
                  leftIcon={<Pencil className="w-3.5 h-3.5" />}
                >
                  Editar
                </Button>
                <Button
                  variant="danger-outline"
                  size="sm"
                  onClick={() => setDeletingCode(course.courseCode)}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                >
                  Quitar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal agregar / editar curso */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCourse ? `Editar ${editingCourse.courseCode}` : 'Agregar curso a mi ficha'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {editingCourse ? 'Guardar cambios' : 'Agregar curso'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Select
            label="Curso del catálogo ULima"
            value={form.courseCode}
            onChange={(e) => setForm((f) => ({ ...f, courseCode: e.target.value }))}
            options={availableCatalogOptions}
            disabled={Boolean(editingCourse)}
            error={errors.courseCode}
            required
          />

          <Select
            label="Nivel declarado"
            value={form.level}
            onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
            options={COURSE_LEVELS}
            error={errors.level}
            required
          />

          <Input
            label="Experiencia y temas que dominas"
            multiline
            rows={3}
            value={form.experience}
            onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
            placeholder="Ej. Aprobé el curso con 18, cuento con guías de ejercicios para parciales y finales."
            error={errors.experience}
            required
          />
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingCode)}
        onClose={() => setDeletingCode(null)}
        onConfirm={async () => {
          await deleteCourse(deletingCode);
          setDeletingCode(null);
        }}
        title={`¿Quitar ${deletingCode} de tus cursos?`}
        message="Dejarás de aparecer en las búsquedas del directorio para este curso. Las sesiones ya programadas no se eliminarán."
        confirmLabel="Quitar curso"
        loading={saving}
      />
    </div>
  );
}
