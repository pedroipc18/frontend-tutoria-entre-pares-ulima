import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, Pencil, Trash2, Link2, Plus } from 'lucide-react';
import { Button, Input, ConfirmDialog, EmptyState } from '../../../components/ui';
import { useSessionMaterials } from '../hooks/useSessionClosure';

export function SharedMaterialsPage() {
  const { sessionId } = useParams();
  const { session, isTutor, loading, saving, add, update, remove } = useSessionMaterials(sessionId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  if (loading) return <div className="ulima-card p-8 animate-pulse h-64" />;
  if (!session) {
    return (
      <EmptyState
        icon={Link2}
        title="Sesión no encontrada"
        description="No existe esta sesión o no tienes permisos para ver su material compartido."
        action={
          <Link to="/mis-sesiones">
            <Button>Volver a mis sesiones</Button>
          </Link>
        }
      />
    );
  }

  const materials = session.materials || [];

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setUrl('');
    setEditingId(null);
    setFormError('');
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description || '');
    setUrl(item.url);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Ingresa un título descriptivo.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(url.trim())) {
      setFormError('El enlace debe comenzar con https:// o http://');
      return;
    }
    setFormError('');
    const ok = editingId
      ? await update(editingId, { title, description, url })
      : await add({ title, description, url });
    if (ok) resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-ink-muted mb-1">
          <Link to="/mis-sesiones" className="hover:text-primary">
            Mis sesiones
          </Link>{' '}
          ›{' '}
          <Link to={`/sesiones/${session.id}`} className="hover:text-primary">
            {session.code}
          </Link>{' '}
          › Material compartido
        </p>
        <h1 className="screen-title">Material compartido</h1>
        <p className="text-sm text-ink-muted mt-1">
          {isTutor
            ? `Visible para ${session.studentName} en el detalle de la sesión ${session.code}. Comparte solo enlaces externos (Drive, pizarra, guías).`
            : `Enlaces compartidos por ${session.tutorName} para la sesión ${session.code} (modo lectura).`}
        </p>
      </div>

      {/* Formulario agregar/editar solo para tutor */}
      {isTutor && (
        <form onSubmit={handleSubmit} className="ulima-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">
              {editingId ? 'Editar enlace compartido' : 'Agregar enlace'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-ink-muted hover:text-primary"
              >
                Cancelar edición
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Guía de integración por partes"
              required
            />
            <Input
              label="Enlace (URL)"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.ulima.edu.pe/..."
              required
            />
          </div>

          <Input
            label="Descripción breve (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej. Diez ejercicios resueltos paso a paso, en PDF."
            error={formError}
          />

          <div className="flex justify-end">
            <Button type="submit" loading={saving} leftIcon={<Plus className="w-4 h-4" />}>
              {editingId ? 'Guardar cambios' : 'Guardar enlace'}
            </Button>
          </div>
        </form>
      )}

      {/* Listado de enlaces */}
      {materials.length === 0 ? (
        <EmptyState
          icon={Link2}
          title="Sin material compartido"
          description={
            isTutor
              ? 'Agrega enlaces a guías, prácticas o pizarras para que el estudiante los revise después.'
              : 'El tutor todavía no ha compartido enlaces de material para esta sesión.'
          }
        />
      ) : (
        <div className="space-y-3">
          {materials.map((item) => (
            <div
              key={item.id}
              className="ulima-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <h3 className="text-base font-bold text-ink">{item.title}</h3>
                {item.description && <p className="text-sm text-ink-muted">{item.description}</p>}
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 break-all"
                >
                  {item.url}
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              {isTutor && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEdit(item)}
                    leftIcon={<Pencil className="w-3.5 h-3.5" />}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="sm"
                    onClick={() => setDeletingId(item.id)}
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Quitar
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={async () => {
          await remove(deletingId);
          setDeletingId(null);
        }}
        title="¿Quitar este enlace?"
        message="El estudiante ya no verá este enlace en el detalle de la sesión."
        confirmLabel="Quitar enlace"
        loading={saving}
      />
    </div>
  );
}
