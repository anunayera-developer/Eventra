import React, { Suspense, lazy } from 'react';
import { useApp } from './context/AppContext';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import Toast from './components/common/Toast';
import HomeView from './views/HomeView';

const ExploreView = lazy(() => import('./views/ExploreView'));
const EventDetailsView = lazy(() => import('./views/EventDetailsView'));
const PassView = lazy(() => import('./views/PassView'));
const OrganizationsView = lazy(() => import('./views/OrganizationsView'));
const VerifyTicketView = lazy(() => import('./views/VerifyTicketView'));
const VerifyCertificateView = lazy(() => import('./views/VerifyCertificateView'));
const LoginView = lazy(() => import('./views/LoginView'));
const RegisterOrgView = lazy(() => import('./views/RegisterOrgView'));
const SuperAdminDashboard = lazy(() => import('./views/admin/SuperAdminDashboard'));
const OrgAdminDashboard = lazy(() => import('./views/org/OrgAdminDashboard'));
const CoordinatorDashboard = lazy(() => import('./views/coordinator/CoordinatorDashboard'));
const MyCertificatesView = lazy(() => import('./views/participant/MyCertificatesView'));

export default function App() {
  const { route } = useApp();

  const renderView = () => {
    switch (route.view) {
      case 'explore':
        return <ExploreView />;
      case 'event':
        return <EventDetailsView />;
      case 'pass':
        return <PassView />;
      case 'organizations':
        return <OrganizationsView />;
      case 'verify-pass':
      case 'verify-ticket':
        return <VerifyTicketView />;
      case 'verify-cert':
      case 'verify-certificate':
        return <VerifyCertificateView />;
      case 'login':
        return <LoginView />;
      case 'register-org':
        return <RegisterOrgView />;
      case 'admin-dashboard':
        return <SuperAdminDashboard />;
      case 'org-dashboard':
        return <OrgAdminDashboard />;
      case 'coordinator-dashboard':
        return <CoordinatorDashboard />;
      case 'my-certificates':
        return <MyCertificatesView />;
      case 'home':
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#252A2F] selection:bg-[#7C2B3F] selection:text-white">
      <Navbar />
      <main className="flex-1 pt-20">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#7C2B3F] border-t-transparent animate-spin" />
            </div>
          }
        >
          {renderView()}
        </Suspense>
      </main>
      <Footer />
      <Toast />
    </div>
  );
}
