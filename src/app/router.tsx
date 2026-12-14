import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from './layouts/app-layout';
import { PublicLayout } from './layouts/public-layout';
import { LandingPage } from '@/features/landing/LandingPage';
import { CalculatorPage } from '@/features/matrix/CalculatorPage';
import { MatrixPage } from '@/features/matrix/MatrixPage';
import { HouseReadingPage } from '@/features/matrix/HouseReadingPage';
import { CyclesPage, ChapterPage } from '@/features/cycles/CyclesPage';
import { MemoriasPage } from '@/features/memorias/MemoriasPage';
import { ConexoesPage, ConexaoDetailPage } from '@/features/conexoes/ConexoesPage';
import { DashboardPage } from '@/features/app/DashboardPage';
import { LoginPage, RegisterPage, ForgotPasswordPage, AuthCallbackPage } from '@/features/auth/AuthPages';
import {
  ArquetiposPage, ArcanoDetailPage, TemploPage, DiarioPage, OraculoPage,
  PlanosPage, PerfilPage, OnboardingPage, EssenciaPage, JornadaPage,
} from '@/features/modules/ModulePages';
import { AdminPage } from '@/features/admin/AdminPage';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AdminCardsPage } from '@/features/admin/AdminCardsPage';
import {
  AdminDashboardPage, AdminUsersPage, AdminSubscriptionsPage,
  AdminOraclePage, AdminAuditPage, AdminOrdersPage, AdminPlansPage, AdminCommercePage,
} from '@/features/admin/AdminPages';
import { GeometriaDemoPage } from '@/features/geometria/GeometriaDemo';
import { NotFoundPage } from '@/features/modules/NotFoundPage';

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/calcular', element: <CalculatorPage /> },
      { path: '/entrar', element: <LoginPage /> },
      { path: '/cadastro', element: <RegisterPage /> },
      { path: '/recuperar-senha', element: <ForgotPasswordPage /> },
      { path: '/auth/callback', element: <AuthCallbackPage /> },
      { path: '/planos', element: <PlanosPage /> },
      { path: '/arquetipos', element: <ArquetiposPage /> },
      { path: '/arquetipos/:id', element: <ArcanoDetailPage /> },
      { path: '/onboarding', element: <OnboardingPage /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/app', element: <DashboardPage /> },
      { path: '/app/matriz', element: <MatrixPage /> },
      { path: '/app/matriz/casa/:code', element: <HouseReadingPage /> },
      { path: '/app/ciclos', element: <CyclesPage /> },
      { path: '/app/ciclos/:id', element: <ChapterPage /> },
      { path: '/app/memorias', element: <MemoriasPage /> },
      { path: '/app/conexoes', element: <ConexoesPage /> },
      { path: '/app/conexoes/:id', element: <ConexaoDetailPage /> },
      { path: '/app/essencia', element: <EssenciaPage /> },
      { path: '/app/jornada', element: <JornadaPage /> },
      { path: '/app/arquetipos', element: <ArquetiposPage /> },
      { path: '/app/arquetipos/:id', element: <ArcanoDetailPage /> },
      { path: '/app/templo', element: <TemploPage /> },
      { path: '/app/diario', element: <DiarioPage /> },
      { path: '/app/oraculo', element: <OraculoPage /> },
      { path: '/app/planos', element: <Navigate to="/planos" replace /> },
      { path: '/app/perfil', element: <PerfilPage /> },
      { path: '/app/geometria', element: <GeometriaDemoPage /> },
    ],
  },
  {
    element: <AdminLayout />,
    children: [
      { path: '/admin', element: <AdminDashboardPage /> },
      { path: '/admin/users', element: <AdminUsersPage /> },
      { path: '/admin/subscriptions', element: <AdminSubscriptionsPage /> },
      { path: '/admin/orders', element: <AdminOrdersPage /> },
      { path: '/admin/commerce', element: <AdminCommercePage /> },
      { path: '/admin/plans', element: <AdminPlansPage /> },
      { path: '/admin/content', element: <AdminPage /> },
      { path: '/admin/assets/cards', element: <AdminCardsPage /> },
      { path: '/admin/oracle', element: <AdminOraclePage /> },
      { path: '/admin/audit', element: <AdminAuditPage /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
], { basename: import.meta.env.BASE_URL });
