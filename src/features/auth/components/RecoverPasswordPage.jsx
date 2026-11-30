import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft, RefreshCw } from 'lucide-react';
import { Input, Button } from '../../../components/ui';
import { useRecoverPassword } from '../hooks/useAuthForms';

export function RecoverPasswordPage() {
  const {
    step,
    setStep,
    email,
    setEmail,
    code,
    setCode,
    simulatedCode,
    emailDelivery,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    codeError,
    setCodeError,
    submitting,
    sendRecovery,
    saveNewPassword,
  } = useRecoverPassword();

  const passwordStrength =
    newPassword.length >= 10
      ? { label: 'Segura', tone: 'text-success' }
      : newPassword.length >= 8
      ? { label: 'Aceptable', tone: 'text-warning' }
      : { label: 'Mínimo 8 caracteres', tone: 'text-ink-muted' };

  return (
    <div className="app-container py-12">
      <div className="max-w-lg mx-auto ulima-card p-7 sm:p-9">
        {/* Indicador de pasos */}
        <div className="flex items-center justify-center gap-2 text-xs font-semibold text-ink-muted mb-6">
          {[1, 2, 3].map((n) => (
            <React.Fragment key={n}>
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center ${
                  step >= n ? 'bg-primary text-white' : 'bg-bg border border-border text-ink-muted'
                }`}
              >
                {n}
              </span>
              {n < 3 && <span className="w-8 h-px bg-border" />}
            </React.Fragment>
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={sendRecovery} className="space-y-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-ink">Recupera tu acceso</h1>
              <p className="text-sm text-ink-muted mt-1">
                Ingresa tu correo institucional y te enviaremos un código de 6 dígitos para
                restablecer tu contraseña.
              </p>
            </div>

            <Input
              label="Correo institucional"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="camila.quispe@aloe.ulima.edu.pe"
              error={error}
              required
            />

            <Button type="submit" loading={submitting} className="w-full">
              Enviar código de verificación
            </Button>

            <div className="text-center pt-1">
              <Link
                to="/iniciar-sesion"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver al inicio de sesión
              </Link>
            </div>
          </form>
        )}

        {step === 2 && (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center mx-auto">
              <Mail className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-ink">Revisa tu correo</h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {emailDelivery !== 'simulated'
                ? 'Enviamos un código de 6 dígitos a '
                : 'Generamos un código de verificación de 6 dígitos (envío simulado) para '}
              <span className="font-semibold text-ink">{email}</span>. El código vence en 15
              minutos.
              {emailDelivery !== 'simulated' &&
                ' Si no lo encuentras en tu bandeja principal, revisa Correo no deseado / Spam.'}
            </p>

            {emailDelivery === 'simulated' && simulatedCode && (
              <div className="p-3.5 rounded-card bg-primary-soft/80 border border-primary/20 text-xs text-ink">
                <span className="block text-ink-muted">
                  Modo de correo simulado — tu código de recuperación es:
                </span>
                <span className="inline-block mt-1 text-xl font-bold tracking-[0.25em] text-primary">
                  {simulatedCode}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Cambiar correo
              </Button>
              <Button onClick={() => setStep(3)}>Ingresar código y contraseña</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={saveNewPassword} className="space-y-4" noValidate>
            <div className="text-center">
              <h2 className="text-xl font-bold text-ink">Define tu nueva contraseña</h2>
              <p className="text-sm text-ink-muted mt-1">Cuenta: {email}</p>
            </div>

            {emailDelivery === 'simulated' && simulatedCode && (
              <div className="p-2.5 rounded-card bg-primary-soft/70 border border-primary/20 text-center text-xs text-ink-muted">
                Código simulado activo:{' '}
                <span className="font-bold tracking-widest text-primary">{simulatedCode}</span>
              </div>
            )}

            <Input
              label="Código de verificación (6 dígitos)"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setCodeError('');
              }}
              placeholder="000000"
              error={codeError}
              required
            />

            <div>
              <Input
                label="Nueva contraseña"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                required
              />
              <p className={`text-xs font-semibold mt-1 ${passwordStrength.tone}`}>
                Seguridad: {passwordStrength.label}
              </p>
            </div>

            <Input
              label="Confirmar nueva contraseña"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite la contraseña"
              error={error}
              required
            />

            <Button type="submit" loading={submitting} className="w-full">
              Guardar contraseña
            </Button>

            <div className="text-center">
              <button
                type="button"
                disabled={submitting}
                onClick={sendRecovery}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reenviar código
              </button>
            </div>
          </form>
        )}

        {step === 4 && (
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-success flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-ink">Contraseña actualizada</h2>
            <p className="text-sm text-ink-muted">
              Ya puedes iniciar sesión con tu nueva contraseña en el programa de Tutorías entre
              Pares.
            </p>
            <Link to="/iniciar-sesion" className="inline-block">
              <Button>Ir a iniciar sesión</Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
