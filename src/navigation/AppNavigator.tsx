import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useAuth } from '../contexts/AuthContext';
import {
  LoginScreen,
  SignupScreen,
  ForgotPasswordScreen,
  ProfileScreen,
  CampaignScreen,
  LearnDetailScreen,
  NotificationsScreen,
  WalletDetailScreen,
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
} from '../screens';
import { MainTabs } from './MainTabs';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  const { state } = useAuth();

  if (state.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.bg },
          animation: 'slide_from_right',
        }}
      >
        {state.isAuthenticated ? (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Campaign" component={CampaignScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="WalletDetail" component={WalletDetailScreen} />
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
            <Stack.Screen
              name="LearnDetail"
              component={LearnDetailScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
