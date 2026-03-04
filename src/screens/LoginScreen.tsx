import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useAlert } from '../contexts/AlertContext';
import { useBiometric } from '../contexts/BiometricContext';
import { authService } from '../services/auth/authService';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { GoogleLogo } from '../components/ui/GoogleLogo';

export const LoginScreen: React.FC<{
  navigation: { navigate: (name: string, params?: object) => void };
}> = ({ navigation }) => {
  const { signin, signinWithGoogle, state, refreshUser } = useAuth();
  const { showError } = useAlert();
  const { isBiometricEnabled, authenticateWithBiometric } = useBiometric();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isBiometricEnabled && !state.isLoading) {
      const attemptBiometricLogin = async () => {
        try {
          const credentials = await authenticateWithBiometric();
          if (credentials && credentials.refreshToken) {
            const refreshResponse = await authService.refreshToken({ refreshToken: credentials.refreshToken });
            if (refreshResponse.success && refreshResponse.data) {
              await authService.setTokens(
                refreshResponse.data.access_token,
                refreshResponse.data.refresh_token,
                refreshResponse.data.expires_at
              );
              await refreshUser();
            } else {
              showError('Something went wrong', 'Biometric sign-in failed. Please log in manually.');
            }
          }
        } catch {
          // Silent fail - user can still login manually
        }
      };
      attemptBiometricLogin();
    }
  }, [isBiometricEnabled]);

  const handleSubmit = async () => {
    if (!email || !password || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await signin(email, password, true);
      if (response.success) {
      
      } else {
        showError(
          'Something went wrong',
          response.error || 'Invalid email or password'
        );
      }
    } catch (error) {
      showError(
        'Something went wrong',
        'Unable to connect. Please check your internet connection.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signinWithGoogle();
      
    } catch {
      showError(
        'Something went wrong',
        'Failed to initiate Google sign-in.'
      );
    }
  };

  const isFormValid = !!email && !!password;

  if (state.isLoading && !isSubmitting) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Checking session...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/lisar-wordmark.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>Log in to your account</Text>
        <Text style={styles.subtitle}>Welcome back! Please enter your details</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Enter Email Address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="example@gmail.com"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Enter Your Password</Text>
          <View style={styles.passwordWrapper}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={20} color={COLORS.textMuted} />
              ) : (
                <Eye size={20} color={COLORS.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.forgotLink}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            <Text style={styles.forgotLinkText}>Forgot password</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.button,
              (!isFormValid || isSubmitting) && styles.buttonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={!isFormValid || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text
                style={[
                  styles.buttonText,
                  (!isFormValid || isSubmitting) && styles.buttonTextDisabled,
                ]}
              >
                Sign in
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.googleButton}
            onPress={handleGoogleLogin}
          >
            <GoogleLogo size={20} />
            <Text style={styles.googleButtonText}>Sign in with Google</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.footerLink}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    height: 24,
    width: 80,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 32,
  },
  form: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 20,
  },
  passwordWrapper: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 48,
    marginBottom: 12,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    top: 14,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  forgotLinkText: {
    color: COLORS.accent,
    fontSize: 14,
  },
  button: {
    backgroundColor: COLORS.accent,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  buttonDisabled: {
    backgroundColor: COLORS.disabled,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  buttonTextDisabled: {
    color: COLORS.text,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    color: COLORS.text,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    backgroundColor: COLORS.bg,
    paddingVertical: 14,
    borderRadius: 12,
  },
  googleButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: COLORS.text,
    fontSize: 16,
  },
  footerLink: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: '500',
  },
  loadingText: {
    color: COLORS.textMuted,
    marginTop: 16,
  },
});
