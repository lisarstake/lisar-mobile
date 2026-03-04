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

export interface LinkedAccount {
  account_number: string;
  bank_code: string;
  bank_name: string;
}

export interface UpdateProfileRequest {
  full_name?: string;
  img?: string;
  DOB?: string;
  country?: string;
  state?: string;
  fiat_type?: string;
  linked_account?: LinkedAccount | null;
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
  linked_account?: LinkedAccount | null;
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

// Google OAuth (match web for callback response)
export interface GoogleOAuthUser {
  id: string;
  email: string;
  email_confirmed_at?: string;
  user_metadata: {
    full_name?: string;
    wallet_address?: string;
    avatar_url?: string;
    picture?: string;
  };
  created_at: string;
  updated_at: string;
  last_sign_in_at?: string;
}

export interface GoogleOAuthWallet {
  wallet_id: string;
  wallet_address: string;
  privy_user_id: string;
}

export interface GoogleOAuthResponse {
  success?: boolean;
  message?: string;
  user: GoogleOAuthUser;
  session: Session;
  wallet: GoogleOAuthWallet;
}
