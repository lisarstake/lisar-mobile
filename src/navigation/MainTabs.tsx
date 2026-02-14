import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeStack, InterestStack, LearnStack, EarnStack } from './TabStacks';
import { COLORS } from '../theme/colors';

export type MainTabParamList = {
  Home: undefined;
  Interest: undefined;
  Learn: undefined;
  Earn: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();

/**
 * Bottom tab bar is always visible. Each tab has its own stack so the user
 * can always switch between Home, Interest, Learn, and Earn from any screen.
 */
export const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1a1a1a',
          borderTopColor: '#2a2a2a',
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: COLORS.accent,
        tabBarInactiveTintColor: '#9ca3af',
        tabBarLabelStyle: { fontSize: 12 },
        tabBarItemStyle: { paddingVertical: 8 },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeStack}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="wallet" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Interest"
        component={InterestStack}
        options={{
          tabBarLabel: 'Interest',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calculator" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Learn"
        component={LearnStack}
        options={{
          tabBarLabel: 'Learn',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Earn"
        component={EarnStack}
        options={{
          tabBarLabel: 'Earn',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cash" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};
