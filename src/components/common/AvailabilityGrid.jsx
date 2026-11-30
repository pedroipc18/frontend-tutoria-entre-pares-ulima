import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { TIME_BLOCKS } from '../../data/dataContract';
import {
  formatShortDate,
  getEndHour,
  getWeekDates,
  isHourWithinException,
  isSlotInPast,
} from '../../utils/dateUtils';

/**
 * Grilla de disponibilidad semanal alineada a Tema4_Mockups_f.pdf (Screens 2.5, 3.2, 4.4)
 */
export function AvailabilityGrid({
  weekStartIso,
  onPrevWeek,
  onNextWeek,
  weeklyAvailability = [],
  exceptions = [],
  occupiedSessions = [],
  selectedSlot = null,
  onSelectSlot = null,
  readOnly = false,
  compactHours = false,
}) {
  const weekDays = getWeekDates(weekStartIso);
  const availSet = new Set(weeklyAvailability.map((b) => `${b.day}|${b.hour}`));

  const hoursToRender = compactHours
    ? TIME_BLOCKS.filter(
        (h) =>
          weeklyAvailability.some((b) => b.hour === h) ||
          ['08:00', '09:00', '16:00', '17:00'].includes(h)
      )
    : TIME_BLOCKS;

  const getSlotState = (dayObj, hour) => {
    const isRecurring = availSet.has(`${dayObj.key}|${hour}`);
    if (!isRecurring) return { status: 'unavailable', label: '' };

    const matchingException = exceptions.find(
      (ex) => ex.date === dayObj.iso && isHourWithinException(hour, ex.range)
    );
    if (matchingException) {
      return {
        status: 'unavailable',
        label: 'Excepción',
        reason: matchingException.reason || 'No atiende en esta fecha',
      };
    }

    const isOccupied = occupiedSessions.some(
      (s) =>
        s.date === dayObj.iso &&
        ['programada', 'pendiente', 'horario_propuesto'].includes(s.status) &&
        (s.endHour ? hour >= s.startHour && hour < s.endHour : s.startHour === hour)
    );
    if (isOccupied) return { status: 'occupied', label: 'Ocupado' };

    if (isSlotInPast(dayObj.iso, hour)) {
      return {
        status: 'unavailable',
        label: 'Pasado',
        reason: 'Este bloque horario ya pasó',
      };
    }

    if (selectedSlot && selectedSlot.date === dayObj.iso && selectedSlot.hour === hour) {
      return { status: 'selected', label: 'Elegido' };
    }

    return { status: 'free', label: 'Libre' };
  };

  const weekEndIso = weekDays[weekDays.length - 1]?.iso;

  return (
    <div className="space-y-3.5">
      {(onPrevWeek || onNextWeek) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          {onPrevWeek ? (
            <button
              type="button"
              onClick={onPrevWeek}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-card border border-border bg-white text-[13px] font-semibold text-ink hover:border-primary/40 hover:text-primary transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Semana anterior
            </button>
          ) : (
            <span />
          )}

          <div className="text-[14px] font-bold text-ink">
            {formatShortDate(weekStartIso)} — {formatShortDate(weekEndIso)}
          </div>

          {onNextWeek ? (
            <button
              type="button"
              onClick={onNextWeek}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-card border border-border bg-white text-[13px] font-semibold text-ink hover:border-primary/40 hover:text-primary transition-colors"
            >
              Semana siguiente
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span />
          )}
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[68px_repeat(6,minmax(0,1fr))] gap-1.5 mb-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted py-2 text-center">
              Hora
            </div>
            {weekDays.map((d) => (
              <div
                key={d.key}
                className="text-center py-2 px-1 rounded-[6px] bg-[#F5F4FA] border border-border/80"
              >
                <div className="text-[13px] font-bold text-ink">
                  {d.short} {d.dayNum}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            {hoursToRender.map((hour) => (
              <div
                key={hour}
                className="grid grid-cols-[68px_repeat(6,minmax(0,1fr))] gap-1.5 items-stretch"
              >
                <div className="flex items-center justify-center text-[13px] font-semibold text-ink-muted">
                  {hour}
                </div>
                {weekDays.map((d) => {
                  const slot = getSlotState(d, hour);
                  const clickable =
                    !readOnly &&
                    onSelectSlot &&
                    (slot.status === 'free' || slot.status === 'selected');

                  if (clickable) {
                    return (
                      <button
                        key={`${d.iso}-${hour}`}
                        type="button"
                        onClick={() =>
                          onSelectSlot({
                            date: d.iso,
                            dayKey: d.key,
                            hour,
                            endHour: getEndHour(hour, 60),
                          })
                        }
                        className={`slot-cell h-10 px-2 flex items-center justify-center ${
                          slot.status === 'selected' ? 'slot-selected' : 'slot-free'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  }

                  return (
                    <div
                      key={`${d.iso}-${hour}`}
                      title={slot.reason || ''}
                      className={`slot-cell h-10 px-2 flex items-center justify-center ${
                        slot.status === 'free'
                          ? 'slot-free'
                          : slot.status === 'occupied'
                          ? 'slot-occupied'
                          : 'slot-unavailable'
                      }`}
                    >
                      {slot.label || '—'}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-5 pt-1 text-[12px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-[4px] bg-primary-soft border border-[#D5D1EE]" />
          Libre
        </span>
        {!readOnly && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-[4px] bg-primary border border-primary-dark" />
            Elegido
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-[4px] bg-[#F0EFF5] border border-border" />
          Ocupado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-[4px] bg-bg border border-[#ECEBF3]" />
          No disponible
        </span>
      </div>
    </div>
  );
}
