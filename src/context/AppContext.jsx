import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';

const AppContext = createContext();
const USER_SESSION_KEY = 'eventra_staff_user';
const TOKEN_SESSION_KEY = 'eventra_session_token';
const REMEMBERED_ACCOUNTS_KEY = 'eventra_remembered_accounts';
const SENDER_EMAIL = 'noreply@eventra.app';

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem(USER_SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [sessionToken, setSessionToken] = useState(() => {
    try {
      return sessionStorage.getItem(TOKEN_SESSION_KEY) || null;
    } catch {
      return null;
    }
  });

  const [data, setData] = useState({
    users: [],
    organizations: [],
    fests: [],
    events: [],
    bookings: [],
    certificateRequests: [],
    certificates: [],
    categories: [],
    emailLogs: [],
    coordinatorAssignments: [],
    auditLogs: []
  });

  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState('');

  const [route, setRoute] = useState(() => {
    const hash = window.location.hash.replace(/^#\/?/, '') || 'home';
    const [view, ...paramParts] = hash.split('/');
    return { view: view || 'home', param: paramParts.join('/') };
  });

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const triggerCelebration = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#7C2B3F', '#E11D48', '#4F46E5', '#059669', '#D97706']
      });
    } catch {
      // fallback
    }
  };

  const authFetch = useCallback(
    async (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }
      return fetch(url, { ...options, headers });
    },
    [sessionToken]
  );

  const refreshFromDatabase = useCallback(async () => {
    try {
      const res = await authFetch('/api/bootstrap', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch from API');
      const payload = await res.json();
      setData(payload);
      setDbError('');
    } catch (err) {
      console.error('API connection error:', err);
      setDbError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    refreshFromDatabase();
  }, [refreshFromDatabase]);

  useEffect(() => {
    if (currentUser && sessionToken) {
      sessionStorage.setItem(USER_SESSION_KEY, JSON.stringify(currentUser));
      sessionStorage.setItem(TOKEN_SESSION_KEY, sessionToken);
    } else {
      sessionStorage.removeItem(USER_SESSION_KEY);
      sessionStorage.removeItem(TOKEN_SESSION_KEY);
    }
  }, [currentUser, sessionToken]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '') || 'home';
      const [view, ...paramParts] = hash.split('/');
      setRoute({ view: view || 'home', param: paramParts.join('/') });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (view, param = '') => {
    const newHash = param ? `#/${view}/${param}` : `#/${view}`;
    window.location.hash = newHash;
    setRoute({ view, param });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const rememberAccountOnDevice = (user) => {
    try {
      const existing = JSON.parse(localStorage.getItem(REMEMBERED_ACCOUNTS_KEY) || '[]');
      const filtered = existing.filter((a) => a.email.toLowerCase() !== user.email.toLowerCase());
      const updated = [
        { email: user.email, name: user.name, role: user.role },
        ...filtered
      ].slice(0, 8);
      localStorage.setItem(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  // Real Password-Validated Authentication (No bypass!)
  const login = async (identifier, password) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSessionToken(result.token);
        setCurrentUser(result.user);
        rememberAccountOnDevice(result.user);
        showToast(`Welcome back, ${result.user.name}!`);

        if (!result.mustChangePassword) {
          if (result.user.role === 'super_admin') navigateTo('admin-dashboard');
          else if (result.user.role === 'org_admin') navigateTo('org-dashboard');
          else if (result.user.role === 'coordinator' || result.user.role === 'fest_coordinator') navigateTo('coordinator-dashboard');
          else if (result.user.role === 'participant') navigateTo('my-certificates');
          else navigateTo('home');
        }
        return { success: true, mustChangePassword: result.mustChangePassword, user: result.user };
      }
      return { success: false, message: result.message || 'Invalid login credentials.' };
    } catch {
      return { success: false, message: 'Server error while authenticating.' };
    }
  };

  const registerParticipant = async ({ name, email, phone, password }) => {
    try {
      const res = await fetch('/api/auth/register-participant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        setSessionToken(result.token);
        setCurrentUser(result.user);
        rememberAccountOnDevice(result.user);
        await refreshFromDatabase();
        showToast(`Participant account created! Welcome, ${result.user.name}.`);
        navigateTo('my-certificates');
        return { success: true, user: result.user };
      }
      return { success: false, message: result.message || 'Could not create participant account.' };
    } catch {
      return { success: false, message: 'Server error while creating account.' };
    }
  };

  const logout = async () => {
    await authFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setCurrentUser(null);
    setSessionToken(null);
    showToast('Signed out successfully.', 'info');
    navigateTo('home');
  };

  const changeOwnPassword = async (currentPassword, newPassword) => {
    const res = await authFetch('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const result = await res.json();
    if (res.ok && result.success) {
      setCurrentUser(result.user);
      showToast('Password updated successfully!');
      if (result.user.role === 'super_admin') navigateTo('admin-dashboard');
      else if (result.user.role === 'org_admin') navigateTo('org-dashboard');
      else if (result.user.role === 'coordinator' || result.user.role === 'fest_coordinator') navigateTo('coordinator-dashboard');
      else if (result.user.role === 'participant') navigateTo('my-certificates');
      return { success: true };
    }
    return { success: false, message: result.error || 'Could not update password.' };
  };

  // Register Organization
  const registerOrganization = async (orgData) => {
    const res = await fetch('/api/organizations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orgData)
    });
    const result = await res.json();
    if (res.ok && result.organization) {
      setSessionToken(result.token);
      setCurrentUser(result.user);
      await refreshFromDatabase();
      showToast(`Organization "${orgData.orgName}" registered! Pending Super Admin approval.`);
      navigateTo('org-dashboard');
      return result.organization;
    }
    showToast(result.error || 'Failed to register organization.', 'error');
    return null;
  };

  // Guest Event Booking
  const bookEvent = async (bookingData) => {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingData)
    });
    const result = await res.json();
    if (res.ok && result.booking) {
      if (result.token && result.user) {
        setSessionToken(result.token);
        setCurrentUser(result.user);
        rememberAccountOnDevice(result.user);
      }
      await refreshFromDatabase();
      triggerCelebration();
      if (result.booking.paymentStatus === 'pending') {
        showToast(`Registration saved! Complete payment from your Participant Hub to unlock your QR pass.`);
      } else {
        showToast(`Pass confirmed! Your pass has been sent to ${bookingData.attendeeEmail}.`);
      }
      return result.booking;
    }
    showToast(result.error || 'Failed to create booking.', 'error');
    return null;
  };

  const cancelBooking = async (bookingId) => {
    const res = await authFetch(`/api/bookings/${bookingId}/cancel`, { method: 'PATCH' });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Booking cancelled.', 'info');
    } else {
      showToast('Unable to cancel booking.', 'error');
    }
  };

  const payBooking = async (bookingId) => {
    const res = await authFetch(`/api/bookings/${bookingId}/pay`, { method: 'POST' });
    const result = await res.json().catch(() => ({}));
    if (res.ok && result.booking) {
      await refreshFromDatabase();
      triggerCelebration();
      showToast('Payment completed! Your QR pass is now confirmed and emailed.');
      return result.booking;
    }
    showToast(result.error || 'Payment failed.', 'error');
    return null;
  };

  const checkInAttendee = async (bookingId) => {
    const res = await authFetch(`/api/bookings/${bookingId}/checkin`, { method: 'PATCH' });
    if (res.status === 409) {
      showToast('Duplicate check-in prevented: Attendee already checked in!', 'error');
      return false;
    }
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Attendee checked in successfully!', 'success');
      return true;
    }
    const err = await res.json().catch(() => ({}));
    showToast(err.error || 'Check-in failed.', 'error');
    return false;
  };

  // Super Admin actions
  const updateOrgStatus = async (orgId, status) => {
    const res = await authFetch(`/api/organizations/${orgId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      await refreshFromDatabase();
      showToast(`Organization status updated to "${status}".`);
    }
  };

  const updateOrganization = async (orgId, updates) => {
    const res = await authFetch(`/api/organizations/${orgId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    const result = await res.json().catch(() => ({}));
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Organization profile updated.');
    } else {
      showToast(result.error || 'Failed to update organization profile.', 'error');
    }
  };

  const toggleOrgFeature = async (orgId, featureKey) => {
    const res = await authFetch(`/api/organizations/${orgId}/features`, {
      method: 'PATCH',
      body: JSON.stringify({ featureKey })
    });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Organization feature permissions updated.');
    }
  };

  const toggleUserStatus = async (userId) => {
    const res = await authFetch(`/api/users/${userId}/status`, { method: 'PATCH' });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast('User account status updated.');
    } else {
      showToast(result.error || 'Action denied.', 'error');
    }
  };

  const updateUserRole = async (userId, role) => {
    const res = await authFetch(`/api/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role })
    });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast(`User role updated to ${role}.`);
    } else {
      showToast(result.error || 'Action denied.', 'error');
    }
  };

  // Fest Management
  const createFest = async (festData) => {
    const res = await authFetch('/api/fests', {
      method: 'POST',
      body: JSON.stringify(festData)
    });
    const result = await res.json();
    if (res.ok && result.fest) {
      await refreshFromDatabase();
      showToast(`Fest "${festData.name}" created!`);
      return result.fest;
    }
    showToast(result.error || 'Failed to create fest.', 'error');
    return null;
  };

  const updateFest = async (festId, festData) => {
    const res = await authFetch(`/api/fests/${festId}`, {
      method: 'PATCH',
      body: JSON.stringify(festData)
    });
    const result = await res.json();
    if (res.ok && result.fest) {
      await refreshFromDatabase();
      showToast(`Fest "${result.fest.name}" updated!`);
      return result.fest;
    }
    showToast(result.error || 'Failed to update fest.', 'error');
    return null;
  };

  const deleteFest = async (festId) => {
    const res = await authFetch(`/api/fests/${festId}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Fest removed.');
    }
  };

  // Coordinator Management (Org Admin)
  const createCoordinator = async (coordData) => {
    const res = await authFetch('/api/org/coordinators', {
      method: 'POST',
      body: JSON.stringify(coordData)
    });
    const result = await res.json();
    if (res.ok && result.user) {
      await refreshFromDatabase();
      showToast(`Coordinator "${result.user.name}" account created!`);
      return { success: true, user: result.user, temporaryPassword: result.temporaryPassword };
    }
    showToast(result.error || 'Failed to create coordinator.', 'error');
    return { success: false, error: result.error };
  };

  const updateCoordinator = async (coordId, updates) => {
    const res = await authFetch(`/api/org/coordinators/${coordId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Coordinator updated.');
      return { success: true };
    }
    showToast(result.error || 'Failed to update coordinator.', 'error');
    return { success: false, error: result.error };
  };

  const resetCoordinatorPassword = async (coordId, payload) => {
    const res = await authFetch(`/api/org/coordinators/${coordId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (res.ok && result.success) {
      await refreshFromDatabase();
      showToast('Coordinator password reset and active sessions invalidated.');
      return { success: true, temporaryPassword: result.temporaryPassword };
    }
    showToast(result.error || 'Password reset failed.', 'error');
    return { success: false, error: result.error };
  };

  const toggleCoordinatorStatus = async (coordId, status) => {
    const res = await authFetch(`/api/org/coordinators/${coordId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast(`Coordinator account ${result.status}.`);
    } else {
      showToast(result.error || 'Status update failed.', 'error');
    }
  };

  const removeCoordinator = async (coordId) => {
    const res = await authFetch(`/api/org/coordinators/${coordId}`, { method: 'DELETE' });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Coordinator removed.');
    } else {
      showToast(result.error || 'Failed to remove coordinator.', 'error');
    }
  };

  // Events
  const createEvent = async (eventData) => {
    const res = await authFetch('/api/events', {
      method: 'POST',
      body: JSON.stringify(eventData)
    });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      showToast(`Event "${eventData.name}" published!`);
      return result.event;
    }
    showToast(result.error || 'Failed to publish event.', 'error');
    return null;
  };

  const updateEvent = async (eventId, updates) => {
    const res = await authFetch(`/api/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    const result = await res.json().catch(() => ({}));
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Event updated.');
    } else {
      showToast(result.error || 'Failed to update event.', 'error');
    }
  };

  const deleteEvent = async (eventId) => {
    const res = await authFetch(`/api/events/${eventId}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Event removed.');
    }
  };

  // Certificates & Templates
  const updateCertificateTemplate = async (orgId, templateUpdates) => {
    const res = await authFetch(`/api/organizations/${orgId}/template`, {
      method: 'PATCH',
      body: JSON.stringify(templateUpdates)
    });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Certificate template saved!');
    }
  };

  const submitCertificateRequest = async (requestData) => {
    const res = await authFetch('/api/certificate-requests', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Certificate batch submitted to Organization Admin!');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Submission failed.', 'error');
    }
  };

  const approveCertificateRequest = async (requestId) => {
    const res = await authFetch(`/api/certificate-requests/${requestId}/approve`, { method: 'POST' });
    const result = await res.json().catch(() => ({}));
    if (res.ok) {
      await refreshFromDatabase();
      triggerCelebration();
      const summary = result.emailSummary;
      if (summary && summary.sent > 0) {
        showToast(`Approved! ${summary.sent}/${summary.total} congratulatory email(s) with PDF sent from ${SENDER_EMAIL}.`);
      } else if (summary && summary.notConfigured > 0) {
        showToast('Certificates issued! Configure Gmail App Password in Super Admin → Direct Email Logs to dispatch PDF emails.', 'info');
      } else {
        showToast(`Approved! Certificates issued and processed via ${SENDER_EMAIL}.`);
      }
    } else {
      showToast(result.error || 'Failed to approve certificate batch.', 'error');
    }
  };

  const rejectCertificateRequest = async (requestId, reason) => {
    const res = await authFetch(`/api/certificate-requests/${requestId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
    if (res.ok) {
      await refreshFromDatabase();
      showToast('Certificate batch returned to coordinator.', 'info');
    }
  };

  const generateCertificates = async (payload) => {
    const res = await authFetch('/api/certificates/generate', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    const result = await res.json();
    if (res.ok) {
      await refreshFromDatabase();
      const count = result.certificates?.length || 1;
      const summary = result.emailSummary;
      if (summary && summary.sent > 0) {
        triggerCelebration();
        showToast(`${count} certificate(s) generated & ${summary.sent} PDF email(s) dispatched!`);
      } else if (summary && summary.notConfigured > 0) {
        showToast(`${count} certificate(s) issued! Configure SMTP in Super Admin to attach & mail PDFs.`, 'info');
      } else {
        showToast(`${count} certificate(s) generated!`);
      }
      return result.certificates;
    }
    showToast(result.error || 'Generation failed.', 'error');
    return [];
  };

  const updateCertificateStatus = async (certId, status) => {
    const res = await authFetch(`/api/certificates/${certId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    const result = await res.json().catch(() => ({}));
    if (res.ok) {
      await refreshFromDatabase();
      if (result.emailResult?.sent) {
        showToast(`Status updated to "${status}" & PDF certificate emailed!`);
      } else if (result.emailResult?.status === 'not_configured') {
        showToast(`Status updated to "${status}". Configure SMTP in Super Admin to dispatch PDF emails.`, 'info');
      } else {
        showToast(`Certificate status updated to "${status}".`);
      }
    }
  };

  const sendCertificateEmail = async (certId) => {
    const res = await authFetch(`/api/certificates/${certId}/send-email`, { method: 'POST' });
    const result = await res.json().catch(() => ({}));
    await refreshFromDatabase();
    if (res.ok && result.sent) {
      showToast('Congratulatory email with PDF certificate sent!');
      return true;
    }
    showToast(result.error || 'Could not send certificate email.', 'error');
    return false;
  };

  const sendBulkCertificateEmails = async (certificateIds) => {
    const res = await authFetch('/api/certificates/send-bulk-email', {
      method: 'POST',
      body: JSON.stringify({ certificateIds })
    });
    const result = await res.json().catch(() => ({}));
    await refreshFromDatabase();
    if (res.ok && result.emailSummary) {
      const { sent, total, notConfigured } = result.emailSummary;
      if (sent > 0) {
        triggerCelebration();
        showToast(`Sent ${sent}/${total} congratulatory email(s) with PDF attachments!`);
      } else if (notConfigured > 0) {
        showToast('SMTP not configured: Add Gmail App Password in Super Admin → Direct Email Logs.', 'info');
      } else {
        showToast('Failed to send certificate emails.', 'error');
      }
      return result.emailSummary;
    }
    showToast(result.error || 'Bulk email dispatch failed.', 'error');
    return null;
  };

  const updateCertificate = async (certId, updates) => {
    const res = await authFetch(`/api/certificates/${certId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    const result = await res.json();
    if (res.ok && result.certificate) {
      await refreshFromDatabase();
      showToast('Certificate updated successfully!');
      return result.certificate;
    }
    showToast(result.error || 'Failed to update certificate.', 'error');
    return null;
  };

  return (
    <AppContext.Provider
      value={{
        ...data,
        currentUser,
        sessionToken,
        loading,
        dbError,
        senderEmail: SENDER_EMAIL,
        route,
        toast,
        navigateTo,
        showToast,
        authFetch,
        refreshFromDatabase,
        login,
        registerParticipant,
        logout,
        changeOwnPassword,
        registerOrganization,
        updateOrganization,
        bookEvent,
        cancelBooking,
        payBooking,
        checkInAttendee,
        updateOrgStatus,
        toggleOrgFeature,
        toggleUserStatus,
        updateUserRole,
        createFest,
        updateFest,
        deleteFest,
        createCoordinator,
        updateCoordinator,
        resetCoordinatorPassword,
        toggleCoordinatorStatus,
        removeCoordinator,
        createEvent,
        updateEvent,
        deleteEvent,
        updateCertificateTemplate,
        submitCertificateRequest,
        approveCertificateRequest,
        rejectCertificateRequest,
        generateCertificates,
        updateCertificateStatus,
        updateCertificate,
        sendCertificateEmail,
        sendBulkCertificateEmails
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
