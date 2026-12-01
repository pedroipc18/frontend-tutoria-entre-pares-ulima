import React from 'react';
import { Link } from 'react-router-dom';
import { Camera, Lock, Save } from 'lucide-react';
import { Input, Select, Button } from '../../../components/ui';
import { Avatar } from '../../../components/common';
import { ULIMA_CAREERS, ULIMA_CYCLES, USER_ROLES } from '../../../data/dataContract';
import { useMyAccount } from '../hooks/useAuthForms';

export function MyAccountPage() {
  const {
    user,
    profile,
    profileErrors,
    savingProfile,
    updateProfileField,
    resetProfile,
    saveProfile,
    passwords,
    setPasswords,
    passwordErrors,
    savingPassword,
    savePassword,
  } = useMyAccount();

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb + título */}
      <div>
        <p className="text-xs text-ink-muted mb-1">
          <Link to="/" className="hover:text-primary">
            Inicio
          </Link>{' '}
          › Mi cuenta
        </p>
        <h1 className="screen-title">Mi cuenta</h1>
        <p className="text-sm text-ink-muted mt-1">
          Administra tus datos personales, fotografía de perfil (URL) y credenciales de acceso.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tarjeta izquierda: resumen y foto */}
        <aside className="lg:col-span-4 ulima-card p-6 text-center">
          <Avatar
            src={profile.photoUrl}
            firstName={profile.firstName}
            lastName={profile.lastName}
            size="xl"
            className="mx-auto mb-3"
          />
          <h2 className="text-lg font-bold text-ink">
            {profile.firstName} {profile.lastName}
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">{user.email}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            <span className="badge-pill badge-primary">
              {user.role === USER_ROLES.COORDINADOR ? 'Coordinador' : 'Estudiante'}
            </span>
            {user.isTutor && <span className="badge-pill badge-success">Tutor habilitado</span>}
          </div>

          <div className="mt-5 pt-5 border-t border-border text-left">
            <Input
              label="URL de fotografía"
              value={profile.photoUrl}
              onChange={(e) => updateProfileField('photoUrl', e.target.value)}
              placeholder="https://..."
              hint="Solo URLs de imagen públicas (sin carga física de archivos)."
              error={profileErrors.photoUrl}
              leftIcon={<Camera className="w-4 h-4" />}
            />
          </div>
        </aside>

        {/* Columna derecha: formularios */}
        <div className="lg:col-span-8 space-y-6">
          {/* Datos personales */}
          <form onSubmit={saveProfile} className="ulima-card p-6 space-y-4">
            <h2 className="section-title">Datos personales y de contacto</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nombres"
                value={profile.firstName}
                onChange={(e) => updateProfileField('firstName', e.target.value)}
                error={profileErrors.firstName}
                required
              />
              <Input
                label="Apellidos"
                value={profile.lastName}
                onChange={(e) => updateProfileField('lastName', e.target.value)}
                error={profileErrors.lastName}
                required
              />
            </div>

            {user.role !== USER_ROLES.COORDINADOR && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Carrera"
                  value={profile.career}
                  onChange={(e) => updateProfileField('career', e.target.value)}
                  options={ULIMA_CAREERS}
                  className="sm:col-span-2"
                />
                <Select
                  label="Ciclo"
                  value={profile.cycle}
                  onChange={(e) => updateProfileField('cycle', e.target.value)}
                  options={ULIMA_CYCLES}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Correo institucional"
                value={user.email}
                disabled
                hint="No editable."
              />
              <Input
                label="Celular"
                value={profile.phone}
                onChange={(e) => updateProfileField('phone', e.target.value)}
                placeholder="987 654 321"
                error={profileErrors.phone}
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={resetProfile}>
                Descartar
              </Button>
              <Button type="submit" loading={savingProfile} leftIcon={<Save className="w-4 h-4" />}>
                Guardar cambios
              </Button>
            </div>
          </form>

          {/* Cambiar contraseña */}
          <form onSubmit={savePassword} className="ulima-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              <h2 className="section-title">Cambiar contraseña</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Actual"
                type="password"
                value={passwords.current}
                onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
                error={passwordErrors.current}
                required
              />
              <Input
                label="Nueva"
                type="password"
                value={passwords.next}
                onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                error={passwordErrors.next}
                required
              />
              <Input
                label="Confirmar"
                type="password"
                value={passwords.confirm}
                onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                error={passwordErrors.confirm}
                required
              />
            </div>

            <div className="pt-1 flex justify-end">
              <Button type="submit" variant="secondary" loading={savingPassword}>
                Actualizar contraseña
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
