import React, { useState, useEffect, useCallback } from 'react';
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
import { Eye, EyeOff, ChevronDown, ChevronUp, CheckCircle2, XCircle } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import { GoogleLogo } from '../components/ui/GoogleLogo';
import { validateReferralCode, applyReferralCode } from '../services/campaign/campaignService';

export const SignupScreen: React.FC<{
  navigation: {
    navigate: (name: string, params?: object) => void;
    replace: (name: string) => void;
  };
}> = ({ navigation }) => {
  const { createWallet, signinWithGoogle } = useAuth();
  const { showError, showAlert } = useAlert();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showReferralCode, setShowReferralCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isValidatingReferral, setIsValidatingReferral] = useState(false);
  const [referralValidation, setReferralValidation] = useState<{
    isValid: boolean | null;
    message: string;
  }>({ isValid: null, message: '' });

  const validateReferral = useCallback(async (code: string) => {
    if (!code) {
      setReferralValidation({ isValid: null, message: '' });
      return;
    }
    setIsValidatingReferral(true);
    try {
      const response = await validateReferralCode(code);
      if (response.success && response.data) {
        setReferralValidation({
          isValid: response.data.valid,
          message: response.data.valid ? 'Valid referral code' : 'Invalid referral code',
        });
      } else {
        setReferralValidation({
          isValid: false,
          message: response.message || 'Invalid referral code',
        });
      }
    } catch {
      setReferralValidation({ isValid: false, message: 'Failed to validate code' });
    } finally {
      setIsValidatingReferral(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (referralCode) {
        validateReferral(referralCode);
      } else {
        setReferralValidation({ isValid: null, message: '' });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [referralCode, validateReferral]);

  const handleSubmit = async () => {
    if (!isFormValid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await createWallet(email, password, fullName);
      if (response.success) {
        // Apply referral code if provided and valid (don't block signup on failure)
        if (referralCode && referralValidation.isValid) {
          try {
            await applyReferralCode(referralCode);
          } catch {
            // Silently ignore - user account was created successfully
          }
        }
        showAlert({
          title: 'Account Created',
          message:
            'Your account has been created. Please check your email to confirm, then log in.',
          variant: 'success',
          primaryAction: {
            label: 'OK',
            onPress: () => navigation.replace('Login'),
          },
        });
      } else {
        showError(
          'Something went wrong',
          response.message || 'Failed to create account'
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

  const handleGoogleSignup = async () => {
    try {
      await signinWithGoogle();
    } catch {
      showError('Something went wrong', 'Failed to initiate Google sign-up.');
    }
  };

  const isFormValid =
    !!fullName &&
    !!email &&
    !!password &&
    password.length >= 8 &&
    // If referral code is provided, it must be valid
    (!referralCode || referralValidation.isValid === true);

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

        <Text style={styles.title}>Create an account</Text>
        <Text style={styles.subtitle}>
          Enter your details to get started with Lisar
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Enter Full Name</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="John Doe"
            placeholderTextColor={COLORS.textMuted}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Enter Email Address</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="example@gmail.com"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Set Your Password</Text>
          <View style={styles.passwordWrapper}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password (min 8 characters)"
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
          {password.length > 0 && password.length < 8 && (
            <Text style={styles.warning}>Must be at least 8 characters</Text>
          )}

          {/* Referral Code (Optional) */}
          <View style={styles.referralSection}>
            <TouchableOpacity
              style={styles.referralHeader}
              onPress={() => setShowReferralCode(!showReferralCode)}
              activeOpacity={0.7}
            >
              <Text style={styles.referralLabel}>
                Referral code <Text style={styles.referralOptional}>(Optional)</Text>
              </Text>
              {showReferralCode ? (
                <ChevronUp size={20} color={COLORS.textMuted} />
              ) : (
                <ChevronDown size={20} color={COLORS.textMuted} />
              )}
            </TouchableOpacity>

            {showReferralCode && (
              <View style={styles.referralContent}>
                <View style={styles.referralInputWrapper}>
                  <TextInput
                    style={styles.referralInput}
                    value={referralCode}
                    onChangeText={setReferralCode}
                    placeholder="Enter referral code"
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                  />
                  {referralCode.length > 0 && (
                    <View style={styles.referralIcon}>
                      {isValidatingReferral ? (
                        <ActivityIndicator size="small" color={COLORS.textMuted} />
                      ) : referralValidation.isValid === true ? (
                        <CheckCircle2 size={20} color={COLORS.accent} />
                      ) : referralValidation.isValid === false ? (
                        <XCircle size={20} color="#ef4444" />
                      ) : null}
                    </View>
                  )}
                </View>
                {referralCode.length > 0 && !isValidatingReferral && referralValidation.message &&
                  (
                    <Text
                      style={[
                        styles.referralValidation,
                        referralValidation.isValid ? styles.referralValid : styles.referralInvalid,
                      ]}
                    >
                      {referralValidation.message}
                    </Text>
                  )}
              </View>
            )}
          </View>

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
                Create account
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
            onPress={handleGoogleSignup}
          >
            <GoogleLogo size={20} />
            <Text style={styles.googleButtonText}>Continue with Google</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Log in</Text>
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
    marginBottom: 8,
  },
  eyeButton: {
    position: 'absolute',
    right: 12,
    top: 14,
  },
  warning: {
    fontSize: 14,
    color: COLORS.warning,
    marginBottom: 20,
  },
  referralSection: {
    marginBottom: 24,
    marginTop: 16,
  },
  referralHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  referralLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  referralOptional: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  referralContent: {
    marginTop: 12,
  },
  referralInputWrapper: {
    position: 'relative',
  },
  referralInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingRight: 48,
    fontSize: 16,
    color: COLORS.text,
  },
  referralIcon: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  referralValidation: {
    fontSize: 13,
    marginTop: 8,
  },
  referralValid: {
    color: COLORS.accent,
  },
  referralInvalid: {
    color: '#ef4444',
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
});
