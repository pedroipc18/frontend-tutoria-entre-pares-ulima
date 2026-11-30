import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

export function useLoginForm() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      if (user.role === USER_ROLES.COORDINADOR) {
        navigate('/coordinador/tablero', { replace: true });
      } else {
        navigate('/directorio', { replace: true });
      }
    } catch (err) {
      setFormError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setFieldErrors({});
    setFormError('');
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    fieldErrors,
    formError,
    submitting,
    handleSubmit,
    fillDemo,
  };
}

export function useRegisterForm() {
  const { registerStudent, registerCoordinator } = useAuth();
  const toast = useToast();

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
  const [createdEmail, setCreatedEmail] = useState('');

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
      if (mode === 'coordinador') {
        await registerCoordinator(values);
      } else {
        await registerStudent(values);
      }
      setCreatedEmail(values.email.trim().toLowerCase());
      toast.success('Cuenta creada correctamente.');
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

  return {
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
  };
}

export function useRecoverPassword() {
  const toast = useToast();
  const [step, setStep] = useState(1); // 1: correo, 2: enviado, 3: nueva contraseña
  const [email, setEmail] = useState('');
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const sendRecovery = async (e) => {
    e?.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Ingresa un correo institucional válido.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordRecovery(email);
      setRecoveryToken(res?.recoveryToken || '');
      setStep(2);
      toast.info('Enlace de recuperación generado.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const saveNewPassword = async (e) => {
    e.preventDefault();
    setError('');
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
      await authService.resetPasswordWithToken(email, newPassword, recoveryToken);
      toast.success('Contraseña actualizada. Ya puedes iniciar sesión.');
      setStep(4);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
