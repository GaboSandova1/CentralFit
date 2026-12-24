import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import RenovationModal from './RenovationModal';
import SettingsModal from './SettingsModal';
import UserProfileModal from './UserProfileModal';
import { apiFetch } from '../lib/api';
import useGlobalScanner from '../hooks/useGlobalScanner';
import { playMembershipSound } from '../lib/sounds';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [renovationModalOpen, setRenovationModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [userProfileModalOpen, setUserProfileModalOpen] = useState(false);
  const [scannerToast, setScannerToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [refreshTopbar, setRefreshTopbar] = useState(0);
  const [selectedMember, setSelectedMember] = useState<{ id: string; fullName: string; cedula: string; plan?: string | null; planId?: string | null; endDate?: string | null } | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showScannerToast = useCallback((message: string, type: 'success' | 'error') => {
    setScannerToast({ type, text: message });
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setScannerToast(null), 4000);
  }, []);

  const handleGlobalScan = useCallback(async (cedula: string) => {
    if (!/^\d{7,8}$/.test(cedula)) {
      showScannerToast('Cédula inválida. Debe tener 7 u 8 números.', 'error');
      return;
    }

    try {
      const response = await apiFetch('/attendance', {
        method: 'POST',
        body: JSON.stringify({ cedula }),
      });
      const data = await response.json();

      if (!response.ok) {
        showScannerToast(data.error || 'No se pudo registrar la asistencia.', 'error');
        return;
      }

      playMembershipSound(data.member.status === 'Activo');
      showScannerToast(`¡Bienvenido, ${data.member.fullName}! (${data.member.status})`, 'success');
      window.dispatchEvent(new Event('centralFitAttendanceRecorded'));
    } catch {
      showScannerToast('No se pudo conectar con el servidor.', 'error');
    }
  }, [showScannerToast]);

  useGlobalScanner(handleGlobalScan);

  useEffect(() => () => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
  }, []);

  const handleNotificationClick = (member: any) => {
    setSelectedMember(member);
    setRenovationModalOpen(true);
  };

  return (
    <div className="bg-background text-on-background font-body-md text-body-md antialiased overflow-x-hidden min-h-screen">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenRenovation={() => {
          setSelectedMember(null);
          setRenovationModalOpen(true);
        }}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />
      <Topbar
        onMenuClick={() => setSidebarOpen(true)}
        onOpenProfile={() => setUserProfileModalOpen(true)}
        refreshTrigger={refreshTopbar}
        onNotificationClick={handleNotificationClick}
      />
      <main className="ml-0 md:ml-sidebar-width mt-topbar-height p-4 md:p-container-padding min-h-[calc(100vh-var(--spacing-topbar-height))]">
        <div className="max-w-6xl mx-auto">
          <Outlet /> {/* Aquí se renderiza Dashboard, Members, etc. */}
        </div>
      </main>

      {scannerToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[100] flex max-w-sm items-center gap-2 rounded-lg border px-4 py-3 shadow-xl ${
            scannerToast.type === 'success'
              ? 'border-primary/30 bg-surface-container text-primary'
              : 'border-error/30 bg-surface-container text-error'
          }`}
        >
          <span className="material-symbols-outlined">
            {scannerToast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          {scannerToast.text}
        </div>
      )}

      <RenovationModal
        isOpen={renovationModalOpen}
        onClose={() => setRenovationModalOpen(false)}
        member={selectedMember || undefined}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        onSettingsSaved={() => setRefreshTopbar(prev => prev + 1)}
      />

      <UserProfileModal
        isOpen={userProfileModalOpen}
        onClose={() => setUserProfileModalOpen(false)}
        onProfileUpdated={() => setRefreshTopbar(prev => prev + 1)}
      />
    </div>
  );
}