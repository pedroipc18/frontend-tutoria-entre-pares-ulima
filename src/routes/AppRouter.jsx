import React, { Suspense, lazy } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { USER_ROLES } from '../data/dataContract';

// HU-1
import { LandingPage } from '../features/auth/components/LandingPage';
import { LoginPage } from '../features/auth/components/LoginPage';
import { RegisterPage } from '../features/auth/components/RegisterPage';
import { RecoverPasswordPage } from '../features/auth/components/RecoverPasswordPage';
import { MyAccountPage } from '../features/auth/components/MyAccountPage';
import { NotFoundPage } from '../features/auth/components/NotFoundPage';

// HU-2
import { TutorProfilePage } from '../features/tutorProfile/components/TutorProfilePage';
import { TutorCoursesPage } from '../features/tutorProfile/components/TutorCoursesPage';
import { TutorAvailabilityPage } from '../features/tutorProfile/components/TutorAvailabilityPage';

// HU-3
import { DirectoryPage } from '../features/directory/components/DirectoryPage';
import { TutorDetailPage } from '../features/directory/components/TutorDetailPage';

// HU-4
import { MySessionsPage } from '../features/sessions/components/MySessionsPage';
import { TutorRequestsPage } from '../features/sessions/components/TutorRequestsPage';
import { SessionDetailPage } from '../features/sessions/components/SessionDetailPage';

// HU-5
import { CloseSessionPage } from '../features/sessionClosure/components/CloseSessionPage';
import { SharedMaterialsPage } from '../features/sessionClosure/components/SharedMaterialsPage';
import { TutorHoursSummaryPage } from '../features/sessionClosure/components/TutorHoursSummaryPage';

// HU-6
import { MyReviewsPage } from '../features/reviews/components/MyReviewsPage';
import { TutorRankingPage } from '../features/reviews/components/TutorRankingPage';

// Sala virtual propia (WebRTC) — carga diferida: solo se descarga al entrar a una llamada
const VideoRoomPage = lazy(() =>
  import('../features/videoCall/components/VideoRoomPage').then((m) => ({ default: m.VideoRoomPage }))
);

// HU-7
import { CoordinatorTutorsPage } from '../features/supervision/components/CoordinatorTutorsPage';
import { CoordinatorTutorDetailPage } from '../features/supervision/components/CoordinatorTutorDetailPage';
import { CoordinatorUsersPage } from '../features/supervision/components/CoordinatorUsersPage';
import { CoordinatorDashboardPage } from '../features/supervision/components/CoordinatorDashboardPage';

export function AppRouter() {
  return (
    <HashRouter>
      <Routes>
        {/* Vistas públicas y compartidas */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/iniciar-sesion" element={<LoginPage />} />
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/recuperar-contrasena" element={<RecoverPasswordPage />} />
          <Route path="/directorio" element={<DirectoryPage />} />
          <Route path="/tutores/:tutorId" element={<TutorDetailPage />} />
          <Route path="/ranking" element={<TutorRankingPage />} />
        </Route>

        {/* Sala de videollamada: pantalla completa, sin el layout del panel */}
        <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ESTUDIANTE]} />}>
          <Route
            path="/sesiones/:sessionId/sala"
            element={
              <Suspense fallback={<div className="min-h-screen bg-[#14132A]" />}>
                <VideoRoomPage />
              </Suspense>
            }
          />
        </Route>

        {/* Vistas autenticadas (cualquier rol autenticado) */}
        <Route element={<DashboardLayout />}>
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ESTUDIANTE, USER_ROLES.COORDINADOR]} />}>
            <Route path="/mi-cuenta" element={<MyAccountPage />} />
            <Route path="/sesiones/:sessionId" element={<SessionDetailPage />} />
            <Route path="/sesiones/:sessionId/material" element={<SharedMaterialsPage />} />
          </Route>

          {/* Rutas exclusivas de Estudiantes y Tutores */}
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ESTUDIANTE]} />}>
            <Route path="/mis-sesiones" element={<MySessionsPage />} />
            <Route path="/mis-calificaciones" element={<MyReviewsPage />} />
            <Route path="/sesiones/:sessionId/cerrar" element={<CloseSessionPage />} />

            {/* Gestión como Tutor (HU-2, HU-4, HU-5) */}
            <Route path="/tutor/perfil" element={<TutorProfilePage />} />
            <Route path="/tutor/cursos" element={<TutorCoursesPage />} />
            <Route path="/tutor/disponibilidad" element={<TutorAvailabilityPage />} />
            <Route path="/tutor/solicitudes" element={<TutorRequestsPage />} />
            <Route path="/tutor/resumen" element={<TutorHoursSummaryPage />} />
          </Route>

          {/* Rutas exclusivas del Coordinador (HU-7) */}
          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.COORDINADOR]} />}>
            <Route path="/coordinador/tutores" element={<CoordinatorTutorsPage />} />
            <Route path="/coordinador/tutores/:tutorId" element={<CoordinatorTutorDetailPage />} />
            <Route path="/coordinador/usuarios" element={<CoordinatorUsersPage />} />
            <Route path="/coordinador/tablero" element={<CoordinatorDashboardPage />} />
          </Route>
        </Route>

        {/* 404 */}
        <Route element={<MainLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
