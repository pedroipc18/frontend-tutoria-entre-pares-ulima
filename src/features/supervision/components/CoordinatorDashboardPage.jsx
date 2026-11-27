import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LabelList,
} from 'recharts';
import { CalendarCheck } from 'lucide-react';
import { Button, Input, EmptyState } from '../../../components/ui';
import { useToast } from '../../../context/ToastContext';
import { formatShortDate } from '../../../utils/dateUtils';
import { useCoordinatorDashboard } from '../hooks/useSupervision';

function HorizontalMetricChart({ title, data, barColor }) {
  const maxVal = Math.max(1, ...data.map((d) => d.sesiones));
  const chartHeight = Math.max(220, data.length * 40 + 16);

  return (
    <div className="ulima-card p-6 flex flex-col">
      <h2 className="text-[18px] font-bold text-primary mb-4">{title}</h2>
      <div className="w-full" style={{ height: `${chartHeight}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 36, left: 4, bottom: 4 }}
            barCategoryGap={14}
          >
            <XAxis type="number" domain={[0, maxVal]} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={160}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#1C1B2E', fontSize: 13 }}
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
              name="Sesiones"
              fill={barColor}
              barSize={14}
              radius={[999, 999, 999, 999]}
              background={{ fill: '#ECEAF8', radius: 999 }}
            >
              <LabelList
                dataKey="sesiones"
                position="right"
                offset={12}
                style={{ fill: '#1C1B2E', fontSize: 13, fontWeight: 700 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CoordinatorDashboardPage() {
  const { dateFrom, setDateFrom, dateTo, setDateTo, metrics, loading } = useCoordinatorDashboard();
  const toast = useToast();

  const handleExportCsv = () => {
    if (!metrics) return;
    const rows = [
      ['Indicador', 'Valor'],
      ['Periodo', `${formatShortDate(dateFrom)} - ${formatShortDate(dateTo)}`],
      ['Sesiones del periodo', metrics.totalSessions],
      ['Sesiones realizadas', metrics.completedCount],
      ['Sesiones canceladas', metrics.cancelledCount],
      ['Tasa de inasistencia (%)', `${metrics.noShowRate}%`],
      ['Horas acumuladas', metrics.totalHours],
      ['Promedio del programa', metrics.avgProgramRating],
      [''],
      ['Curso', 'Sesiones'],
      ...metrics.byCourse.map((c) => [c.name, c.sesiones]),
      [''],
      ['Carrera', 'Sesiones'],
      ...metrics.byCareer.map((c) => [c.name, c.sesiones]),
    ];

    const csvContent = rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tablero_tutorias_${dateFrom}_${dateTo}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Reporte CSV descargado.');
  };

  return (
    <div className="space-y-6">
      {/* Cabecera + filtros de rango + Exportar CSV (Screen 7.4) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="screen-title">Tablero del programa</h1>
          <p className="text-[13px] text-ink-muted mt-1">
            Datos del {formatShortDate(dateFrom)} al {formatShortDate(dateTo)}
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
          <Button variant="secondary" onClick={handleExportCsv} disabled={!metrics}>
            Exportar CSV
          </Button>
        </div>
      </div>

      {loading || !metrics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="ulima-card h-28" />
          ))}
        </div>
      ) : (
        <>
          {/* 4 KPIs fieles a Screen 7.4 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-card bg-primary-soft border border-[#DDD9F2] p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Sesiones del periodo
              </p>
              <p className="text-[32px] leading-tight font-bold text-primary mt-1.5">
                {metrics.totalSessions}
              </p>
              <p className="text-[13px] text-ink-muted mt-1">
                {metrics.completedCount} realizadas · {metrics.cancelledCount} canceladas
              </p>
            </div>

            <div className="ulima-card p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Tasa de inasistencia
              </p>
              <p className="text-[32px] leading-tight font-bold text-warning mt-1.5">
                {metrics.noShowRate} %
              </p>
              <p className="text-[13px] text-ink-muted mt-1">
                {metrics.noShowCount}{' '}
                {metrics.noShowCount === 1 ? 'sesión sin asistencia' : 'sesiones sin asistencia'}
              </p>
            </div>

            <div className="ulima-card p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Horas acumuladas
              </p>
              <p className="text-[32px] leading-tight font-bold text-ink mt-1.5">
                {metrics.totalHours} h
              </p>
              <p className="text-[13px] text-ink-muted mt-1">
                {metrics.activeTutorsCount} tutores activos
              </p>
            </div>

            <div className="ulima-card p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Promedio del programa
              </p>
              <p className="text-[32px] leading-tight font-bold text-success mt-1.5">
                {metrics.reviewCount > 0 ? metrics.avgProgramRating.toFixed(1) : '—'}
              </p>
              <p className="text-[13px] text-ink-muted mt-1">
                sobre {metrics.reviewCount} calificaciones
              </p>
            </div>
          </div>

          {/* Gráficos de barras horizontales píldora sobre pista lavanda (Screen 7.4) */}
          {metrics.totalSessions === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="Sin sesiones en el rango de fechas seleccionado"
              description="Amplía el periodo consultado para visualizar la distribución por curso y por carrera."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <HorizontalMetricChart
                title="Sesiones por curso"
                data={metrics.byCourse}
                barColor="#3B3596"
              />
              <HorizontalMetricChart
                title="Sesiones por carrera"
                data={metrics.byCareer}
                barColor="#E0A03A"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
