import React, { useState } from 'react';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useAuthStore } from '../../../store/authStore';
import { useSettingsStore } from '../../../store/settingsStore';
import { apiClient } from '../../../services/apiClient';

// Components
import { AccountInfoCard } from '../components/AccountInfoCard';
import { CodingPreferencesCard } from '../components/CodingPreferencesCard';
import { LearningPreferencesCard } from '../components/LearningPreferencesCard';
import { ConnectedAccountsCard } from '../components/ConnectedAccountsCard';
import { DataManagementCard } from '../components/DataManagementCard';
import { AboutCard } from '../components/AboutCard';
import { EditProfileModal } from '../components/EditProfileModal';
import { DestructiveConfirmModal } from '../components/DestructiveConfirmModal';

export const AccountPage: React.FC = () => {
  const { user, updateProfile } = useAuthStore();
  const settings = useSettingsStore();

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'clear' | 'reset' | null>(null);

  // About triggers
  const handleAboutActionTrigger = (action: string) => {
    alert(`${action} information will be populated in the next release.`);
  };

  // Export JSON backup file
  const handleExportData = () => {
    try {
      const data: Record<string, string | null> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('recallhub_') || key.startsWith('recallhub-') || key.startsWith('procode_') || key.startsWith('procode-'))) {
          data[key] = localStorage.getItem(key);
        }
      }
      
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `algostack_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Backup export failed:', e);
      alert('Error: Failed to export backup file.');
    }
  };

  // Import JSON backup file
  const handleImportData = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const result = e.target?.result;
        if (typeof result !== 'string') return;
        const parsed = JSON.parse(result);
        
        if (typeof parsed !== 'object' || parsed === null) {
          throw new Error('Backup format is invalid.');
        }

        const keys = Object.keys(parsed);
        const hasBackupKey = keys.some(k => k.startsWith('recallhub_') || k.startsWith('recallhub-') || k.startsWith('procode_') || k.startsWith('procode-') || k.startsWith('algostack_'));
        if (!hasBackupKey) {
          throw new Error('This file does not contain a valid AlgoStack backup.');
        }

        // Restore values
        keys.forEach(key => {
          if (key.startsWith('recallhub_') || key.startsWith('recallhub-') || key.startsWith('procode_') || key.startsWith('procode-')) {
            const val = parsed[key];
            if (typeof val === 'string') {
              localStorage.setItem(key, val);
            }
          }
        });

        alert('Backup successfully imported! Reloading the application...');
        window.location.reload();
      } catch (err) {
        alert(`Import failed: ${err instanceof Error ? err.message : 'Invalid JSON content'}`);
      }
    };
    reader.readAsText(file);
  };

  // Trigger Confirmation Modal for Clear Data
  const handleClearTrigger = () => {
    setConfirmAction('clear');
    setIsConfirmModalOpen(true);
  };

  // Trigger Confirmation Modal for Reset App
  const handleResetTrigger = () => {
    setConfirmAction('reset');
    setIsConfirmModalOpen(true);
  };

  // Execute Destructive Actions
  const handleConfirmAction = async () => {
    try {
      if (confirmAction === 'clear') {
        // Trigger server-side wipe of user-scoped database records
        await apiClient('/account/reset', { method: 'POST' }).catch((err) => {
          console.warn('[Account] Server reset warning:', err);
        });

        // Clear local storage cache while preserving auth token
        const token = localStorage.getItem('recallhub_session_token') || localStorage.getItem('procode_session_token');
        const userStr = localStorage.getItem('recallhub_session_user') || localStorage.getItem('procode_session_user');
        localStorage.clear();
        if (token) localStorage.setItem('recallhub_session_token', token);
        if (userStr) localStorage.setItem('recallhub_session_user', userStr);

        alert('Workspace cleared successfully! Reloading...');
        window.location.reload();
      } else if (confirmAction === 'reset') {
        // Complete reset: server-side transaction + client wipe
        await apiClient('/account/reset', { method: 'POST' }).catch((err) => {
          console.warn('[Account] Server reset warning:', err);
        });

        localStorage.clear();
        alert('Application reset successfully! Returning to login screen...');
        window.location.href = '/login';
      }
    } catch (err) {
      console.error('[Account] Error executing destructive action:', err);
      localStorage.clear();
      window.location.href = '/login';
    }
  };

  return (
    <section className="page-stack">
      <PageHeader
        eyebrow="SETTINGS"
        title="Account"
        description="Manage your account profile, configure workspace preferences, and download system backups."
      />

      <div className="dashboard-grid">
        {/* Left Column Settings (col-span-6) */}
        <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <AccountInfoCard
            name={user?.name ?? 'User'}
            email={user?.email ?? 'user@algostack.dev'}
            onEditClick={() => setIsEditModalOpen(true)}
          />
          <CodingPreferencesCard
            settings={settings}
            onUpdate={settings.updateSettings}
          />
          <LearningPreferencesCard
            settings={settings}
            onUpdate={settings.updateSettings}
          />
        </div>

        {/* Right Column Settings (col-span-6) */}
        <div className="col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <ConnectedAccountsCard />
          <DataManagementCard
            onExport={handleExportData}
            onImport={handleImportData}
            onClear={handleClearTrigger}
            onReset={handleResetTrigger}
          />
          <AboutCard onActionTrigger={handleAboutActionTrigger} />
        </div>
      </div>

      {/* Edit Profile Modal Dialog */}
      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialName={user?.name ?? 'User'}
        initialEmail={user?.email ?? 'user@algostack.dev'}
        onSave={updateProfile}
      />

      {/* Destructive confirm Modal dialog */}
      <DestructiveConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={handleConfirmAction}
        title={confirmAction === 'reset' ? 'Reset Application?' : 'Clear Workspace Data?'}
        description={
          confirmAction === 'reset'
            ? 'This is a destructive action. It will delete all problems, logs, settings, and log you out of your current session. This cannot be undone.'
            : 'This will delete all custom notes, mock playgrounds, and quiz logs but keep your active login session. This cannot be undone.'
        }
        confirmText={confirmAction === 'reset' ? 'Reset Application' : 'Clear Data'}
      />
    </section>
  );
};

export default AccountPage;
