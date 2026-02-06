import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootStackParamList = {
  MainTabs: undefined;
  Profile: undefined;
  Campaign: undefined;
  Notifications: undefined;
  WalletDetail: { walletType: 'savings' | 'staking' };
  Deposit: { walletType?: 'savings' | 'staking'; presetAmount?: number };
  DepositWebView: { url: string };
  OnchainDeposit: { walletType?: 'savings' | 'staking'; provider?: 'perena' | 'maple' };
  Save: { walletType?: string; provider?: string };
  Validator: undefined;
  ValidatorDetails: { validatorId: string };
  Stake: { validatorId?: string };
  UnstakeAmount: { validatorId: string };
  ConfirmUnstake: { validatorId: string; amount: string };
  WithdrawStake: { validatorId: string; unbondingLockId: number; amount: string };
  Portfolio: { walletType?: 'savings' | 'staking' };
  PortfolioSummary: { walletType?: 'savings' | 'staking' };
  PortfolioPositions: { walletType?: 'savings' | 'staking' };
  Withdraw: { walletType?: 'savings' | 'staking' };
  LearnDetail: { slug: string };
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type RootNavigationProp = NativeStackNavigationProp<RootStackParamList>;
