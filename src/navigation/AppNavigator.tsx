import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';
import { useAuth } from '../contexts/AuthContext';
import {
  LoginScreen,
  SignupScreen,
  ForgotPasswordScreen,
} from '../screens';
import { MainTabs } from './MainTabs';
import { OverlayProvider } from '../contexts/OverlayContext';
import { Loader } from '../components/ui/Loader';
import { COLORS } from '../theme/colors';

type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AppNavigator: React.FC = () => {
  const { state } = useAuth();

  if (state.isLoading) {
    return <Loader />;
  }

  return (
    <NavigationContainer>
      {state.isAuthenticated ? (
        <OverlayProvider>
          <MainTabs />
        </OverlayProvider>
      ) : (
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
};
