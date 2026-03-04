/**
 * Profile Screen - matches web ProfilePage: form, save, export wallet, 2FA link, success/error
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  Alert,
  Switch,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronDown, CircleArrowOutUpRight, Copy, Check, Camera, ArrowRight } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { useBiometric } from '../contexts/BiometricContext';
import { authService } from '../services/auth/authService';
import { rampService, BankInfo } from '../services/ramp';
import { ExportWalletDrawer } from '../components/general/ExportWalletDrawer';
import { SuccessDrawer } from '../components/ui/SuccessDrawer';
import { ErrorDrawer } from '../components/ui/ErrorDrawer';
import { COLORS } from '../theme/colors';

const CURRENCY_OPTIONS = [
  { value: 'NGN', label: 'Naira (₦)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
];

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { state, logout, updateProfile, refreshUser } = useAuth();
  const { 
    isBiometricAvailable, 
    isBiometricEnabled, 
    enableBiometric, 
    disableBiometric 
  } = useBiometric();

  const [formData, setFormData] = useState({
    fullName: '',
    depositAddress: '',
    preferredCurrency: 'USD',
    profileImage: '',
    dateOfBirth: '',
    country: '',
    state: '',
    is_totp_enabled: false,
    bankName: '',
    bankAccountNumber: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showExportDrawer, setShowExportDrawer] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showLinkedAccount, setShowLinkedAccount] = useState(false);
  const [banks, setBanks] = useState<BankInfo[]>([]);
  const [banksError, setBanksError] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [isLookingUpAccount, setIsLookingUpAccount] = useState(false);
  const [accountLookupError, setAccountLookupError] = useState('');
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [linkedAccount, setLinkedAccount] = useState<{
    account_number: string;
    bank_code: string;
    bank_name: string;
  } | null>(null);

  useEffect(() => {
    rampService.getBanks().then((res) => {
      if (res.success && res.data) {
        setBanks(res.data.sort((a, b) => a.name.trim().localeCompare(b.name.trim())));
      } else {
        setBanksError(res.error?.message ?? 'Failed to fetch banks');
      }
    });
  }, []);

  const handleBankSelect = (code: string) => {
    setBankCode(code);
    const bank = banks.find((b) => b.code === code);
    handleInputChange('bankName', bank?.name.trim() ?? '');
    setAccountLookupError('');
    setShowBankPicker(false);
  };

  const handleAccountNumberChange = async (value: string) => {
    handleInputChange('bankAccountNumber', value);
    setAccountLookupError('');
    if (value.length === 10 && bankCode) {
      setIsLookingUpAccount(true);
      try {
        const res = await rampService.lookupAccount({
          accountNumber: value,
          bankCode,
        });
        if (res.success && res.data) {
          const fetchedName = res.data.accountName;
          if (fetchedName && fetchedName !== formData.fullName) {
            handleInputChange('fullName', fetchedName);
          }
        } else {
          setAccountLookupError(res.error?.message ?? 'Account not found.');
        }
      } catch {
        setAccountLookupError('Could not verify account. Please check the details.');
      } finally {
        setIsLookingUpAccount(false);
      }
    }
  };

  useEffect(() => {
    const loadUserData = async () => {
      try {
        if (state.isLoading) return;
        if (state.user) {
          const linked = state.user.linked_account;
          setFormData({
            fullName: state.user.full_name || '',
            depositAddress: state.user.wallet_address || '',
            preferredCurrency: state.user.fiat_type || 'USD',
            profileImage: state.user.img || '',
            dateOfBirth: state.user.DOB || '',
            country: state.user.country || '',
            state: state.user.state || '',
            is_totp_enabled: state.user.is_totp_enabled || false,
            bankName: linked?.bank_name || '',
            bankAccountNumber: linked?.account_number || '',
          });
          setBankCode(linked?.bank_code || '');
          setLinkedAccount(linked || null);
        } else if (state.isAuthenticated) {
          await refreshUser();
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    };
    loadUserData();
  }, [state.user, state.isAuthenticated, state.isLoading, refreshUser]);

  const handleBack = () => navigation.goBack();

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveChanges = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const response = await updateProfile({
        full_name: formData.fullName,
        img: formData.profileImage,
        DOB: formData.dateOfBirth,
        country: formData.country,
        state: formData.state,
        fiat_type: formData.preferredCurrency,
        linked_account:
          formData.bankAccountNumber && bankCode
            ? {
                account_number: formData.bankAccountNumber,
                bank_code: bankCode,
                bank_name: formData.bankName,
              }
            : null,
      });
      if (response.success) {
        setShowSuccessDrawer(true);
        await refreshUser();
      } else {
        setErrorMessage(response.message || 'Failed to update profile. Please try again.');
        setShowErrorDrawer(true);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'An unexpected error occurred. Please try again.');
      setShowErrorDrawer(true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
    } catch {
      // still logout locally
    }
  };

  const handleCopyAddress = async () => {
    if (!formData.depositAddress) return;
    try {
      await Clipboard.setStringAsync(formData.depositAddress);
      setAddressCopied(true);
      setTimeout(() => setAddressCopied(false), 2000);
    } catch {
      // silent
    }
  };

  const handleUploadPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setErrorMessage('Permission to access photo library is required.');
        setShowErrorDrawer(true);
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const uri = result.assets[0].uri;
      const type = result.assets[0].mimeType || 'image/jpeg';
      setIsUploadingImage(true);
      const response = await authService.uploadProfileImage({
        uri,
        type,
        fileName: 'profile.jpg',
      });
      if (response.success && response.data) {
        handleInputChange('profileImage', response.data.imageUrl);
      } else {
        setErrorMessage(response.message || 'Failed to upload image');
        setShowErrorDrawer(true);
      }
    } catch (err: any) {
      if (err?.code === 'ERR_MODULE_NOT_FOUND' || err?.message?.includes('expo-image-picker')) {
        setErrorMessage('Image picker is not installed. Run: npx expo install expo-image-picker');
      } else {
        setErrorMessage(err?.message || 'Failed to upload image');
      }
      setShowErrorDrawer(true);
    } finally {
      setIsUploadingImage(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.headerBtn}>
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>User Profile</Text>
        <TouchableOpacity
          onPress={() => setShowExportDrawer(true)}
          style={styles.exportBtn}
          accessibilityLabel="Export wallet"
        >
          <CircleArrowOutUpRight color="#86B3F7" size={16} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            {formData.profileImage ? (
              <Image source={{ uri: formData.profileImage }} style={styles.avatarImage} />
            ) : null}
            <View
              style={[
                styles.avatarPlaceholder,
                formData.profileImage ? styles.avatarPlaceholderHidden : undefined,
              ]}
            >
              <Text style={styles.avatarInitial}>
                {formData.fullName ? formData.fullName.charAt(0).toUpperCase() : 'User'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.uploadBtn, isUploadingImage && styles.uploadBtnDisabled]}
            onPress={handleUploadPhoto}
            disabled={isUploadingImage}
          >
            <Camera size={16} color="#000" />
            <Text style={styles.uploadBtnText}>
              {isUploadingImage ? 'Uploading...' : 'Upload'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={formData.fullName}
            onChangeText={(v: string) => handleInputChange('fullName', v)}
            placeholder="Full name"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>Date of Birth</Text>
          <TextInput
            style={styles.input}
            value={formData.dateOfBirth}
            onChangeText={(v: string) => handleInputChange('dateOfBirth', v)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>Country</Text>
          <TextInput
            style={styles.input}
            value={formData.country}
            onChangeText={(v: string) => handleInputChange('country', v)}
            placeholder="e.g., USA, Nigeria, UK"
            placeholderTextColor="#6b7280"
          />

          <Text style={styles.label}>State/Province</Text>
          <TextInput
            style={styles.input}
            value={formData.state}
            onChangeText={(v: string) => handleInputChange('state', v)}
            placeholder="e.g., California, Lagos, London"
            placeholderTextColor="#6b7280"
          />

          {/* <Text style={styles.label}>Deposit Address</Text>
          <View style={styles.addressRow}>
            <TextInput
              style={[styles.input, styles.inputReadOnly, styles.addressInput]}
              value={formData.depositAddress}
              editable={false}
              placeholderTextColor="#6b7280"
            />
            <TouchableOpacity style={styles.copyBtn} onPress={handleCopyAddress}>
              {addressCopied ? (
                <Check size={18} color={COLORS.accent} />
              ) : (
                <Copy size={18} color="#636363" />
              )}
            </TouchableOpacity>
          </View> */}

          <Text style={styles.label}>Preferred Currency</Text>
          <TouchableOpacity
            style={styles.select}
            onPress={() => setShowCurrencyPicker((prev: boolean) => !prev)}
          >
            <Text style={styles.selectText}>
              {CURRENCY_OPTIONS.find((o) => o.value === formData.preferredCurrency)?.label ||
                formData.preferredCurrency}
            </Text>
            <ChevronDown
              size={18}
              color="#9ca3af"
              style={{ transform: [{ rotate: showCurrencyPicker ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>
          {showCurrencyPicker && (
            <View style={styles.pickerOptions}>
              {CURRENCY_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  style={styles.pickerOption}
                  onPress={() => {
                    handleInputChange('preferredCurrency', opt.value);
                    setShowCurrencyPicker(false);
                  }}
                >
                  <Text style={styles.pickerOptionText}>{opt.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Linked Account */}
          <TouchableOpacity
            style={styles.linkedAccountHeader}
            onPress={() => setShowLinkedAccount(!showLinkedAccount)}
          >
            <Text style={styles.label}>Linked Account</Text>
            <ChevronDown
              size={18}
              color="#9ca3af"
              style={{ transform: [{ rotate: showLinkedAccount ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>

          {showLinkedAccount && (
            <View style={styles.linkedAccountSection}>
              {banksError ? (
                <Text style={styles.errorText}>{banksError}</Text>
              ) : (
                <>
                  <Text style={styles.inputLabel}>Bank</Text>
                  <TouchableOpacity
                    style={styles.select}
                    onPress={() => setShowBankPicker(true)}
                  >
                    <Text style={[styles.selectText, !bankCode && styles.placeholderText]}>
                      {bankCode
                        ? banks.find((b) => b.code === bankCode)?.name.trim() || 'Select bank'
                        : 'Select bank'}
                    </Text>
                    <ChevronDown size={18} color="#9ca3af" />
                  </TouchableOpacity>

                  {showBankPicker && (
                    <View style={styles.pickerOptions}>
                      <ScrollView style={{ maxHeight: 200 }}>
                        {banks.map((b) => (
                          <TouchableOpacity
                            key={b.code}
                            style={styles.pickerOption}
                            onPress={() => handleBankSelect(b.code)}
                          >
                            <Text style={styles.pickerOptionText}>{b.name.trim()}</Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}

                  <Text style={styles.inputLabel}>Account Number</Text>
                  <View style={styles.accountNumberRow}>
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      value={formData.bankAccountNumber}
                      onChangeText={handleAccountNumberChange}
                      placeholder="Account number"
                      placeholderTextColor="#6b7280"
                      keyboardType="number-pad"
                      maxLength={10}
                    />
                    {isLookingUpAccount && (
                      <ActivityIndicator
                        size="small"
                        color={COLORS.accent}
                        style={styles.lookupSpinner}
                      />
                    )}
                  </View>
                  {accountLookupError ? (
                    <Text style={styles.errorText}>{accountLookupError}</Text>
                  ) : null}
                </>
              )}
            </View>
          )}

          {!formData.is_totp_enabled && (
            <Text style={styles.totpLink}>
              2 factor authentication is not setup. Setup 2FA from your account settings to make
              your account more secure.
            </Text>
          )}

          {isBiometricAvailable && (
            <View style={styles.biometricSection}>
              <View style={styles.biometricInfo}>
                <Text style={styles.biometricLabel}>
                  {Platform.OS === 'ios' ? 'Face ID' : 'Fingerprint'} Login
                </Text>
                <Text style={styles.biometricDescription}>
                  Use {Platform.OS === 'ios' ? 'Face ID' : 'fingerprint'} to sign in without entering your password
                </Text>
              </View>
              <Switch
                value={isBiometricEnabled}
                onValueChange={async (value) => {
                  if (value) {
                    if (state.user?.email && state.session?.refresh_token) {
                      await enableBiometric(state.user.email, state.session.refresh_token);
                    }
                  } else {
                    await disableBiometric();
                  }
                }}
                trackColor={{ false: '#3a3a3a', true: COLORS.accent }}
                thumbColor="#ffffff"
              />
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={handleSaveChanges}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Text style={styles.saveBtnText}>Save Changes</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <ArrowRight size={16} color="#ef4444" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <SuccessDrawer
        isOpen={showSuccessDrawer}
        onClose={() => setShowSuccessDrawer(false)}
        title="Profile Updated!"
        message="Your profile has been successfully updated."
      />

      <ErrorDrawer
        isOpen={showErrorDrawer}
        onClose={() => setShowErrorDrawer(false)}
        title="Something went wrong"
        message={errorMessage}
        details="Please check your connection and try again. If the problem persists, contact support."
      />

      <ExportWalletDrawer
        isOpen={showExportDrawer}
        onClose={() => setShowExportDrawer(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.textMuted,
    marginTop: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  exportBtn: {
    width: 34,
    height: 34,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#2a2a2a',
    overflow: 'hidden',
    marginBottom: 16,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 48,
  },
  avatarPlaceholder: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholderHidden: { opacity: 0 },
  avatarInitial: {
    color: '#000',
    fontSize: 36,
    fontWeight: '700',
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#000', fontSize: 14, fontWeight: '600' },
  form: { marginBottom: 24 },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#121212',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.text,
  },
  inputReadOnly: {
    backgroundColor: '#0a0a0a',
    borderColor: '#2a2a2a',
    color: '#9ca3af',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addressInput: { flex: 1 },
  copyBtn: {
    padding: 12,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
  },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#121212',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  selectText: { color: COLORS.text, fontSize: 16 },
  pickerOptions: { marginTop: 4, backgroundColor: '#1a1a1a', borderRadius: 12, overflow: 'hidden' },
  pickerOption: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#2a2a2a' },
  pickerOptionText: { color: COLORS.text, fontSize: 16 },
  totpLink: {
    color: COLORS.accent,
    fontSize: 13,
    marginTop: 12,
    marginBottom: 8,
  },
  saveBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 24,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  signOutText: { color: '#ef4444', fontSize: 16, fontWeight: '500' },
  biometricSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  biometricInfo: {
    flex: 1,
    marginRight: 16,
  },
  biometricLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 4,
  },
  biometricDescription: {
    fontSize: 12,
    color: '#9ca3af',
  },
  linkedAccountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  linkedAccountSection: {
    marginTop: 12,
  },
  inputLabel: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 6,
    marginTop: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#f87171',
    marginTop: 4,
  },
  placeholderText: {
    color: '#6b7280',
  },
  accountNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lookupSpinner: {
    marginLeft: 8,
  },
});
