import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Input, Button } from '../../../components/ui';
import { useRecoverPassword } from '../hooks/useAuthForms';

export function RecoverPasswordPage() {
  const {
    step,
    setStep,
    email,
    setEmail,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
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
                Ingresa tu correo institucional y simularemos el enlace para restablecer tu
                contraseña.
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
              Enviar enlace de recuperación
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
              Enviamos el enlace de recuperación (simulado) a{' '}
              <span className="font-semibold text-ink">{email}</span>. En esta entrega 100 %
              frontend puedes continuar directamente al paso de nueva contraseña.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Cambiar correo
              </Button>
              <Button onClick={() => setStep(3)}>Ingresar nueva contraseña</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={saveNewPassword} className="space-y-4">
            <div className="text-center">
              <h2 className="text-xl font-bold text-ink">Define tu nueva contraseña</h2>
              <p className="text-sm text-ink-muted mt-1">Cuenta: {email}</p>
            </div>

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
