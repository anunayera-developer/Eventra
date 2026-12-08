import React from 'react';
import { useApp } from './context/AppContext';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import Toast from './components/common/Toast';

import HomeView from './views/HomeView';
import ExploreView from './views/ExploreView';
import EventDetailsView from './views/EventDetailsView';
import PassView from './views/PassView';
import OrganizationsView from './views/OrganizationsView';
import VerifyTicketView from './views/VerifyTicketView';
import VerifyCertificateView from './views/VerifyCertificateView';
import LoginView from './views/LoginView';
import RegisterOrgView from './views/RegisterOrgView';
import SuperAdminDashboard from './views/admin/SuperAdminDashboard';
import OrgAdminDashboard from './views/org/OrgAdminDashboard';
import CoordinatorDashboard from './views/coordinator/CoordinatorDashboard';
import MyCertificatesView from './views/participant/MyCertificatesView';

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
        {renderView()}
      </main>
      <Footer />
      <Toast />
    </div>
  );
}
