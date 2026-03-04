/**
 * Export Wallet Drawer - bottom sheet
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Copy, Check, Eye, EyeOff } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useOverlay } from '../../contexts/OverlayContext';
import { authService } from '../../services/auth/authService';
import { walletService } from '../../services/wallet/walletService';
import { totpService } from '../../services/totp/totpService';
import { COLORS } from '../../theme/colors';

type ExportStep = 'intro' | 'confirm' | 'otp' | 'result';

interface ExportWalletDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportWalletDrawer: React.FC<ExportWalletDrawerProps> = ({
  isOpen,
  onClose,
}) => {
  const { state } = useAuth();
  const { showDrawer, hideDrawer } = useOverlay();
  const [exportStep, setExportStep] = useState<ExportStep>('intro');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerifyingOTP, setIsVerifyingOTP] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [exportError, setExportError] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setExportStep('intro');
      setExportPassword('');
      setOtpCode('');
      setPrivateKey('');
      setExportError('');
    }
  }, [isOpen]);

  const handleClose = () => {
    setExportStep('intro');
    setExportPassword('');
    setOtpCode('');
    setPrivateKey('');
    setExportError('');
    onClose();
    hideDrawer();
  };

  const handlePasswordConfirm = async () => {
    setExportError('');
    if (!state.user?.email) {
      setExportError('No user email found.');
      return;
    }
    if (!exportPassword.trim()) {
      setExportError('Please enter your password.');
      return;
    }
    setIsVerifying(true);
    try {
      const loginResp = await authService.signin({
        email: state.user.email,
        password: exportPassword.trim(),
      });
      if (!loginResp.success) {
        setExportError(loginResp.message || 'Incorrect password.');
        return;
      }
      setExportStep('otp');
      setExportError('');
    } catch {
      setExportError('An error occurred. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleOTPVerify = async () => {
    if (otpCode.replace(/\D/g, '').length !== 6 || isVerifyingOTP) return;
    setIsVerifyingOTP(true);
    setExportError('');
    try {
      const response = await totpService.verify({
        token: otpCode.replace(/\D/g, ''),
      });
      if (response.success) {
        await handleExport();
      } else {
        setExportError(
          response.error || response.message || 'Invalid code. Please try again.'
        );
        setOtpCode('');
      }
    } catch (err: any) {
      setExportError(err?.message || 'Verification failed. Please try again.');
      setOtpCode('');
    } finally {
      setIsVerifyingOTP(false);
    }
  };

  const handleExport = async () => {
    setExportError('');
    if (!state.user?.wallet_id) {
      setExportError('No wallet ID found.');
      return;
    }
    setIsExporting(true);
    try {
      const exportResp = await walletService.exportWallet(state.user.wallet_id);
      if (exportResp.success && exportResp.privateKey) {
        setPrivateKey(exportResp.privateKey);
        setExportStep('result');
      } else {
        setExportError('Failed to export private key. Try again.');
      }
    } catch {
      setExportError('An error occurred. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyPrivateKey = async () => {
    if (privateKey) {
      await Clipboard.setStringAsync(privateKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  const title =
    exportStep === 'intro'
      ? 'Export your wallet'
      : exportStep === 'confirm'
        ? 'Confirm your password'
        : exportStep === 'otp'
          ? 'Authenticator Verification'
          : 'Your private key';

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.keyboard}
          >
            <View style={styles.content}>
              <View style={styles.handle} />
              <Text style={styles.title}>{title}</Text>

              <ScrollView
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
              {exportStep === 'intro' && (
                <Text style={styles.bodyText}>
                  You are always in control of your funds. Please be careful with
                  the next action. Your private key grants full access to your
                  wallet don't share it with anyone.
                </Text>
              )}

              {exportStep === 'confirm' && (
                <View style={styles.section}>
                  <Text style={styles.bodyText}>
                    Enter your account password to confirm your identity.
                  </Text>
                  <View style={styles.inputWrap}>
                    <TextInput
                      style={styles.input}
                      value={exportPassword}
                      onChangeText={(t) => {
                        setExportPassword(t);
                        setExportError('');
                      }}
                      placeholder="Enter your account password"
                      placeholderTextColor="#6b7280"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? (
                        <EyeOff size={20} color="#9ca3af" />
                      ) : (
                        <Eye size={20} color="#9ca3af" />
                      )}
                    </TouchableOpacity>
                  </View>
                  {exportError ? (
                    <Text style={styles.errorText}>{exportError}</Text>
                  ) : null}
                </View>
              )}

              {exportStep === 'otp' && (
                <View style={styles.section}>
                  <Text style={styles.bodyText}>
                    Enter the 6-digit code from your authenticator app.
                  </Text>
                  <TextInput
                    style={[styles.input, exportError ? styles.inputError : null]}
                    value={otpCode}
                    onChangeText={(t) => {
                      setOtpCode(t.replace(/\D/g, '').slice(0, 6));
                      setExportError('');
                    }}
                    placeholder="000000"
                    placeholderTextColor="#6b7280"
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!isVerifyingOTP && !isExporting}
                  />
                  {exportError ? (
                    <Text style={styles.errorText}>{exportError}</Text>
                  ) : null}
                  <Text style={styles.setupLink}>
                    No authenticator app? Setup 2FA from Profile.
                  </Text>
                </View>
              )}

              {exportStep === 'result' && (
                <View style={styles.section}>
                  <Text style={styles.bodyText}>
                    Your private key has been exported. Keep it safe and never
                    share it with anyone.
                  </Text>
                  <View style={styles.row}>
                    <TextInput
                      style={styles.privateKeyInput}
                      value={privateKey}
                      editable={false}
                      multiline
                      numberOfLines={3}
                    />
                    <TouchableOpacity
                      style={[styles.copyBtn, copied && styles.copyBtnActive]}
                      onPress={handleCopyPrivateKey}
                    >
                      {copied ? (
                        <Check size={18} color={COLORS.accent} />
                      ) : (
                        <Copy size={18} color={COLORS.accent} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.footer}>
              {exportStep === 'intro' && (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setExportStep('confirm')}
                >
                  <Text style={styles.primaryBtnText}>Export Wallet</Text>
                </TouchableOpacity>
              )}

              {exportStep === 'confirm' && (
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    (isVerifying || isExporting) && styles.primaryBtnDisabled,
                  ]}
                  onPress={handlePasswordConfirm}
                  disabled={isVerifying || isExporting}
                >
                  {isVerifying ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Continue</Text>
                  )}
                </TouchableOpacity>
              )}

              {exportStep === 'otp' && (
                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    (otpCode.replace(/\D/g, '').length !== 6 ||
                      isVerifyingOTP ||
                      isExporting) &&
                      styles.primaryBtnDisabled,
                  ]}
                  onPress={handleOTPVerify}
                  disabled={
                    otpCode.replace(/\D/g, '').length !== 6 ||
                    isVerifyingOTP ||
                    isExporting
                  }
                >
                  {isVerifyingOTP || isExporting ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Verify</Text>
                  )}
                </TouchableOpacity>
              )}

              {exportStep === 'result' && (
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleClose}
                >
                  <Text style={styles.primaryBtnText}>Done</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Pressable>,
        { onClose: handleClose }
      );
      return () => hideDrawer();
    }
  }, [
    isOpen,
    exportStep,
    exportPassword,
    otpCode,
    exportError,
    privateKey,
    showPassword,
    copied,
    isVerifying,
    isVerifyingOTP,
    isExporting,
    title,
    showDrawer,
    hideDrawer,
  ]);

  return null;
};

const styles = StyleSheet.create({
  keyboard: { width: '100%' },
  content: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  scroll: { maxHeight: 320 },
  bodyText: {
    color: '#d1d5db',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
  },
  section: { marginBottom: 16 },
  inputWrap: { position: 'relative' },
  input: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    paddingRight: 48,
    fontSize: 16,
    color: COLORS.text,
    marginBottom: 8,
  },
  inputError: { borderColor: '#ef4444' },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: 14,
    padding: 4,
  },
  errorText: { color: '#ef4444', fontSize: 14, marginTop: 4, marginBottom: 8 },
  setupLink: {
    color: COLORS.accent,
    fontSize: 14,
    marginTop: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  privateKeyInput: {
    flex: 1,
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    padding: 14,
    fontSize: 12,
    color: COLORS.text,
    maxHeight: 100,
  },
  copyBtn: {
    padding: 12,
    backgroundColor: '#1f1f1f',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
  },
  copyBtnActive: { borderColor: COLORS.accent },
  footer: { marginTop: 24 },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
});
