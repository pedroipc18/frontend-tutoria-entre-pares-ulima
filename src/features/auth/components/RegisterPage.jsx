import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Shield } from 'lucide-react';
import { Input, Select, Button, Modal } from '../../../components/ui';
import { ULIMA_CAREERS, ULIMA_CYCLES } from '../../../data/dataContract';
import { useRegisterForm } from '../hooks/useAuthForms';

export function RegisterPage() {
  const navigate = useNavigate();
  const {
    mode,
    setMode,
    values,
    updateField,
    errors,
    formError,
    submitting,
    createdEmail,
    setCreatedEmail,
    handleSubmit,
  } = useRegisterForm();

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <div className="app-container py-10">
      <div className="max-w-2xl mx-auto ulima-card p-6 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div>
            <h1 className="screen-title">Crea tu cuenta</h1>
            <p className="text-sm text-ink-muted mt-1">
              Accede al directorio de tutores o registra tu perfil con tu correo ULima.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-bg border border-border self-start">
            <button
              type="button"
              onClick={() => setMode('estudiante')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                mode === 'estudiante' ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Estudiante
            </button>
            <button
              type="button"
              onClick={() => setMode('coordinador')}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                mode === 'coordinador' ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              Por invitación
            </button>
          </div>
        </div>

        {mode === 'coordinador' && (
          <div className="mt-5 p-3.5 rounded-card bg-primary-soft/70 border border-primary/20 text-xs text-ink flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div>
              Registro exclusivo para coordinadores del programa. Código demo disponible:{' '}
              <code className="font-bold text-primary">ULIMA-COORD-2026</code>
            </div>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mt-5 p-3.5 rounded-card bg-[#FDECEC] border border-danger/30 text-danger text-sm flex items-start gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {errorCount > 0 && !formError && (
          <div
            role="alert"
            className="mt-5 p-3 rounded-card bg-[#FEF5E7] border border-warning/30 text-warning text-xs font-semibold"
          >
            Revisa {errorCount} {errorCount === 1 ? 'campo' : 'campos'} antes de continuar.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nombres"
              value={values.firstName}
              onChange={(e) => updateField('firstName', e.target.value)}
              placeholder="Ej. Camila Andrea"
              error={errors.firstName}
              required
            />
            <Input
              label="Apellidos"
              value={values.lastName}
              onChange={(e) => updateField('lastName', e.target.value)}
              placeholder="Ej. Quispe Andrade"
              error={errors.lastName}
              required
            />
          </div>

          <Input
            label="Correo institucional"
            type="email"
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder={
              mode === 'coordinador'
                ? 'nombre.apellido@ulima.edu.pe'
                : 'nombre.apellido@aloe.ulima.edu.pe'
            }
            hint={
              mode === 'coordinador'
                ? 'Usa tu correo administrativo @ulima.edu.pe'
                : 'Usa tu correo @aloe.ulima.edu.pe'
            }
            error={errors.email}
            required
          />

          {mode === 'estudiante' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="Carrera"
                value={values.career}
                onChange={(e) => updateField('career', e.target.value)}
                options={ULIMA_CAREERS}
                placeholder="Selecciona carrera"
                error={errors.career}
                className="sm:col-span-2"
                required
              />
              <Select
                label="Ciclo"
                value={values.cycle}
                onChange={(e) => updateField('cycle', e.target.value)}
                options={ULIMA_CYCLES}
                placeholder="Ciclo"
                error={errors.cycle}
                required
              />
            </div>
          ) : (
            <Input
              label="Código de invitación"
              value={values.invitationCode}
              onChange={(e) => updateField('invitationCode', e.target.value)}
              placeholder="ULIMA-COORD-2026"
              error={errors.invitationCode}
              required
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contraseña"
              type="password"
              value={values.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder="Mínimo 8 caracteres"
              error={errors.password}
              required
            />
            <Input
              label="Confirmar contraseña"
              type="password"
              value={values.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              placeholder="Repite tu contraseña"
              error={errors.confirmPassword}
              required
            />
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 text-sm text-ink-muted cursor-pointer">
              <input
                type="checkbox"
                checked={values.acceptTerms}
                onChange={(e) => updateField('acceptTerms', e.target.checked)}
                className="mt-1 rounded border-border text-primary focus:ring-primary"
              />
              <span>
                Acepto las normas de convivencia y términos del Programa de Tutorías entre Pares
                de la Universidad de Lima.
              </span>
            </label>
            {errors.acceptTerms && (
              <p className="mt-1 text-xs font-medium text-danger">{errors.acceptTerms}</p>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              ¿Ya tienes cuenta?{' '}
              <Link to="/iniciar-sesion" className="font-semibold text-primary hover:underline">
                Iniciar sesión
              </Link>
            </p>
            <Button type="submit" loading={submitting} size="lg">
              Crear cuenta
            </Button>
          </div>
        </form>
      </div>

      {/* Modal cuenta creada */}
      <Modal
        isOpen={Boolean(createdEmail)}
        onClose={() => {
          setCreatedEmail('');
          navigate(mode === 'coordinador' ? '/coordinador/tablero' : '/directorio');
        }}
        title="Cuenta creada"
        size="sm"
      >
        <div className="text-center py-2">
          <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-success flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">
            Simulamos el envío de verificación a{' '}
            <span className="font-semibold text-ink">{createdEmail}</span>. Tu cuenta ya está
            lista para usar en la plataforma.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button
              onClick={() => {
                setCreatedEmail('');
                navigate(mode === 'coordinador' ? '/coordinador/tablero' : '/directorio');
              }}
            >
              {mode === 'coordinador' ? 'Ir al panel del coordinador' : 'Ir al directorio'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
