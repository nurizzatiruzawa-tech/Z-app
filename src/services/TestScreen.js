import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Button,
  FlatList,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { BASE_URL } from "./api";
import { addSubscription, getSubscriptions, login, register } from "./services";

export default function TestScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("test@mail.com");
  const [password, setPassword] = useState("123456");
  const [subs, setSubs] = useState([]);

  const showAlert = (title, message) => {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const showError = (e) => {
    const errorMsg =
      e.response?.data?.message ||
      e.message ||
      "Gagal menyambung ke server. Pastikan server web Recurlly sedang aktif.";
    showAlert("Error", errorMsg);
  };

  const loadSubs = async () => {
    try {
      const data = await getSubscriptions();
      setSubs(Array.isArray(data) ? data : data?.data || []);
    } catch (e) {
      showError(e);
    }
  };

  const handleRegister = async () => {
    try {
      await register("Test", email, password);
      showAlert("Berjaya", "Register OK");
      loadSubs();
    } catch (e) {
      showError(e);
    }
  };

  const handleLogin = async () => {
    try {
      await login(email, password);
      showAlert("Berjaya", "Login OK");
      loadSubs();
    } catch (e) {
      showError(e);
    }
  };

  const handleAdd = async () => {
    try {
      await addSubscription({
        name: "Netflix",
        price: 45.9,
        billing_cycle: "monthly",
        next_billing_date: "2026-12-01",
      });
      loadSubs();
    } catch (e) {
      showError(e);
    }
  };

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 60, backgroundColor: "#fff" }}>
      {/* Back button */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          marginBottom: 16,
          paddingVertical: 8,
          paddingHorizontal: 12,
          backgroundColor: "#F1F5F9",
          borderRadius: 8,
          alignSelf: "flex-start",
        }}>
        <Text style={{ fontWeight: "bold", color: "#334155" }}>← Kembali</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 4 }}> Test API </Text>
      <Text style={{ fontSize: 12, color: "#64748B", marginBottom: 16 }}>
        Target URL: {BASE_URL}
      </Text>

      <Text style={{ fontSize: 12, fontWeight: "600", marginBottom: 4 }}>Email:</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        style={{ borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 8, padding: 10, marginBottom: 8 }}
      />

      <Text style={{ fontSize: 12, fontWeight: "600", marginBottom: 4 }}>Password:</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={{ borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 8, padding: 10, marginBottom: 16 }}
      />

      <Button title="Register" onPress={handleRegister} color="#10B981" />
      <View style={{ height: 8 }} />
      <Button title="Login" onPress={handleLogin} color="#3B82F6" />
      <View style={{ height: 8 }} />
      <Button title="Tambah Netflix" onPress={handleAdd} color="#F59E0B" />
      <View style={{ height: 8 }} />
      <Button title="Muat Semula Subscriptions" onPress={loadSubs} color="#6366F1" />

      <Text style={{ marginTop: 20, fontWeight: "bold", fontSize: 16 }}>Senarai Subscriptions:</Text>
      <FlatList
        data={subs}
        keyExtractor={(item, index) => String(item.id || index)}
        renderItem={({ item }) => (
          <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#E2E8F0" }}>
            <Text style={{ fontWeight: "600" }}>{item.name} - RM {item.price}</Text>
            <Text style={{ fontSize: 12, color: "#64748B" }}>Kitaran: {item.billing_cycle}</Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={{ color: "#94A3B8", marginTop: 12, fontStyle: "italic" }}>
            Tiada data langganan lagi. Tekan Login/Register atau Tambah Netflix.
          </Text>
        }
      />
    </View>
  );
}
