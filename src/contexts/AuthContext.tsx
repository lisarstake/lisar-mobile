/**
 * Authentication Context for React Native
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useEffect,
  ReactNode,
} from 'react';
import type { User, Wallet, Session, UpdateProfileRequest, AuthApiResponse } from '../services/auth/types';
import { authService } from '../services/auth/authService';
import { walletService } from '../services/wallet/walletService';


async function ensureSolanaWalletAfterSignup(): Promise<void> {
  try {
    const r = await walletService.getWallets('solana');
    if (r.success && r.wallets.length === 0) {
      await walletService.createSolanaWallet({ make_primary: true });
    }
  } catch {
 
  }
}

interface AuthState {
  user: User | null;
  wallet: Wallet | null;
  session: Session | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'AUTH_START' }
  | {
      type: 'AUTH_SUCCESS';
      payload: { user: User; wallet: Wallet; session: Session };
    }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'AUTH_LOGOUT' }
  | { type: 'AUTH_CLEAR_ERROR' }
  | { type: 'AUTH_UPDATE_USER'; payload: User };

interface AuthContextType {
  state: AuthState;
  createWallet: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<AuthApiResponse<unknown>>;
  signin: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<AuthApiResponse<unknown>>;
  signinWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<AuthApiResponse<unknown>>;
  clearError: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (data: UpdateProfileRequest) => Promise<AuthApiResponse<User>>;
}

const initialState: AuthState = {
  user: null,
  wallet: null,
  session: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, isLoading: true, error: null };
    case 'AUTH_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        wallet: action.payload.wallet,
        session: action.payload.session,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case 'AUTH_FAILURE':
      return {
        ...state,
        user: null,
        wallet: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload,
      };
    case 'AUTH_LOGOUT':
      return {
        ...state,
        user: null,
        wallet: null,
        session: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      };
    case 'AUTH_CLEAR_ERROR':
      return { ...state, error: null };
    case 'AUTH_UPDATE_USER':
      return { ...state, user: action.payload };
    default:
      return state;
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const initializeAuth = async () => {
      const { token, refreshToken, expiry } =
        await authService.getStoredTokens();

      if (!token) {
        dispatch({ type: 'AUTH_LOGOUT' });
        return;
      }

      try {
        dispatch({ type: 'AUTH_START' });

        const isExpired =
          expiry && Date.now() > parseInt(expiry, 10) * 1000;

        if (isExpired && refreshToken) {
          const refreshResponse = await authService.refreshToken({
            refreshToken,
          });

          if (refreshResponse.success && refreshResponse.data) {
            const response = await authService.getCurrentUser();
            if (response.success && response.data) {
              const wallet: Wallet = {
                id: response.data.wallet_id || 'wallet_id',
                address: response.data.wallet_address,
                chain_type: response.data.chain_type || 'ethereum',
              };
              const session: Session = {
                access_token: refreshResponse.data.access_token,
                refresh_token: refreshResponse.data.refresh_token,
                expires_in: refreshResponse.data.expires_in,
                expires_at: refreshResponse.data.expires_at,
                token_type: refreshResponse.data.token_type || 'bearer',
              };
              dispatch({
                type: 'AUTH_SUCCESS',
                payload: { user: response.data, wallet, session },
              });
            } else {
              throw new Error('Failed to get user after refresh');
            }
          } else {
            throw new Error('Token refresh failed');
          }
        } else {
          const response = await authService.getCurrentUser();
          if (response.success && response.data) {
            const wallet: Wallet = {
              id: response.data.wallet_id || 'wallet_id',
              address: response.data.wallet_address,
              chain_type: response.data.chain_type || 'ethereum',
            };
            const session: Session = {
              access_token: token,
              refresh_token: refreshToken || '',
              expires_in: 3600,
              expires_at: expiry ? parseInt(expiry, 10) : Math.floor(Date.now() / 1000) + 3600,
              token_type: 'bearer',
            };
            dispatch({
              type: 'AUTH_SUCCESS',
              payload: { user: response.data, wallet, session },
            });
          } else {
            await authService.clearTokens();
            dispatch({ type: 'AUTH_LOGOUT' });
          }
        }
      } catch {
        await authService.clearTokens();
        dispatch({ type: 'AUTH_LOGOUT' });
      }
    };

    initializeAuth();
  }, []);

  const createWallet = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<AuthApiResponse<unknown>> => {
    dispatch({ type: 'AUTH_START' });
    try {
      const response = await authService.createWallet({
        email,
        password,
        full_name: fullName,
      });
      if (!response.success) {
        dispatch({
          type: 'AUTH_FAILURE',
          payload: response.message || 'Wallet creation failed',
        });
      }
      return response;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Wallet creation failed';
      dispatch({ type: 'AUTH_FAILURE', payload: msg });
      return {
        success: false,
        message: msg,
        data: null,
        error: msg,
      };
    }
  };

  const signin = async (
    email: string,
    password: string,
    rememberMe = true
  ): Promise<AuthApiResponse<unknown>> => {
    dispatch({ type: 'AUTH_START' });
    try {
      const response = await authService.signin({ email, password });
      if (response.success && response.data) {
        const { session } = response.data as { session: Session };
        await authService.setTokens(
          session.access_token,
          session.refresh_token,
          session.expires_at
        );

        const userResponse = await authService.getCurrentUser();
        if (userResponse.success && userResponse.data) {
          const wallet: Wallet = {
            id: userResponse.data.wallet_id || 'wallet_id',
            address: userResponse.data.wallet_address,
            chain_type: userResponse.data.chain_type || 'ethereum',
          };
          dispatch({
            type: 'AUTH_SUCCESS',
            payload: {
              user: userResponse.data,
              wallet,
              session,
            },
          });

          // Create Solana wallet once at signup/first auth (idempotent; never creates again)
          ensureSolanaWalletAfterSignup();
        }
      } else {
        dispatch({
          type: 'AUTH_FAILURE',
          payload: response.message || 'Signin failed',
        });
      }
      return response;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Signin failed';
      dispatch({ type: 'AUTH_FAILURE', payload: msg });
      return {
        success: false,
        message: msg,
        data: null,
        error: msg,
      };
    }
  };

  const signinWithGoogle = async (): Promise<void> => {
    const redirectUri = 'lisar://auth/callback';
    try {
      dispatch({ type: 'AUTH_START' });
      const response = await authService.initiateGoogleAuth(redirectUri);
      if (!response.success || !response.data?.url) {
        dispatch({
          type: 'AUTH_FAILURE',
          payload: response.message || 'Google OAuth failed',
        });
        return;
      }

      const WebBrowser = await import('expo-web-browser');
      const result = await WebBrowser.openAuthSessionAsync(
        response.data.url,
        redirectUri
      );

      if (result.type !== 'success' || !result.url) {
        if (result.type === 'cancel' || result.type === 'dismiss') {
          dispatch({ type: 'AUTH_CLEAR_ERROR' });
        } else {
          dispatch({
            type: 'AUTH_FAILURE',
            payload: 'Google sign-in was cancelled or failed',
          });
        }
        return;
      }

      const callbackResponse =
        await authService.handleGoogleCallbackFromRedirectUrl(result.url);

      if (!callbackResponse.success || !callbackResponse.data) {
        dispatch({
          type: 'AUTH_FAILURE',
          payload:
            callbackResponse.message || 'Google sign-in could not be completed',
        });
        return;
      }

      const data = callbackResponse.data as {
        user: { id: string; email: string; user_metadata?: Record<string, unknown>; created_at: string; updated_at: string };
        wallet: { wallet_id: string; wallet_address: string; privy_user_id: string };
        session: { access_token: string; refresh_token: string; expires_at?: number };
      };

      await authService.setTokens(
        data.session.access_token,
        data.session.refresh_token,
        data.session.expires_at
      );

      const avatarUrl =
        (data.user.user_metadata?.avatar_url as string) ??
        (data.user.user_metadata?.picture as string) ??
        '';
      const user: User = {
        user_id: data.user.id,
        email: data.user.email,
        username: data.user.email.split('@')[0],
        full_name: (data.user.user_metadata?.full_name as string) ?? '',
        wallet_address:
          (data.user.user_metadata?.wallet_address as string) ??
          data.wallet.wallet_address,
        wallet_id: data.wallet.wallet_id,
        chain_type: 'ethereum',
        privy_user_id: data.wallet.privy_user_id,
        fiat_balance: 0,
        lpt_balance: 0,
        is_suspended: false,
        created_date: data.user.created_at,
        updated_at: data.user.updated_at,
        img: avatarUrl,
        is_totp_enabled: false,
      };
      const wallet: Wallet = {
        id: data.wallet.wallet_id,
        address: data.wallet.wallet_address,
        chain_type: 'ethereum',
      };

      dispatch({
        type: 'AUTH_SUCCESS',
        payload: {
          user,
          wallet,
          session: {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_in: 3600,
            expires_at: data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
            token_type: 'bearer',
          },
        },
      });

      ensureSolanaWalletAfterSignup();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Google OAuth failed';
      dispatch({ type: 'AUTH_FAILURE', payload: msg });
    }
  };

  const logout = async (): Promise<void> => {
    await authService.logout();
    dispatch({ type: 'AUTH_LOGOUT' });
  };

  const forgotPassword = async (
    email: string
  ): Promise<AuthApiResponse<unknown>> => {
    try {
      return await authService.forgotPassword({ email });
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Failed to send reset email';
      return { success: false, message: msg, data: null, error: msg };
    }
  };

  const clearError = (): void => {
    dispatch({ type: 'AUTH_CLEAR_ERROR' });
  };

  const refreshUser = async (): Promise<void> => {
    try {
      const response = await authService.getCurrentUser();
      if (response.success && response.data) {
        dispatch({ type: 'AUTH_UPDATE_USER', payload: response.data });
      }
    } catch {
      // Silent fail
    }
  };

  const updateProfile = async (
    data: UpdateProfileRequest
  ): Promise<AuthApiResponse<User>> => {
    const response = await authService.updateProfile(data);
    if (response.success && response.data) {
      dispatch({ type: 'AUTH_UPDATE_USER', payload: response.data });
    }
    return response;
  };

  const value: AuthContextType = {
    state,
    createWallet,
    signin,
    signinWithGoogle,
    logout,
    forgotPassword,
    clearError,
    refreshUser,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
