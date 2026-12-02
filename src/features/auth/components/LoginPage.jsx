import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Mail, RefreshCw } from 'lucide-react';
import { Input, Button, Modal } from '../../../components/ui';
import { useLoginForm } from '../hooks/useAuthForms';

export function LoginPage() {
  const {
    email,
    setEmail,
    password,
    setPassword,
    fieldErrors,
    formError,
    submitting,
    pendingVerification,
    setPendingVerification,
    verificationCode,
    setVerificationCode,
    verifyError,
    setVerifyError,
    verifying,
    resending,
    handleSubmit,
    handleVerifyCode,
    handleResendCode,
  } = useLoginForm();

  const [showPass, setShowPass] = useState(false);

  return (
    <div className="app-container py-10 lg:py-16">
      <div className="max-w-4xl mx-auto ulima-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Columna izquierda informativa — lavanda suave fiel a Screen 1.2 */}
        <div className="md:col-span-5 bg-primary-soft p-8 sm:p-9 flex flex-col justify-center border-b md:border-b-0 md:border-r border-border">
          <div>
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-primary mb-3">
              Universidad de Lima
            </span>
            <h1 className="text-[26px] font-bold text-ink leading-tight">
              Vuelve a tus sesiones de tutoría
            </h1>
            <p className="text-[14px] text-ink-muted mt-3 leading-relaxed">
              Consulta tu agenda, revisa el material compartido por tus tutores o gestiona tu
              disponibilidad semanal desde un solo lugar.
            </p>
          </div>
        </div>

        {/* Columna derecha formulario */}
        <div className="md:col-span-7 p-8 sm:p-10 bg-surface">
          <h2 className="text-2xl font-bold text-ink">Inicia sesión</h2>
          <p className="text-sm text-ink-muted mt-1">
            Usa tu correo institucional de la Universidad de Lima.
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-card bg-[#FDECEC] border border-danger/30 text-danger text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label="Correo institucional"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre.apellido@aloe.ulima.edu.pe"
              error={fieldErrors.email}
              disabled={submitting}
              required
            />

            <Input
              label="Contraseña"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              error={fieldErrors.password}
              disabled={submitting}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="text-ink-muted hover:text-ink p-1"
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <div className="flex items-center justify-end">
              <Link
                to="/recuperar-contrasena"
                className="text-xs font-semibold text-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <Button type="submit" loading={submitting} className="w-full" size="lg">
              {submitting ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </form>

          <p className="mt-6 text-sm text-center text-ink-muted">
            ¿Todavía no tienes cuenta?{' '}
            <Link to="/registro" className="font-semibold text-primary hover:underline">
              Crear cuenta
            </Link>
          </p>
        </div>
      </div>

      {/* Modal para completar verificación si la cuenta aún no verificó su correo */}
      <Modal
        isOpen={Boolean(pendingVerification)}
        onClose={() => setPendingVerification(null)}
        title="Verifica tu correo institucional"
        size="sm"
      >
        <form onSubmit={handleVerifyCode} className="space-y-4 py-1" noValidate>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center mx-auto mb-3">
              <Mail className="w-6 h-6" />
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Ingresa el código de 6 dígitos enviado a{' '}
              <span className="font-semibold text-ink">{pendingVerification?.email}</span> para
              activar tu cuenta e iniciar sesión. Si no lo ves, revisa tu carpeta de Spam o reenvíalo.
            </p>
          </div>

          {pendingVerification?.emailDelivery === 'simulated' &&
            pendingVerification?.simulatedCode && (
              <div className="p-3 rounded-card bg-primary-soft/80 border border-primary/20 text-center text-xs text-ink">
                <span className="block text-ink-muted">
                  Modo de correo simulado — tu código de verificación es:
                </span>
                <span className="inline-block mt-1 text-lg font-bold tracking-[0.25em] text-primary">
                  {pendingVerification.simulatedCode}
                </span>
              </div>
            )}

          <Input
            label="Código de verificación (6 dígitos)"
            inputMode="numeric"
            maxLength={6}
            value={verificationCode}
            onChange={(e) => {
              setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              setVerifyError('');
            }}
            placeholder="000000"
            error={verifyError}
            required
          />

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
            <Button
              variant="secondary"
              size="sm"
              loading={resending}
              onClick={handleResendCode}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Reenviar código
            </Button>
            <Button type="submit" loading={verifying}>
              Verificar y entrar
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
