/**
 * Authentication API Service for React Native
 * Uses AsyncStorage for token persistence
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';
import type {
  AuthApiResponse,
  CreateWalletRequest,
  CreateWalletResponse,
  LoginRequest,
  LoginResponse,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  GoogleOAuthResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  UpdateProfileRequest,
  User,
} from './types';

const AUTH_TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const AUTH_EXPIRY_KEY = 'auth_expiry';

export class AuthService {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    this.baseUrl = env.API_BASE_URL;
    this.timeout = 100000;
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {},
    retryOn401 = true
  ): Promise<AuthApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const token = await this.getStoredToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const data = await response.json();

      if (response.status === 401 && retryOn401) {
        const isPublicEndpoint =
          endpoint.includes('/signin') ||
          endpoint.includes('/create') ||
          endpoint.includes('/google') ||
          endpoint.includes('/forgot-password') ||
          endpoint.includes('/refresh');

        if (!isPublicEndpoint) {
          const refreshToken = await this.getStoredRefreshToken();
          if (refreshToken) {
            try {
              const refreshResult = await this.refreshToken({ refreshToken });
              if (refreshResult.success && refreshResult.data?.access_token) {
                return this.makeRequest<T>(endpoint, options, false);
              }
            } catch {
              // Token refresh failed
            }
          }
          await this.removeStoredTokens();
        }
      }

      if (!response.ok) {
        return {
          success: false,
          message: data.message || 'An error occurred',
          data: null as T,
          error: data.error || `HTTP ${response.status}`,
        };
      }

      return {
        success: true,
        message: data.message || 'Success',
        data: data.data ?? data,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      return {
        success: false,
        message: 'Network error occurred',
        data: null as T,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async getStoredToken(): Promise<string | null> {
    return AsyncStorage.getItem(AUTH_TOKEN_KEY);
  }

  private async getStoredRefreshToken(): Promise<string | null> {
    return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  }

  private async removeStoredTokens(): Promise<void> {
    await AsyncStorage.multiRemove([
      AUTH_TOKEN_KEY,
      REFRESH_TOKEN_KEY,
      AUTH_EXPIRY_KEY,
    ]);
  }

  async createWallet(
    request: CreateWalletRequest
  ): Promise<AuthApiResponse<CreateWalletResponse>> {
    return this.makeRequest<CreateWalletResponse>('/users/create-with-wallet', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async signin(
    request: LoginRequest
  ): Promise<AuthApiResponse<LoginResponse>> {
    return this.makeRequest<LoginResponse>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  /**
   * Initiate Google OAuth. For mobile, pass redirect_uri so the backend returns a URL
   * that redirects back to the app (e.g. lisar://auth/callback).
   */
  async initiateGoogleAuth(
    redirectUri?: string
  ): Promise<AuthApiResponse<{ url: string }>> {
    const url = redirectUri
      ? `${this.baseUrl}/auth/google?redirect_uri=${encodeURIComponent(redirectUri)}`
      : `${this.baseUrl}/auth/google`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      const apiUrl = data?.data?.url ?? data?.url;
      if (!res.ok || !apiUrl) {
        return {
          success: false,
          message: data?.message ?? 'Failed to get Google auth URL',
          data: null as unknown as { url: string },
          error: data?.error,
        };
      }
      return { success: true, message: 'OK', data: { url: apiUrl } };
    } catch (e) {
      return {
        success: false,
        message: (e as Error)?.message ?? 'Failed to initiate Google OAuth',
        data: null as unknown as { url: string },
        error: (e as Error)?.message,
      };
    }
  }

  /**
   * Exchange the redirect URL from Google OAuth (with tokens in hash or query)
   * for a session. Same as web handleGoogleCallback but takes the redirect URL.
   */
  async handleGoogleCallbackFromRedirectUrl(
    redirectUrl: string
  ): Promise<AuthApiResponse<GoogleOAuthResponse>> {
    let access_token: string | null = null;
    let refresh_token: string | null = null;

    try {
      const parsed = new URL(redirectUrl);
      const params = parsed.hash
        ? new URLSearchParams(parsed.hash.substring(1))
        : parsed.searchParams;
      access_token = params.get('access_token');
      refresh_token = params.get('refresh_token');
    } catch {
      return {
        success: false,
        message: 'Invalid redirect URL',
        data: null as unknown as GoogleOAuthResponse,
        error: 'Invalid URL',
      };
    }

    if (!access_token) {
      return {
        success: false,
        message: 'Missing access token in Google OAuth response',
        data: null as unknown as GoogleOAuthResponse,
        error: 'Missing access token',
      };
    }

    const queryParams = new URLSearchParams({
      code: access_token,
      ...(refresh_token && { refresh_token }),
    });

    return this.makeRequest<GoogleOAuthResponse>(
      `/auth/google/callback?${queryParams.toString()}`,
      { method: 'GET' }
    );
  }

  async forgotPassword(
    request: ForgotPasswordRequest
  ): Promise<AuthApiResponse<ForgotPasswordResponse>> {
    return this.makeRequest<ForgotPasswordResponse>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getCurrentUser(): Promise<AuthApiResponse<User>> {
    const token = await this.getStoredToken();
    if (!token) {
      return {
        success: false,
        message: 'No authentication token found',
        data: null as unknown as User,
        error: 'Authentication required',
      };
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub;
      return this.makeRequest<User>(`/users/profile/${userId}`, {
        method: 'GET',
      });
    } catch {
      return {
        success: false,
        message: 'Failed to decode authentication token',
        data: null as unknown as User,
        error: 'Token decode error',
      };
    }
  }

  async logout(): Promise<AuthApiResponse<{ message: string; success: boolean }>> {
    try {
      await this.makeRequest('/auth/signout', {
        method: 'POST',
        body: JSON.stringify({}),
      });
    } catch {
      // Ignore
    }
    await this.removeStoredTokens();
    return {
      success: true,
      message: 'Logged out successfully',
      data: { message: 'Logged out successfully', success: true },
    };
  }

  async refreshToken(
    request: RefreshTokenRequest
  ): Promise<AuthApiResponse<RefreshTokenResponse>> {
    if (!request.refreshToken) {
      return {
        success: false,
        message: 'No refresh token provided',
        data: null as unknown as RefreshTokenResponse,
        error: 'Missing refresh token',
      };
    }

    const response = await this.makeRequest<RefreshTokenResponse>(
      '/auth/refresh',
      {
        method: 'POST',
        body: JSON.stringify({ refreshToken: request.refreshToken }),
      },
      false
    );

    if (response.success && response.data) {
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, response.data.access_token);
      await AsyncStorage.setItem(
        REFRESH_TOKEN_KEY,
        response.data.refresh_token
      );
      if (response.data.expires_at) {
        await AsyncStorage.setItem(
          AUTH_EXPIRY_KEY,
          response.data.expires_at.toString()
        );
      }
    } else {
      await this.removeStoredTokens();
    }

    return response;
  }

  // Token storage helpers for AuthContext
  async setTokens(
    accessToken: string,
    refreshToken: string,
    expiresAt?: number
  ): Promise<void> {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, accessToken);
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (expiresAt !== undefined) {
      await AsyncStorage.setItem(AUTH_EXPIRY_KEY, expiresAt.toString());
    }
  }

  async clearTokens(): Promise<void> {
    await this.removeStoredTokens();
  }

  async getStoredTokens(): Promise<{
    token: string | null;
    refreshToken: string | null;
    expiry: string | null;
  }> {
    const [token, refreshToken, expiry] = await Promise.all([
      AsyncStorage.getItem(AUTH_TOKEN_KEY),
      AsyncStorage.getItem(REFRESH_TOKEN_KEY),
      AsyncStorage.getItem(AUTH_EXPIRY_KEY),
    ]);
    return { token, refreshToken, expiry };
  }

  async updateProfile(
    request: UpdateProfileRequest
  ): Promise<AuthApiResponse<User>> {
    const token = await this.getStoredToken();
    if (!token) {
      return {
        success: false,
        message: 'No authentication token found',
        data: null as unknown as User,
        error: 'Authentication required',
      };
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub;
      return this.makeRequest<User>(`/users/profile/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify(request),
      });
    } catch {
      return {
        success: false,
        message: 'Failed to decode authentication token',
        data: null as unknown as User,
        error: 'Token decode error',
      };
    }
  }

  /**
   * Upload profile image to Cloudinary (React Native: pass uri from image picker).
   * Optionally pass type and fileName for the part.
   */
  async uploadProfileImage(params: {
    uri: string;
    type?: string;
    fileName?: string;
  }): Promise<AuthApiResponse<{ imageUrl: string }>> {
    const { uri, type = 'image/jpeg', fileName = 'photo.jpg' } = params;
    try {
      const formData = new FormData();
      formData.append('file', {
        uri,
        type,
        name: fileName,
      } as unknown as Blob);
      formData.append('upload_preset', 'lisar_profiles');
      formData.append('folder', 'lisar-profiles');

      const response = await fetch(
        'https://api.cloudinary.com/v1_1/dgz4c3ahz/image/upload',
        {
          method: 'POST',
          body: formData,
          headers: {},
        }
      );

      const data = await response.json();

      if (data.secure_url) {
        return {
          success: true,
          message: 'Image uploaded successfully',
          data: { imageUrl: data.secure_url },
        };
      }
      return {
        success: false,
        message: data.error?.message || 'Failed to upload image',
        data: null as unknown as { imageUrl: string },
        error: data.error?.message,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to upload image',
        data: null as unknown as { imageUrl: string },
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export const authService = new AuthService();
