import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootStackParamList = {
  HomeScreen: undefined;
  InterestScreen: undefined;
  LearnScreen: undefined;
  EarnScreen: undefined;
  Profile: undefined;
  Campaign: undefined;
  Notifications: { initialTab?: 'notifications' | 'history' };
  WalletDetail: { walletType: 'savings' | 'staking' };
  TransactionDetail: { id: string };
  Deposit: { walletType?: 'savings' | 'staking'; presetAmount?: number; provider?: 'perena' | 'maple'; tierTitle?: string };
  DepositWebView: { url: string };
  OnchainDeposit: { walletType?: 'savings' | 'staking'; provider?: 'perena' | 'maple' };
  Save: { walletType?: string; provider?: string; tierTitle?: string };
  Validator: { tierName?: string; tierNumber?: number; tierTitle?: string } | undefined;
  ValidatorDetails: { validatorId: string };
  Stake: { validatorId?: string };
  UnstakeAmount: { validatorId: string };
  ConfirmUnstake: { validatorId: string; amount: string };
  WithdrawStake: { validatorId: string; unbondingLockId: number; amount: string };
  Portfolio: { walletType?: 'savings' | 'staking' };
  PortfolioSummary: { walletType?: 'savings' | 'staking' };
  PortfolioPositions: { walletType?: 'savings' | 'staking' };
  Withdraw: { walletType?: 'savings' | 'staking'; provider?: 'maple' | 'perena'; tierTitle?: string; lptAmount?: string };
  LearnDetail: { slug: string };
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type RootNavigationProp = NativeStackNavigationProp<RootStackParamList>;
