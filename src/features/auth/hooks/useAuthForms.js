import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { authService } from '../services/authService';
import {
  COORDINATOR_EMAIL_REGEX,
  INSTITUTIONAL_EMAIL_REGEX,
  USER_ROLES,
} from '../../../data/dataContract';

/**
 * Custom Hooks (Patrón Facade) para HU-1: Cuenta y acceso
 */

const AUTH_PATHS = ['/iniciar-sesion', '/registro', '/recuperar-contrasena'];

/**
 * Ruta a la que se intentaba entrar antes del login (la guarda ProtectedRoute).
 * Solo se aceptan rutas internas de la app, nunca URLs externas.
 */
function getReturnPath(location) {
  const from = location.state?.from;
  if (!from || typeof from.pathname !== 'string') return null;
  const path = `${from.pathname}${typeof from.search === 'string' ? from.search : ''}`;
  if (!path.startsWith('/') || path.startsWith('//') || AUTH_PATHS.includes(from.pathname)) return null;
  return path;
}

function homeFor(user) {
  return user?.role === USER_ROLES.COORDINADOR ? '/coordinador/tablero' : '/directorio';
}

export function useLoginForm() {
  const { login, verifyEmail } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnPath = getReturnPath(location);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Verificación pendiente si la cuenta fue registrada pero no verificada aún
  const [pendingVerification, setPendingVerification] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Ingresa tu correo institucional.';
    } else if (!email.includes('@')) {
      errors.email = 'Ingresa un correo electrónico válido.';
    }
    if (!password) {
      errors.password = 'Ingresa tu contraseña.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { user } = await login(email, password);
      toast.success(`Bienvenido(a), ${user.firstName.split(' ')[0]}.`);
      // Vuelve a la página que se quería abrir (p. ej. el enlace de la sala virtual)
      navigate(returnPath || homeFor(user), { replace: true });
    } catch (err) {
      setFormError(err.message || 'No se pudo iniciar sesión.');
      if (err.code === 'EMAIL_NOT_VERIFIED') {
        setPendingVerification({
          email: email.trim().toLowerCase(),
          simulatedCode: '',
          emailDelivery: 'real',
        });
        setVerificationCode('');
        setVerifyError('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    setVerifyError('');
    const clean = verificationCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setVerifyError('Ingresa el código numérico de 6 dígitos.');
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyEmail(pendingVerification.email, clean);
      setPendingVerification(null);
      toast.success(`Correo verificado. Bienvenido(a), ${result.user.firstName.split(' ')[0]}.`);
      navigate(returnPath || homeFor(result.user), { replace: true });
    } catch (err) {
      setVerifyError(err.message || 'No se pudo verificar el código.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingVerification?.email) return;
    setResending(true);
    setVerifyError('');
    try {
      const res = await authService.resendVerificationCode(pendingVerification.email);
      setPendingVerification((prev) => ({
        ...prev,
        simulatedCode: res.verificationCode || '',
        emailDelivery: res.emailDelivery || 'simulated',
      }));
      toast.info(res.message || 'Nuevo código enviado a tu correo.');
    } catch (err) {
      toast.error(err.message || 'No se pudo reenviar el código.');
    } finally {
      setResending(false);
    }
  };

  return {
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
  };
}

export function useRegisterForm() {
  const { registerStudent, registerCoordinator, verifyEmail } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('estudiante'); // 'estudiante' | 'coordinador'
  const [values, setValues] = useState({
    firstName: '',
    lastName: '',
    email: '',
    studentCode: '',
    career: '',
    cycle: '',
    phone: '',
    invitationCode: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Estado de verificación de correo por código de 6 dígitos
  const [pendingVerification, setPendingVerification] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const updateField = (name, val) => {
    setValues((prev) => ({ ...prev, [name]: val }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (!values.firstName.trim()) next.firstName = 'Ingresa tus nombres.';
    if (!values.lastName.trim()) next.lastName = 'Ingresa tus apellidos.';

    if (!values.email.trim()) {
      next.email = 'Ingresa tu correo institucional.';
    } else if (
      mode === 'estudiante' &&
      !INSTITUTIONAL_EMAIL_REGEX.test(values.email.trim())
    ) {
      next.email = 'Debe terminar en @aloe.ulima.edu.pe';
    } else if (
      mode === 'coordinador' &&
      !COORDINATOR_EMAIL_REGEX.test(values.email.trim())
    ) {
      next.email = 'Debe terminar en @ulima.edu.pe';
    }

    if (mode === 'estudiante') {
      if (!values.career) next.career = 'Selecciona tu carrera.';
      if (!values.cycle) next.cycle = 'Selecciona tu ciclo actual.';
    } else {
      if (!values.invitationCode.trim()) {
        next.invitationCode = 'Ingresa el código de invitación del programa.';
      }
    }

    if (!values.password || values.password.length < 8) {
      next.password = 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (values.password !== values.confirmPassword) {
      next.confirmPassword = 'Las contraseñas no coinciden.';
    }
    if (!values.acceptTerms) {
      next.acceptTerms = 'Debes aceptar los términos del programa.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res =
        mode === 'coordinador'
          ? await registerCoordinator(values)
          : await registerStudent(values);

      setPendingVerification({
        email: res.email || values.email.trim().toLowerCase(),
        simulatedCode: res.verificationCode || '',
        emailDelivery: res.emailDelivery || 'simulated',
      });
      setVerificationCode('');
      setVerifyError('');
      toast.info('Te enviamos un código de 6 dígitos para verificar tu correo.');
    } catch (err) {
      const msg = err.message || 'No pudimos completar el registro.';
      setFormError(msg);
      if (err.status === 409 || err.code === 'EMAIL_ALREADY_REGISTERED') {
        setErrors((prev) => ({ ...prev, email: msg }));
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCode = async (e) => {
    e?.preventDefault();
    setVerifyError('');
    const clean = verificationCode.trim();
    if (!/^\d{6}$/.test(clean)) {
      setVerifyError('Ingresa el código numérico de 6 dígitos.');
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyEmail(pendingVerification.email, clean);
      setPendingVerification(null);
      toast.success('Correo verificado. ¡Bienvenido(a) al programa!');
      navigate(
        result.user?.role === USER_ROLES.COORDINADOR ? '/coordinador/tablero' : '/directorio',
        { replace: true }
      );
    } catch (err) {
      setVerifyError(err.message || 'No se pudo verificar el código.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingVerification?.email) return;
    setResending(true);
    setVerifyError('');
    try {
      const res = await authService.resendVerificationCode(pendingVerification.email);
      setPendingVerification((prev) => ({
        ...prev,
        simulatedCode: res.verificationCode || '',
        emailDelivery: res.emailDelivery || 'simulated',
      }));
      toast.info(res.message || 'Nuevo código de verificación generado.');
    } catch (err) {
      toast.error(err.message || 'No se pudo reenviar el código.');
    } finally {
      setResending(false);
    }
  };

  return {
    mode,
    setMode,
    values,
    updateField,
    errors,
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
  };
}

export function useRecoverPassword() {
  const toast = useToast();
  const [step, setStep] = useState(1); // 1: correo, 2: código enviado, 3: ingresar código + nueva contraseña, 4: listo
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [simulatedCode, setSimulatedCode] = useState('');
  const [emailDelivery, setEmailDelivery] = useState('simulated');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sendRecovery = async (e) => {
    e?.preventDefault();
    setError('');
    setCodeError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Ingresa un correo institucional válido.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordRecovery(email);
      setSimulatedCode(res?.recoveryCode || res?.recoveryToken || '');
      setEmailDelivery(res?.emailDelivery || 'simulated');
      setCode('');
      setStep(2);
      toast.info(res?.message || 'Código de recuperación de 6 dígitos generado.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const saveNewPassword = async (e) => {
    e.preventDefault();
    setError('');
    setCodeError('');

    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setCodeError('Ingresa el código numérico de 6 dígitos enviado a tu correo.');
      return;
    }
    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPasswordWithToken(email, newPassword, cleanCode);
      toast.success('Contraseña actualizada. Ya puedes iniciar sesión.');
      setStep(4);
    } catch (err) {
      if (err.code === 'INVALID_RESET_TOKEN' || err.code === 'RESET_CODE_EXPIRED') {
        setCodeError(err.message);
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
  };
}

export function useMyAccount() {
  const { user, updateCurrentUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    career: user?.career || '',
    cycle: user?.cycle || '',
    phone: user?.phone || '',
    photoUrl: user?.photoUrl || '',
  });

  useEffect(() => {
    if (!user) return;
    setProfile({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      career: user.career || '',
      cycle: user.cycle || '',
      phone: user.phone || '',
      photoUrl: user.photoUrl || '',
    });
  }, [user]);
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const updateProfileField = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    setProfileErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const resetProfile = () => {
    setProfile({
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      career: user?.career || '',
      cycle: user?.cycle || '',
      phone: user?.phone || '',
      photoUrl: user?.photoUrl || '',
    });
    setProfileErrors({});
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!profile.firstName.trim()) errs.firstName = 'El nombre es obligatorio.';
    if (!profile.lastName.trim()) errs.lastName = 'Los apellidos son obligatorios.';
    if (profile.photoUrl.trim() && !/^https?:\/\//i.test(profile.photoUrl.trim())) {
      errs.photoUrl = 'Ingresa una URL válida que comience con http:// o https://';
    }
    const phoneDigits = profile.phone.replace(/\s+/g, '');
    if (phoneDigits && !/^(9\d{8}|\d{7})$/.test(phoneDigits)) {
      errs.phone = 'Ingresa un celular de 9 dígitos que empiece con 9 o un fijo de 7 dígitos.';
    }
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    try {
      const updated = await authService.updateAccount(user.id, profile);
      updateCurrentUser(updated);
      toast.success('Datos de tu cuenta actualizados correctamente.');
    } catch (err) {
      toast.error(err.message || 'No pudimos guardar los cambios.');
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!passwords.current) errs.current = 'Ingresa tu contraseña actual.';
    if (!passwords.next || passwords.next.length < 8) {
      errs.next = 'La nueva contraseña debe tener al menos 8 caracteres.';
    }
    if (passwords.next !== passwords.confirm) {
      errs.confirm = 'Las contraseñas no coinciden.';
    }
    setPasswordErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPassword(true);
    try {
      await authService.changePassword(user.id, passwords.current, passwords.next);
      setPasswords({ current: '', next: '', confirm: '' });
      toast.success('Contraseña actualizada correctamente.');
    } catch (err) {
      setPasswordErrors({ current: err.message });
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return {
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
  };
}
