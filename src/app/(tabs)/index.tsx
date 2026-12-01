import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Platform,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, CreditCard, Compass, ArrowRight, Sparkles } from 'lucide-react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  useSubscriptionStore,
  SubscriptionItem,
  formatCurrency,
} from '@/store/useSubscriptionStore';
import { useAppAuth } from '@/context/auth-context';
import { SubscriptionModal } from '@/components/subscription-modal';
import { BrandIcon } from '@/components/brand-icon';

export default function HomeScreen() {
  const router = useRouter();
  const { user, isSignedIn } = useAppAuth();
  const {
    subscriptions,
    currency,
    initCurrency,
    fetchSubscriptions,
    getTotalMonthlySpend,
    getTotalYearlySpend,
    getActiveCount,
  } = useSubscriptionStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSubForEdit, setSelectedSubForEdit] = useState<SubscriptionItem | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const userId = user?.id;

  useEffect(() => {
    initCurrency();
    if (isSignedIn && userId) {
      fetchSubscriptions(userId);
    }
  }, [isSignedIn, userId, fetchSubscriptions, initCurrency]);

  // Auto-sync whenever user returns to Home tab or brings app to foreground
  useFocusEffect(
    useCallback(() => {
      if (isSignedIn && userId) {
        fetchSubscriptions(userId);
      }
    }, [isSignedIn, userId, fetchSubscriptions])
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && isSignedIn && userId) {
        fetchSubscriptions(userId);
      }
    });
    return () => sub.remove();
  }, [isSignedIn, userId, fetchSubscriptions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSubscriptions(user?.id);
    setRefreshing(false);
  };

  const handleOpenAdd = () => {
    setSelectedSubForEdit(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (sub: SubscriptionItem) => {
    setSelectedSubForEdit(sub);
    setModalVisible(true);
  };

  const displayName =
    user?.fullName ||
    (user?.primaryEmailAddress?.emailAddress
      ? user.primaryEmailAddress.emailAddress.split('@')[0]
      : 'Guest');

  const monthlySpend = getTotalMonthlySpend();
  const yearlyEstimate = getTotalYearlySpend();
  const activeCount = getActiveCount();

  // Compute upcoming renewals strictly from user's real subscriptions
  const upcomingSubs = useMemo(() => {
    return subscriptions
      .filter((s) => s.isActive)
      .slice()
      .sort((a, b) => (a.daysLeft ?? 30) - (b.daysLeft ?? 30))
      .slice(0, 5);
  }, [subscriptions]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#FEFBF6' }} edges={['top', 'left', 'right']}>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#F1654C" />
        }
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: Platform.OS === 'android' ? 24 : 10,
          paddingBottom: 130, // room for floating tab bar
        }}>
        {/* Top Header */}
        <View className="flex-row items-center justify-between py-3 mb-2">
          {/* User profile avatar & name */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/settings')}
            className="flex-row items-center gap-3">
            <View className="w-11 h-11 rounded-full bg-[#121722] items-center justify-center border-2 border-white shadow-sm overflow-hidden">
              <Text className="text-white font-black text-base">
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View>
              <Text className="text-[11px] font-semibold text-slate-400">Welcome back,</Text>
              <Text className="text-lg font-black text-slate-900 tracking-tight">
                {displayName}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Plus Add Button */}
          <TouchableOpacity
            onPress={handleOpenAdd}
            activeOpacity={0.8}
            className="w-11 h-11 rounded-full bg-white border border-slate-300 items-center justify-center shadow-xs">
            <Plus size={22} color="#0f172a" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* Hero Card: Monthly Spend (Synced with Web Dashboard) */}
        <View
          style={{ backgroundColor: '#F1654C' }}
          className="rounded-[28px] p-6 mb-7 shadow-lg shadow-orange-500/20">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-sm font-semibold text-white/90">Monthly Spend</Text>
            <View className="px-3 py-1 rounded-full bg-white/20">
              <Text className="text-xs font-extrabold text-white">
                {activeCount} {activeCount === 1 ? 'Active Plan' : 'Active Plans'}
              </Text>
            </View>
          </View>

          <Text className="text-4xl font-black text-white tracking-tight">
            {formatCurrency(monthlySpend, currency)}
          </Text>

          <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-white/20">
            <Text className="text-xs font-semibold text-white/90">
              Annual Est: {formatCurrency(yearlyEstimate, currency)}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/insights')}>
              <Text className="text-xs font-extrabold text-white underline">
                Insights →
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Explore Apps Quick Discovery Card */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/(tabs)/explore')}
          className="bg-white rounded-2xl p-3.5 mb-6 border border-slate-200/90 shadow-xs flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 items-center justify-center mr-3">
              <Compass size={20} color="#F1654C" />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-black text-slate-900">
                Explore Popular Apps
              </Text>
              <Text className="text-[10px] text-slate-500 font-medium">
                Discover 18+ streaming, AI & productivity plans
              </Text>
            </View>
          </View>
          <View className="flex-row items-center px-3 py-1.5 rounded-full bg-[#121722]">
            <Text className="text-[10px] font-black text-white mr-1">Explore</Text>
            <ArrowRight size={11} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* Upcoming Section */}
        <View className="mb-7">
          <View className="flex-row items-center justify-between mb-3.5">
            <Text className="text-lg font-black text-slate-900">Upcoming</Text>
            {upcomingSubs.length > 0 && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/subscriptions')}
                className="border border-slate-300 rounded-full px-3.5 py-1 bg-white shadow-xs">
                <Text className="text-xs font-semibold text-slate-700">View all</Text>
              </TouchableOpacity>
            )}
          </View>

          {upcomingSubs.length === 0 ? (
            <View className="bg-white rounded-2xl border border-slate-200/90 p-5 items-center justify-center shadow-xs">
              <Text className="text-xs font-bold text-slate-700">No upcoming renewals yet</Text>
              <Text className="text-[11px] text-slate-400 text-center mt-1">
                Your upcoming payment reminders will appear here once you add a plan.
              </Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="py-1">
              {upcomingSubs.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => handleOpenEdit(item)}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 mr-3 w-40 shadow-xs justify-between">
                  <View className="flex-row items-center justify-between mb-3">
                    <BrandIcon name={item.name} logoType={item.logoType as any} size={36} />
                    <View className="items-end">
                      <Text className="text-sm font-bold text-slate-900">
                        {formatCurrency(item.price, currency)}
                      </Text>
                      <Text className="text-[10px] text-slate-400 font-medium">
                        {item.daysLeft === 0
                          ? 'Due today'
                          : item.daysLeft === 1
                          ? '1 day left'
                          : `${item.daysLeft} days left`}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-sm font-bold text-slate-900" numberOfLines={1}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* All Subscriptions Section */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-3.5">
            <Text className="text-lg font-black text-slate-900">All Subscriptions</Text>
            {subscriptions.length > 0 && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/subscriptions')}
                className="border border-slate-300 rounded-full px-3.5 py-1 bg-white shadow-xs">
                <Text className="text-xs font-semibold text-slate-700">View all</Text>
              </TouchableOpacity>
            )}
          </View>

          {subscriptions.length === 0 ? (
            <View className="bg-white rounded-3xl border border-slate-200/90 p-7 items-center justify-center shadow-xs">
              <View className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 items-center justify-center mb-3">
                <Sparkles size={26} color="#F1654C" />
              </View>
              <Text className="text-base font-black text-slate-900">No subscriptions yet</Text>
              <Text className="text-xs text-slate-500 text-center mt-1.5 mb-5 leading-5">
                Start fresh! Add your own recurring plans or browse 18+ apps in Explore.
              </Text>
              <View className="flex-row gap-2.5">
                <TouchableOpacity
                  onPress={handleOpenAdd}
                  style={{ backgroundColor: '#F1654C' }}
                  className="px-4 py-2.5 rounded-full flex-row items-center gap-1.5 shadow-sm">
                  <Plus size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">Add Plan</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/explore')}
                  className="px-4 py-2.5 rounded-full bg-slate-900 flex-row items-center gap-1.5">
                  <Compass size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">Explore Apps</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            subscriptions.map((sub) => (
              <TouchableOpacity
                key={sub.id}
                activeOpacity={0.9}
                onPress={() => handleOpenEdit(sub)}
                style={{ backgroundColor: sub.cardColor || '#F7D267' }}
                className="rounded-2xl p-4 mb-3.5 shadow-xs">
                <View className="flex-row items-center justify-between">
                  {/* Left Logo & Info */}
                  <View className="flex-row items-center gap-3.5 flex-1 mr-3">
                    <BrandIcon name={sub.name} logoType={sub.logoType} size={44} />

                    <View className="flex-1">
                      <Text className="text-base font-black text-slate-900" numberOfLines={1}>
                        {sub.name}
                      </Text>
                      <View className="flex-row items-center gap-2 mt-0.5 flex-wrap">
                        <Text className="text-xs text-slate-700 font-medium">
                          {sub.category}
                        </Text>
                        {sub.paymentMethod && (
                          <>
                            <Text className="text-slate-500">•</Text>
                            <View className="flex-row items-center gap-1 bg-black/5 px-2 py-0.5 rounded-md">
                              <CreditCard size={10} color="#1e293b" />
                              <Text className="text-[10px] text-slate-800 font-bold">
                                {sub.paymentMethod}
                              </Text>
                            </View>
                          </>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Right Price & Cycle */}
                  <View className="items-end">
                    <Text className="text-base font-black text-slate-900">
                      {formatCurrency(sub.price, currency)}
                    </Text>
                    <Text className="text-[11px] text-slate-700 font-medium capitalize mt-0.5">
                      {sub.billingCycle === 'monthly' ? 'Monthly' : sub.billingCycle}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Add / Edit Subscription Modal */}
      <SubscriptionModal
        visible={modalVisible}
        onClose={() => {
          setModalVisible(false);
          setSelectedSubForEdit(null);
        }}
        subscriptionToEdit={selectedSubForEdit}
      />
    </SafeAreaView>
  );
}
