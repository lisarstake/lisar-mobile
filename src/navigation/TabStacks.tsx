import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import {
  HomeScreen,
  ProfileScreen,
  CampaignScreen,
  NotificationsScreen,
  TransactionHistoryScreen,
  WalletDetailScreen,
  TransactionDetailScreen,
  DepositScreen,
  DepositWebViewScreen,
  OnchainDepositScreen,
  SaveScreen,
  ValidatorScreen,
  ValidatorDetailsScreen,
  StakeScreen,
  UnstakeAmountScreen,
  ConfirmUnstakeScreen,
  WithdrawStakeScreen,
  PortfolioScreen,
  PortfolioSummaryScreen,
  PortfolioPositionsScreen,
  WithdrawScreen,
  InterestScreen,
  LearnScreen,
  LearnDetailScreen,
  EarnScreen,
} from '../screens';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

const defaultScreenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: COLORS.bg },
  animation: 'slide_from_right' as const,
};

/**
 * Home tab stack
 */
export const HomeStack: React.FC = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen name="HomeScreen" component={HomeScreen} />
    <Stack.Screen name="WalletDetail" component={WalletDetailScreen} />
    <Stack.Screen name="TransactionDetail" component={TransactionDetailScreen} />
    <Stack.Screen name="Deposit" component={DepositScreen} />
    <Stack.Screen name="DepositWebView" component={DepositWebViewScreen} />
    <Stack.Screen name="OnchainDeposit" component={OnchainDepositScreen} />
    <Stack.Screen name="Save" component={SaveScreen} />
    <Stack.Screen name="Validator" component={ValidatorScreen} />
    <Stack.Screen name="ValidatorDetails" component={ValidatorDetailsScreen} />
    <Stack.Screen name="Stake" component={StakeScreen} />
    <Stack.Screen name="UnstakeAmount" component={UnstakeAmountScreen} />
    <Stack.Screen name="ConfirmUnstake" component={ConfirmUnstakeScreen} />
    <Stack.Screen name="WithdrawStake" component={WithdrawStakeScreen} />
    <Stack.Screen name="Portfolio" component={PortfolioScreen} />
    <Stack.Screen name="PortfolioSummary" component={PortfolioSummaryScreen} />
    <Stack.Screen name="PortfolioPositions" component={PortfolioPositionsScreen} />
    <Stack.Screen name="Withdraw" component={WithdrawScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="Campaign" component={CampaignScreen} />
  </Stack.Navigator>
);

/**
 * Interest tab stack
 */
export const InterestStack: React.FC = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen name="InterestScreen" component={InterestScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
  </Stack.Navigator>
);

/**
 * Learn tab stack  
 */
export const LearnStack: React.FC = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen name="LearnScreen" component={LearnScreen} />
    <Stack.Screen name="LearnDetail" component={LearnDetailScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
  </Stack.Navigator>
);

/**
 * Earn tab stack
 */
export const EarnStack: React.FC = () => (
  <Stack.Navigator screenOptions={defaultScreenOptions}>
    <Stack.Screen name="EarnScreen" component={EarnScreen} />
    <Stack.Screen name="Campaign" component={CampaignScreen} />
    <Stack.Screen name="Profile" component={ProfileScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
  </Stack.Navigator>
);
