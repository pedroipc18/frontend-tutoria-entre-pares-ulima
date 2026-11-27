import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  Tooltip,
  LabelList,
} from 'recharts';
import { Clock } from 'lucide-react';
import { Input, EmptyState } from '../../../components/ui';
import { formatShortDate } from '../../../utils/dateUtils';
import { useTutorHoursSummary } from '../hooks/useSessionClosure';

export function TutorHoursSummaryPage() {
  const { dateFrom, setDateFrom, dateTo, setDateTo, summary, loading } = useTutorHoursSummary();

  const peakCount = summary?.monthlySeries?.length
    ? Math.max(...summary.monthlySeries.map((m) => m.sesiones))
    : 0;

  return (
    <div className="space-y-6">
      {/* Encabezado y rango de fechas (Screen 5.4) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Resumen de horas</h1>
          <p className="text-[13px] text-ink-muted mt-1">
            Periodo del {formatShortDate(dateFrom)} al {formatShortDate(dateTo)}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <Input
            label="Desde"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <Input
            label="Hasta"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
      </div>

      {loading || !summary ? (
        <div className="ulima-card p-8 animate-pulse h-72" />
      ) : summary.totalClosedSessions === 0 ? (
        <EmptyState
          icon={Clock}
          title="Sin horas acumuladas en este periodo"
          description="Cuando cierres sesiones como realizadas en el rango seleccionado, verás aquí tus horas acumuladas por curso y por mes."
        />
      ) : (
        <>
          {/* Tarjetas resumen — primera en lavanda suave, resto en blanco (Screen 5.4) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-card bg-primary-soft border border-[#DDD9F2] p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Horas acumuladas
              </p>
              <p className="text-[32px] leading-tight font-bold text-primary mt-1.5">
                {summary.totalHours} h
              </p>
              <p className="text-[13px] text-ink-muted mt-1">
                en {summary.totalClosedSessions}{' '}
                {summary.totalClosedSessions === 1 ? 'sesión cerrada' : 'sesiones cerradas'}
              </p>
            </div>

            {summary.byCourse.slice(0, 3).map((c) => (
              <div key={c.courseCode} className="ulima-card p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted truncate">
                  {c.courseCode} {c.courseName}
                </p>
                <p className="text-[32px] leading-tight font-bold text-ink mt-1.5">{c.hours} h</p>
                <p className="text-[13px] text-ink-muted mt-1">
                  {c.sessions} {c.sessions === 1 ? 'sesión' : 'sesiones'}
                </p>
              </div>
            ))}
          </div>

          {/* Gráfico limpio sin grilla ni eje Y, mes pico resaltado en índigo (Screen 5.4) */}
          <div className="ulima-card p-6 sm:p-7 space-y-5">
            <h2 className="text-[18px] font-bold text-primary">Sesiones cerradas por mes</h2>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.monthlySeries}
                  margin={{ top: 28, right: 16, left: 16, bottom: 8 }}
                  barCategoryGap="14%"
                >
                  <XAxis
                    dataKey="month"
                    axisLine={{ stroke: '#E2E1EC' }}
                    tickLine={false}
                    tick={{ fill: '#6E6C82', fontSize: 13 }}
                    dy={8}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(234, 232, 247, 0.35)' }}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#E2E1EC',
                      fontSize: '13px',
                      boxShadow: '0 4px 12px rgba(28, 27, 46, 0.1)',
                    }}
                  />
                  <Bar
                    dataKey="sesiones"
                    name="Sesiones cerradas"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={220}
                  >
                    {summary.monthlySeries.map((entry) => (
                      <Cell
                        key={entry.monthKey}
                        fill={
                          peakCount > 0 && entry.sesiones === peakCount ? '#3B3596' : '#EAE8F7'
                        }
                      />
                    ))}
                    <LabelList
                      dataKey="sesiones"
                      position="top"
                      offset={10}
                      style={{ fill: '#1C1B2E', fontSize: 13, fontWeight: 700 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
