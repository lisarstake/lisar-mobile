import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';
const BIOMETRIC_CREDENTIALS_KEY = 'biometric_credentials';

interface BiometricCredentials {
  email: string;
  refreshToken: string;
}

interface BiometricContextType {
  isBiometricAvailable: boolean;
  isBiometricEnabled: boolean;
  isLoading: boolean;
  biometricType: LocalAuthentication.AuthenticationType[] | null;
  enableBiometric: (email: string, refreshToken: string) => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  authenticateWithBiometric: () => Promise<BiometricCredentials | null>;
}

const BiometricContext = createContext<BiometricContextType | undefined>(undefined);

interface BiometricProviderProps {
  children: ReactNode;
}

export const BiometricProvider: React.FC<BiometricProviderProps> = ({ children }) => {
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [biometricType, setBiometricType] = useState<LocalAuthentication.AuthenticationType[] | null>(null);

  useEffect(() => {
    const checkBiometricAvailability = async () => {
      try {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        
        setIsBiometricAvailable(compatible && enrolled);
        setBiometricType(types);

        if (compatible && enrolled) {
          const enabled = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
          setIsBiometricEnabled(enabled === 'true');
        }
      } catch {
        setIsBiometricAvailable(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkBiometricAvailability();
  }, []);

  const enableBiometric = useCallback(async (email: string, refreshToken: string): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to enable biometric login',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        const credentials: BiometricCredentials = { email, refreshToken };
        await SecureStore.setItemAsync(BIOMETRIC_CREDENTIALS_KEY, JSON.stringify(credentials));
        await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
        setIsBiometricEnabled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const disableBiometric = useCallback(async (): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(BIOMETRIC_CREDENTIALS_KEY);
      await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY);
      setIsBiometricEnabled(false);
    } catch {
      // Silent fail
    }
  }, []);

  const authenticateWithBiometric = useCallback(async (): Promise<BiometricCredentials | null> => {
    if (!isBiometricAvailable || !isBiometricEnabled) {
      return null;
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to sign in',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if (result.success) {
        const credentialsJson = await SecureStore.getItemAsync(BIOMETRIC_CREDENTIALS_KEY);
        if (credentialsJson) {
          return JSON.parse(credentialsJson) as BiometricCredentials;
        }
      }
      return null;
    } catch {
      return null;
    }
  }, [isBiometricAvailable, isBiometricEnabled]);

  const value: BiometricContextType = {
    isBiometricAvailable,
    isBiometricEnabled,
    isLoading,
    biometricType,
    enableBiometric,
    disableBiometric,
    authenticateWithBiometric,
  };

  return (
    <BiometricContext.Provider value={value}>
      {children}
    </BiometricContext.Provider>
  );
};

export const useBiometric = (): BiometricContextType => {
  const context = useContext(BiometricContext);
  if (context === undefined) {
    throw new Error('useBiometric must be used within a BiometricProvider');
  }
  return context;
};
