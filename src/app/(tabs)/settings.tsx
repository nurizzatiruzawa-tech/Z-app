import { ConfirmSignOutModal } from '@/components/confirm-sign-out-modal';
import { useAppAuth } from '@/context/auth-context';
import {
  CURRENT_BASE_URL,
  setApiBaseUrl,
  testApiConnection,
} from '@/services/api';
import { useSubscriptionStore } from '@/store/useSubscriptionStore';
import { useRouter } from 'expo-router';
import {
  Bell,
  Info,
  LogIn,
  LogOut
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, isSignedIn, signOut } = useAppAuth();
  const { currency, setCurrency, initCurrency, fetchSubscriptions } = useSubscriptionStore();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(true);
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);

  // API Connection State
  const [apiUrl, setApiUrl] = useState(CURRENT_BASE_URL);
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState<string | null>(null);
  const [isApiSuccess, setIsApiSuccess] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);

  React.useEffect(() => {
    initCurrency();
  }, [initCurrency]);

  const displayName =
    user?.fullName ||
    (user?.primaryEmailAddress?.emailAddress
      ? user.primaryEmailAddress.emailAddress.split('@')[0]
      : 'Guest User');
  const email = user?.primaryEmailAddress?.emailAddress || 'guest@recurly.app';

  const handleConfirmSignOut = async () => {
    setSignOutModalVisible(false);
    await signOut();
    router.replace('/(auth)/sign-in');
  };

  const handleTestConnection = async () => {
    setTestingApi(true);
    setApiStatus('Menyambung ke server...');
    setIsApiSuccess(null);

    const result = await testApiConnection(apiUrl);
    setTestingApi(false);

    if (result.success) {
      setIsApiSuccess(true);
      if (isSignedIn && user?.id && user.id !== 'demo_user') {
        await fetchSubscriptions(user.id);
        const state = useSubscriptionStore.getState();
        if (state.error) {
          setApiStatus(`Server dihubungi, tetapi sync gagal: ${state.error}`);
        } else {
          setApiStatus(`Berjaya! ${state.subscriptions.length} langganan diselaraskan daripada database.`);
        }
      } else {
        setApiStatus('Berjaya disambungkan ke server! Sila log masuk akaun untuk selaras data.');
      }
    } else {
      setIsApiSuccess(false);
      setApiStatus(`Gagal menyambung: ${result.error}`);
    }
  };

  const handleSyncPress = async () => {
    if (!isSignedIn || !user?.id || user.id === 'demo_user') {
      const msg = 'Anda sedang dalam mod Guest. Sila Sign In menggunakan akaun yang sama seperti web untuk sync data.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Perlu Log Masuk', msg);
      return;
    }
    setSyncing(true);
    await fetchSubscriptions(user.id);
    setSyncing(false);

    const state = useSubscriptionStore.getState();
    if (state.error) {
      setIsApiSuccess(false);
      setApiStatus(`Gagal sync: ${state.error}`);
      if (Platform.OS === 'web') window.alert(`Gagal sync: ${state.error}`);
      else Alert.alert('Gagal Sync', state.error);
    } else {
      setIsApiSuccess(true);
      const okMsg = `Berjaya! ${state.subscriptions.length} langganan diselaraskan dari database.`;
      setApiStatus(okMsg);
      if (Platform.OS === 'web') window.alert(okMsg);
      else Alert.alert('Diselaraskan', okMsg);
    }
  };

  const handleSaveApiUrl = () => {
    setApiBaseUrl(apiUrl);
    setIsEditingUrl(false);
    const msg = `URL API telah ditukar kepada: ${apiUrl}`;
    if (Platform.OS === 'web') {
      window.alert(msg);
    } else {
      Alert.alert('URL Disimpan', msg);
    }
    handleTestConnection();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FEFBF6' }} edges={['top', 'left', 'right']}>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: Platform.OS === 'android' ? 24 : 12,
          paddingBottom: 130, // extra breathing room for floating tab bar
        }}>
        {/* Header */}
        <View className="pb-4">
          <Text className="text-2xl font-black text-slate-900 tracking-tight">Settings</Text>
          <Text className="text-xs text-slate-500 font-medium">Account, preferences, and notifications</Text>
        </View>

        {/* User Card */}
        <View className="p-5 rounded-3xl bg-white border border-slate-200/90 mb-5 shadow-xs">
          <View className="flex-row items-center gap-3.5 mb-4">
            <View
              style={{ backgroundColor: '#F1654C' }}
              className="w-14 h-14 rounded-2xl items-center justify-center shadow-md shadow-orange-500/20">
              <Text className="text-white text-xl font-black">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View className="flex-1">
              <Text className="text-base font-black text-slate-900">{displayName}</Text>
              <Text className="text-xs text-slate-500 font-medium">{email}</Text>
              <View className="flex-row items-center gap-1.5 mt-1.5">
                <View className="bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                  <Text style={{ color: '#F1654C' }} className="text-[10px] font-bold">
                    {isSignedIn ? 'Active Database Account' : 'Guest Account'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Sign Out / Sign In Actions */}
          {isSignedIn ? (
            <TouchableOpacity
              onPress={() => setSignOutModalVisible(true)}
              activeOpacity={0.8}
              className="py-3 rounded-full bg-rose-50 border border-rose-200 flex-row items-center justify-center gap-2 shadow-xs">
              <LogOut size={16} color="#ef4444" />
              <Text className="text-xs font-bold text-rose-600">Sign Out</Text>
            </TouchableOpacity>
          ) : (
            <View className="gap-2">
              <TouchableOpacity
                onPress={() => router.push('/(auth)/sign-in')}
                activeOpacity={0.85}
                style={{ backgroundColor: '#F1654C' }}
                className="py-3 rounded-full flex-row items-center justify-center gap-2 shadow-sm shadow-orange-500/20">
                <LogIn size={16} color="white" />
                <Text className="text-xs font-bold text-white">Sign In to Recurly</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSignOutModalVisible(true)}
                activeOpacity={0.8}
                className="py-2.5 rounded-full bg-slate-100 border border-slate-200 flex-row items-center justify-center gap-2">
                <LogOut size={14} color="#64748b" />
                <Text className="text-xs font-semibold text-slate-600">Reset Session</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Notifications & Reminders */}
        <View className="p-5 rounded-3xl bg-white border border-slate-200/90 mb-5 shadow-xs">
          <View className="flex-row items-center gap-2 mb-3.5">
            <Bell size={18} color="#F1654C" />
            <Text className="text-sm font-black text-slate-900">Renewal Alerts</Text>
          </View>

          <View className="flex-row items-center justify-between py-2 border-b border-slate-100">
            <View>
              <Text className="text-xs font-bold text-slate-900">Push Notifications</Text>
              <Text className="text-[10px] text-slate-500">Alerts before renewal dates</Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: '#e2e8f0', true: '#F1654C' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View className="flex-row items-center justify-between py-2 mt-2">
            <View>
              <Text className="text-xs font-bold text-slate-900">Email Digest</Text>
              <Text className="text-[10px] text-slate-500">Monthly expense breakdown summary</Text>
            </View>
            <Switch
              value={emailAlertsEnabled}
              onValueChange={setEmailAlertsEnabled}
              trackColor={{ false: '#e2e8f0', true: '#F1654C' }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* About App */}
        <View className="p-5 rounded-3xl bg-white border border-slate-200/90 mb-6 shadow-xs">
          <View className="flex-row items-center gap-2 mb-2">
            <Info size={18} color="#F1654C" />
            <Text className="text-sm font-black text-slate-900">About Recurly</Text>
          </View>
          <Text className="text-xs text-slate-500 leading-5">
            A recurring payment and subscription tracker app. Integrated with Recurlly Web backend via Axios REST API.
          </Text>
          <View className="flex-row items-center justify-between pt-3 mt-3 border-t border-slate-100 text-xs">
            <Text className="text-xs text-slate-400">Database Engine</Text>
            <Text className="text-xs text-slate-700 font-bold">MySQL (Shared with Web)</Text>
          </View>
          <View className="flex-row items-center justify-between pt-2 mt-2 border-t border-slate-100 text-xs">
            <Text className="text-xs text-slate-400">Version</Text>
            <Text className="text-xs text-slate-700 font-bold">1.0.0 (JS Mastery 2026)</Text>
          </View>
        </View>
      </ScrollView>

      {/* Confirmation Sign Out Modal */}
      <ConfirmSignOutModal
        visible={signOutModalVisible}
        userName={displayName}
        userEmail={email}
        onCancel={() => setSignOutModalVisible(false)}
        onConfirm={handleConfirmSignOut}
      />
    </SafeAreaView>
  );
}
