/**
 * Authentication API Types
 */

export interface AuthApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error?: string;
}

export interface CreateWalletRequest {
  email: string;
  password: string;
  full_name: string;
}

export interface CreateWalletResponse {
  user: User;
  privy_user_id: string;
  wallet: Wallet;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: User;
  session: Session;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  success: boolean;
}

export interface UpdateProfileRequest {
  full_name?: string;
  img?: string;
  DOB?: string;
  country?: string;
  state?: string;
  fiat_type?: string;
}

export interface User {
  username?: string;
  is_totp_enabled?: boolean;
  user_id: string;
  email: string;
  full_name: string;
  wallet_address: string;
  wallet_id: string;
  chain_type: string;
  privy_user_id: string;
  img?: string;
  DOB?: string;
  country?: string;
  state?: string;
  fiat_type?: string;
  fiat_balance: number;
  lpt_balance: number;
  is_suspended: boolean;
  is_onboarded?: boolean;
  created_date: string;
  updated_at: string;
}

export interface Wallet {
  id: string;
  address: string;
  chain_type: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at: number;
  token_type: string;
}
