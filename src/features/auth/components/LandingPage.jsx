import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  BookOpen,
  CalendarClock,
  Star,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { TutorCard } from '../../../components/common/TutorCard';
import { useFeaturedTutors } from '../../directory/hooks/useDirectory';

const FAQS = [
  {
    q: '¿Quién puede ser tutor en el programa?',
    a: 'Cualquier estudiante activo de la Universidad de Lima que haya aprobado los cursos que desea enseñar y complete su ficha de tutor con disponibilidad semanal.',
  },
  {
    q: '¿Las sesiones de tutoría tienen algún costo?',
    a: 'No. El Programa de Tutorías entre Pares es gratuito para todos los estudiantes matriculados de la Universidad de Lima.',
  },
  {
    q: '¿Cómo funcionan las sesiones remotas y presenciales?',
    a: 'Cada tutor indica su modalidad de atención. En sesiones remotas se comparte un enlace de reunión; en presenciales se coordina en Campus Monterrico (Biblioteca o pabellones).',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { featured, quickCourses, loading } = useFeaturedTutors(4);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    navigate(`/directorio${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div>
      {/* Hero — foto de la biblioteca con velo índigo (ver .ulima-hero en theme.css) */}
      <section className="ulima-hero">
        <div className="app-container py-14 lg:py-20">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="ulima-hero-text text-3xl sm:text-4xl lg:text-[40px] font-bold text-white leading-[1.15] tracking-tight">
              Refuerza tus cursos con estudiantes que ya los dominan
            </h1>
            <p className="ulima-hero-text mt-4 text-[16px] text-white/95 max-w-2xl mx-auto leading-relaxed">
              Busca por curso, revisa la ficha del tutor y reserva un bloque de su disponibilidad
              semanal.
            </p>

            {/* Barra de búsqueda */}
            <form
              onSubmit={handleSearch}
              className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-xl mx-auto bg-white p-1.5 rounded-card border border-border shadow-card"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Busca un curso: «Cálculo I» o «MA101»"
                  className="w-full h-10 pl-9 pr-3 text-[15px] text-ink placeholder:text-ink-muted/70 bg-transparent focus:outline-none"
                />
              </div>
              <Button type="submit" size="md" className="shrink-0 px-6">
                Buscar
              </Button>
            </form>

            {/* Accesos rápidos de cursos (cargados dinámicamente desde el API) */}
            {quickCourses.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="ulima-hero-text text-white/95 font-medium">Cursos frecuentes:</span>
                {quickCourses.map((course) => (
                  <button
                    key={course.code}
                    type="button"
                    onClick={() => navigate(`/directorio?curso=${course.code}`)}
                    className="px-2.5 py-1 rounded-full bg-white/90 border border-border text-primary font-semibold hover:border-primary hover:bg-white transition-colors"
                  >
                    {course.code}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Tutores destacados */}
      <section className="app-container py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="section-title text-primary">Tutores destacados</h2>
            <p className="text-sm text-ink-muted mt-0.5">
              Estudiantes con trayectoria comprobada y las mejores valoraciones del ciclo.
            </p>
          </div>
          <Link
            to="/directorio"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Ver todo el directorio
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="ulima-card p-5 h-64 animate-pulse bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((tutor) => (
              <TutorCard key={tutor.id} tutor={tutor} />
            ))}
          </div>
        )}
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="scroll-mt-20 bg-surface border-y border-border py-12">
        <div className="app-container">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="section-title">¿Cómo funciona?</h2>
            <p className="text-sm text-ink-muted mt-1">
              Tres pasos simples para agendar tu refuerzo académico.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '1',
                icon: BookOpen,
                title: 'Busca tu curso',
                desc: 'Filtra por curso, carrera, modalidad de atención y día disponible.',
              },
              {
                step: '2',
                icon: CalendarClock,
                title: 'Elige un bloque',
                desc: 'Revisa la disponibilidad semanal del tutor y solicita tu sesión indicando el tema.',
              },
              {
                step: '3',
                icon: Star,
                title: 'Estudia y califica',
                desc: 'Al cerrar la sesión recibes las notas, el material compartido y calificas al tutor.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="ulima-card p-6 flex flex-col items-start">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="w-8 h-8 rounded-full bg-accent text-[#1C1B2E] text-sm font-bold flex items-center justify-center">
                      {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-base font-bold text-ink">{item.title}</h3>
                  <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section id="preguntas-frecuentes" className="scroll-mt-20 app-container py-12">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <HelpCircle className="w-5 h-5 text-primary" />
            <h2 className="section-title">Preguntas frecuentes</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item) => (
              <div key={item.q} className="ulima-card p-5">
                <h3 className="text-[15px] font-bold text-ink flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                  {item.q}
                </h3>
                <p className="text-sm text-ink-muted mt-1.5 pl-6 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
