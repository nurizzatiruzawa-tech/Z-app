import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Eye,
  EyeOff,
  AlertCircle,
  ArrowLeft,
  KeyRound,
} from 'lucide-react-native';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState<1 | 2>(1); // 1 = enter email, 2 = enter code & new password
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Step 1: Send reset code to email
  const handleRequestCode = async () => {
    if (!email.trim()) {
      setErrorMessage('Sila masukkan alamat email anda.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      setStep(2);
      const title = 'Kod Reset Dihantar';
      const msg = `Kod pengesahan 6-digit demo telah dihantar ke ${email.trim()}.`;
      if (Platform.OS === 'web') {
        window.alert(`${title}: ${msg}`);
      } else {
        Alert.alert(title, msg);
      }
    }, 600);
  };

  // Step 2: Verify code & reset password
  const handleResetPassword = async () => {
    if (!code.trim() || !newPassword || !confirmPassword) {
      setErrorMessage('Sila lengkapkan semua ruangan.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('Password sekurang-kurangnya 6 aksara.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      const title = 'Kata Laluan Berjaya Dikemaskini';
      const msg = 'Kata laluan anda telah berjaya ditetapkan semula. Sila log masuk.';
      if (Platform.OS === 'web') {
        window.alert(`${title}: ${msg}`);
        router.replace({
          pathname: '/(auth)/sign-in',
          params: { email: email.trim() },
        });
      } else {
        Alert.alert(title, msg, [
          {
            text: 'Log Masuk Sekarang',
            onPress: () => {
              router.replace({
                pathname: '/(auth)/sign-in',
                params: { email: email.trim() },
              });
            },
          },
        ]);
      }
    }, 600);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FEFBF6' }} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 20 }}>
          {/* Back button */}
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 items-center justify-center mb-6 shadow-xs">
            <ArrowLeft size={20} color="#0f172a" />
          </TouchableOpacity>

          {/* Logo Header */}
          <View className="flex-row items-center justify-center gap-3 mb-8">
            <View
              style={{ backgroundColor: '#F1654C' }}
              className="w-12 h-12 rounded-2xl items-center justify-center shadow-md shadow-orange-500/20">
              <KeyRound size={22} color="white" />
            </View>
            <View>
              <Text className="text-2xl font-black text-slate-900 tracking-tight">Recurly</Text>
              <Text className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                SMART BILLING
              </Text>
            </View>
          </View>

          {/* Title & Description */}
          <View className="mb-6">
            <Text className="text-3xl font-black text-slate-900 tracking-tight">
              {step === 1 ? 'Reset Password' : 'Set New Password'}
            </Text>
            <Text className="text-sm text-slate-500 mt-1">
              {step === 1
                ? 'Enter your registered email and we will send you a reset code.'
                : `Enter the 6-digit code sent to ${email} and choose a new password.`}
            </Text>
          </View>

          {/* Error Banner */}
          {errorMessage && (
            <View className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex-row items-center gap-2.5 mb-5">
              <AlertCircle size={18} color="#f43f5e" />
              <Text className="text-xs text-rose-700 flex-1 font-medium">{errorMessage}</Text>
            </View>
          )}

          {step === 1 ? (
            /* STEP 1: Enter Email */
            <View className="gap-4">
              <View>
                <Text className="text-xs font-bold text-slate-700 mb-2">Email Address</Text>
                <TextInput
                  className="bg-white border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 shadow-xs"
                  placeholder="name@example.com"
                  placeholderTextColor="#94a3b8"
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <TouchableOpacity
                onPress={handleRequestCode}
                disabled={loading}
                style={{ backgroundColor: '#F1654C' }}
                activeOpacity={0.85}
                className="w-full py-4 rounded-full items-center justify-center shadow-lg shadow-orange-500/30 mt-2 mb-4">
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-base">Send Reset Code</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            /* STEP 2: Enter Code and New Password */
            <View className="gap-4">
              <View>
                <Text className="text-xs font-bold text-slate-700 mb-2">6-Digit Reset Code</Text>
                <TextInput
                  className="bg-white border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 font-bold tracking-widest text-center shadow-xs"
                  placeholder="123456"
                  placeholderTextColor="#94a3b8"
                  value={code}
                  onChangeText={(val) => {
                    setCode(val);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                />
              </View>

              <View>
                <Text className="text-xs font-bold text-slate-700 mb-2">
                  New Password (min. 6 characters)
                </Text>
                <View className="flex-row items-center bg-white border border-slate-300 rounded-2xl px-4 shadow-xs">
                  <TextInput
                    className="flex-1 py-3.5 text-sm text-slate-900"
                    placeholder="Enter new password"
                    placeholderTextColor="#94a3b8"
                    value={newPassword}
                    onChangeText={(val) => {
                      setNewPassword(val);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} className="p-1">
                    {showPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <Text className="text-xs font-bold text-slate-700 mb-2">Confirm New Password</Text>
                <View className="flex-row items-center bg-white border border-slate-300 rounded-2xl px-4 shadow-xs">
                  <TextInput
                    className="flex-1 py-3.5 text-sm text-slate-900"
                    placeholder="Confirm new password"
                    placeholderTextColor="#94a3b8"
                    value={confirmPassword}
                    onChangeText={(val) => {
                      setConfirmPassword(val);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} className="p-1">
                    {showConfirmPassword ? <EyeOff size={18} color="#94a3b8" /> : <Eye size={18} color="#94a3b8" />}
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleResetPassword}
                disabled={loading}
                style={{ backgroundColor: '#F1654C' }}
                activeOpacity={0.85}
                className="w-full py-4 rounded-full items-center justify-center shadow-lg shadow-orange-500/30 mt-2 mb-3">
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-base">Reset Password</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setStep(1)}
                className="items-center py-2 mb-2">
                <Text className="text-xs font-bold text-slate-500">Change email or resend code</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Footer */}
          <View className="flex-row items-center justify-center mt-4">
            <Text className="text-xs text-slate-500">Remember your password? </Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/sign-in')}>
              <Text style={{ color: '#F1654C' }} className="text-xs font-bold">
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
