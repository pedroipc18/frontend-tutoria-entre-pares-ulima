import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Calendar } from 'lucide-react';
import { Modal, Select, Input, Button } from '../../../components/ui';
import { MODALITIES } from '../../../data/dataContract';
import { formatLongDate } from '../../../utils/dateUtils';
import { useSessionRequest } from '../hooks/useSessions';

export function SessionRequestModal({ isOpen, onClose, tutor, selectedSlot, onSuccess }) {
  const navigate = useNavigate();
  const {
    courseCode,
    setCourseCode,
    modality,
    setModality,
    topic,
    setTopic,
    errors,
    setErrors,
    overlapMsg,
    submitting,
    createdSession,
    handleSubmit,
  } = useSessionRequest({ isOpen, tutor, selectedSlot, onSuccess });

  if (!tutor || !selectedSlot) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={createdSession ? 'Solicitud enviada' : 'Solicitar sesión de tutoría'}
      subtitle={
        createdSession
          ? `Código ${createdSession.code}`
          : `Con ${tutor.fullName} · ${formatLongDate(selectedSlot.date)}, ${selectedSlot.hour} a ${selectedSlot.endHour}`
      }
      footer={
        createdSession ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Seguir explorando
            </Button>
            <Button
              onClick={() => {
                onClose();
                navigate('/mis-sesiones');
              }}
            >
              Ir a mis sesiones
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              {overlapMsg ? 'Elegir otro bloque' : 'Cancelar'}
            </Button>
            {!overlapMsg && (
              <Button onClick={handleSubmit} loading={submitting}>
                Enviar solicitud
              </Button>
            )}
          </>
        )
      }
    >
      {createdSession ? (
        <div className="text-center py-4 space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#E8F5EE] text-success flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-sm text-ink leading-relaxed">
            Solicitud enviada a <span className="font-bold">{tutor.fullName}</span>. Te avisaremos
            cuando responda; suele hacerlo en menos de 48 horas.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3.5 rounded-card bg-bg border border-border flex items-center gap-3 text-sm">
            <Calendar className="w-5 h-5 text-primary shrink-0" />
            <div>
              <p className="font-bold text-ink">
                {formatLongDate(selectedSlot.date)} · {selectedSlot.hour} a {selectedSlot.endHour}
              </p>
              <p className="text-xs text-ink-muted">Duración estándar: 60 minutos</p>
            </div>
          </div>

          {overlapMsg && (
            <div
              role="alert"
              className="p-4 rounded-card bg-[#FDECEC] border border-danger/30 text-danger text-sm flex items-start gap-2.5"
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{overlapMsg}</span>
            </div>
          )}

          <Select
            label="Curso"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            options={(tutor.courses || []).map((c) => ({
              value: c.courseCode,
              label: `${c.courseCode} · ${c.courseName}`,
            }))}
            error={errors.courseCode}
            disabled={Boolean(overlapMsg)}
            required
          />

          <div>
            <span className="field-label">Modalidad *</span>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                {
                  value: MODALITIES.REMOTA,
                  label: 'Remota (enlace virtual)',
                  allowed: tutor.modality === MODALITIES.REMOTA || tutor.modality === MODALITIES.AMBAS,
                },
                {
                  value: MODALITIES.PRESENCIAL,
                  label: `Presencial (${tutor.campus || 'Campus'})`,
                  allowed:
                    tutor.modality === MODALITIES.PRESENCIAL || tutor.modality === MODALITIES.AMBAS,
                },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  disabled={!opt.allowed || Boolean(overlapMsg)}
                  onClick={() => setModality(opt.value)}
                  className={`p-3 rounded-card border text-left text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                    modality === opt.value
                      ? 'bg-primary-soft border-primary text-primary'
                      : 'bg-white border-border text-ink hover:bg-bg'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Tema o ejercicios a trabajar"
            multiline
            rows={3}
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setErrors((prev) => ({ ...prev, topic: '' }));
            }}
            placeholder="Ej. Ejercicios de integrales por partes y repaso para la práctica calificada 2."
            error={errors.topic}
            disabled={Boolean(overlapMsg)}
            required
          />
        </form>
      )}
    </Modal>
  );
}
