import React, { createContext, useContext, useState, useCallback } from 'react';
import { AlertModal } from '../components/ui/AlertModal';
import type { AlertVariant } from '../components/ui/AlertModal';

export interface AlertOptions {
  title: string;
  message: string;
  details?: string;
  variant?: AlertVariant;
  primaryAction?: {
    label: string;
    onPress: () => void;
  };
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
}

interface AlertContextValue {
  showAlert: (options: AlertOptions) => void;
  /** Convenience: show error alert */
  showError: (title: string, message: string, details?: string) => void;
  /** Convenience: show success alert */
  showSuccess: (title: string, message: string, details?: string) => void;
  /** Convenience: show warning alert */
  showWarning: (title: string, message: string, details?: string) => void;
  /** Convenience: show info alert */
  showInfo: (title: string, message: string, details?: string) => void;
}

const AlertContext = createContext<AlertContextValue | null>(null);

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [alert, setAlert] = useState<AlertOptions | null>(null);

  const showAlert = useCallback((options: AlertOptions) => {
    setAlert(options);
  }, []);

  const closeAlert = useCallback(() => {
    setAlert(null);
  }, []);

  const showError = useCallback(
    (title: string, message: string, details?: string) => {
      showAlert({ title, message, details, variant: 'error' });
    },
    [showAlert]
  );

  const showSuccess = useCallback(
    (title: string, message: string, details?: string) => {
      showAlert({ title, message, details, variant: 'success' });
    },
    [showAlert]
  );

  const showWarning = useCallback(
    (title: string, message: string, details?: string) => {
      showAlert({ title, message, details, variant: 'warning' });
    },
    [showAlert]
  );

  const showInfo = useCallback(
    (title: string, message: string, details?: string) => {
      showAlert({ title, message, details, variant: 'info' });
    },
    [showAlert]
  );

  const value: AlertContextValue = {
    showAlert,
    showError,
    showSuccess,
    showWarning,
    showInfo,
  };

  return (
    <AlertContext.Provider value={value}>
      {children}
      {alert && (
        <AlertModal
          isOpen={!!alert}
          onClose={closeAlert}
          title={alert.title}
          message={alert.message}
          details={alert.details}
          variant={alert.variant ?? 'error'}
          primaryAction={alert.primaryAction}
          secondaryAction={alert.secondaryAction}
        />
      )}
    </AlertContext.Provider>
  );
};

export function useAlert(): AlertContextValue {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    throw new Error('useAlert must be used within AlertProvider');
  }
  return ctx;
}
