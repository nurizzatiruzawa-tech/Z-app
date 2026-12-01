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
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
} from 'lucide-react-native';
import { useAppAuth } from '@/context/auth-context';

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  WebBrowser.maybeCompleteAuthSession();
}

export default function SignUpScreen() {
  const router = useRouter();
  const { register, signInAsGuest } = useAppAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage('Sila lengkapkan semua ruangan.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password sekurang-kurangnya 6 aksara.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    try {
      // Daftar pengguna baru terus ke pangkalan data Laravel (MySQL) via Axios
      await register(name.trim(), email.trim(), password);

      setLoading(false);

      const alertTitle = 'Akaun Berjaya Dicipta';
      const alertMsg = 'Akaun anda telah berjaya disimpan. Sila log masuk untuk meneruskan.';

      if (Platform.OS === 'web') {
        window.alert(`${alertTitle}: ${alertMsg}`);
        router.replace({
          pathname: '/(auth)/sign-in',
          params: { email: email.trim(), registered: 'true' },
        });
      } else {
        Alert.alert(
          alertTitle,
          alertMsg,
          [
            {
              text: 'Log Masuk Sekarang',
              onPress: () => {
                router.replace({
                  pathname: '/(auth)/sign-in',
                  params: { email: email.trim(), registered: 'true' },
                });
              },
            },
          ]
        );
      }
    } catch (err: any) {
      setLoading(false);
      const msg = err.message || 'Pendaftaran gagal.';

      if (msg.toLowerCase().includes('already') || msg.toLowerCase().includes('taken') || msg.toLowerCase().includes('wujud')) {
        const title = 'Akaun Telah Wujud';
        const body = 'Akaun dengan email ini telah berdaftar. Sila log masuk.';
        if (Platform.OS === 'web') {
          window.alert(`${title}: ${body}`);
          router.replace({
            pathname: '/(auth)/sign-in',
            params: { email: email.trim() },
          });
        } else {
          Alert.alert(title, body, [
            {
              text: 'Pergi ke Sign In',
              onPress: () => {
                router.replace({
                  pathname: '/(auth)/sign-in',
                  params: { email: email.trim() },
                });
              },
            },
            { text: 'Batal', style: 'cancel' },
          ]);
        }
      } else {
        setErrorMessage(msg);
      }
    }
  };

  const handleGuestContinue = () => {
    signInAsGuest();
    router.replace('/(tabs)');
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
          {/* Logo Header */}
          <View className="flex-row items-center justify-center gap-3 mb-8">
            <View
              style={{ backgroundColor: '#F1654C' }}
              className="w-12 h-12 rounded-2xl items-center justify-center shadow-md shadow-orange-500/20">
              <Text className="text-white font-black text-2xl">R</Text>
            </View>
            <View>
              <Text className="text-2xl font-black text-slate-900 tracking-tight">Recurly</Text>
              <Text className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">
                SMART BILLING
              </Text>
            </View>
          </View>

          {/* Heading */}
          <View className="mb-6">
            <Text className="text-3xl font-black text-slate-900 tracking-tight">Create an account</Text>
            <Text className="text-sm text-slate-500 mt-1">
              Join Recurly to monitor and manage all your recurring subscriptions
            </Text>
          </View>

          {/* Error Banner */}
          {errorMessage && (
            <View className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex-row items-center gap-2.5 mb-5">
              <AlertCircle size={18} color="#f43f5e" />
              <Text className="text-xs text-rose-700 flex-1 font-medium">{errorMessage}</Text>
            </View>
          )}

          {/* Form */}
          <View className="gap-3.5 mb-6">
            <View>
              <Text className="text-xs font-bold text-slate-700 mb-1.5">Full Name</Text>
              <TextInput
                className="bg-white border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 shadow-xs"
                placeholder="test"
                placeholderTextColor="#94a3b8"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>

            <View>
              <Text className="text-xs font-bold text-slate-700 mb-1.5">Email</Text>
              <TextInput
                className="bg-white border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 shadow-xs"
                placeholder="test@mail.com"
                placeholderTextColor="#94a3b8"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View>
              <Text className="text-xs font-bold text-slate-700 mb-1.5">
                Password (min. 6 characters)
              </Text>
              <View className="flex-row items-center bg-white border border-slate-300 rounded-2xl px-4 shadow-xs">
                <TextInput
                  className="flex-1 py-3.5 text-sm text-slate-900"
                  placeholder="password123"
                  placeholderTextColor="#94a3b8"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val);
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
              <Text className="text-xs font-bold text-slate-700 mb-1.5">Confirm Password</Text>
              <View className="flex-row items-center bg-white border border-slate-300 rounded-2xl px-4 shadow-xs">
                <TextInput
                  className="flex-1 py-3.5 text-sm text-slate-900"
                  placeholder="Confirm your password"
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
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            onPress={handleSignUp}
            disabled={loading}
            style={{ backgroundColor: '#F1654C' }}
            activeOpacity={0.85}
            className="w-full py-4 rounded-full items-center justify-center shadow-lg shadow-orange-500/30 mb-4">
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-base">Create Account</Text>
            )}
          </TouchableOpacity>

          {/* Guest / Demo Option */}
          <TouchableOpacity
            onPress={handleGuestContinue}
            activeOpacity={0.8}
            className="flex-row items-center justify-center gap-2 py-3 rounded-full border border-slate-300 bg-white shadow-xs mb-6">
            <Sparkles size={16} color="#F1654C" />
            <Text className="text-xs font-bold text-slate-700">Continue as Demo Guest</Text>
          </TouchableOpacity>

          {/* Footer Navigation */}
          <View className="flex-row items-center justify-center">
            <Text className="text-xs text-slate-500">Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')}>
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
