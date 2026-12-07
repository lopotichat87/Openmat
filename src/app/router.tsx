import { createBrowserRouter } from 'react-router'
import { RootLayout } from '@/components/layout/RootLayout'
import { AdminClubsPage } from '@/features/admin/AdminClubsPage'
import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage'
import { AdminLayout } from '@/features/admin/AdminLayout'
import { AdminLoginPage } from '@/features/admin/AdminLoginPage'
import { AdminOpenMatFormPage } from '@/features/admin/AdminOpenMatFormPage'
import { RequireAdmin } from '@/features/admin/RequireAdmin'
import { ClubDashboardPage } from '@/features/club/ClubDashboardPage'
import { ClubLayout } from '@/features/club/ClubLayout'
import { ClubLoginPage } from '@/features/club/ClubLoginPage'
import { ClubOpenMatFormPage } from '@/features/club/ClubOpenMatFormPage'
import { ClubOpenMatsPage } from '@/features/club/ClubOpenMatsPage'
import { ClubRegistrationsPage } from '@/features/club/ClubRegistrationsPage'
import { ClubSignupPage } from '@/features/club/ClubSignupPage'
import { RequireClub } from '@/features/club/RequireClub'
import { LandingPage } from '@/features/landing/LandingPage'
import { MentionsPage, PrivacyPage, TermsPage } from '@/features/legal/LegalPages'
import { AboutPage } from '@/features/misc/AboutPage'
import { NotFoundPage } from '@/features/misc/NotFoundPage'
import { ExplorerPage } from '@/features/open-mats/pages/ExplorerPage'
import { OpenMatPage } from '@/features/open-mats/pages/OpenMatPage'
import { RegionPage } from '@/features/open-mats/pages/RegionPage'
import { RegionsPage } from '@/features/open-mats/pages/RegionsPage'

/**
 * Routes publiques (avec en-tête, pied de page, smooth scroll) et back-office
 * `/admin` (son propre layout, protégé par une connexion).
 */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'open-mats', element: <ExplorerPage /> },
      { path: 'open-mats/:slug', element: <OpenMatPage /> },
      { path: 'regions', element: <RegionsPage /> },
      { path: 'regions/:region', element: <RegionPage /> },
      { path: 'regions/:region/:department', element: <RegionPage /> },
      { path: 'a-propos', element: <AboutPage /> },
      { path: 'mentions-legales', element: <MentionsPage /> },
      { path: 'conditions-utilisation', element: <TermsPage /> },
      { path: 'confidentialite', element: <PrivacyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: 'admin/connexion', element: <AdminLoginPage /> },
  {
    path: 'admin',
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <AdminDashboardPage /> },
      { path: 'clubs', element: <AdminClubsPage /> },
      { path: 'open-mats/nouveau', element: <AdminOpenMatFormPage /> },
      { path: 'open-mats/:id', element: <AdminOpenMatFormPage /> },
    ],
  },
  { path: 'club/connexion', element: <ClubLoginPage /> },
  { path: 'club/inscription', element: <ClubSignupPage /> },
  {
    path: 'club',
    element: (
      <RequireClub>
        <ClubLayout />
      </RequireClub>
    ),
    children: [
      { index: true, element: <ClubDashboardPage /> },
      { path: 'inscrits', element: <ClubRegistrationsPage /> },
      { path: 'open-mats', element: <ClubOpenMatsPage /> },
      { path: 'open-mats/nouveau', element: <ClubOpenMatFormPage /> },
      { path: 'open-mats/:id', element: <ClubOpenMatFormPage /> },
    ],
  },
])
