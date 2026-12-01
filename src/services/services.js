import {
  api,
  setStoredToken,
  setStoredUser,
  getStoredToken,
  getStoredUser,
  CURRENT_BASE_URL,
  testApiConnection,
} from './api';

export {
  CURRENT_BASE_URL,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
  testApiConnection,
};

// 1. Register User ke pangkalan data Laravel (MySQL) tanpa auto-login
export async function register(name, email, password, autoLogin = false) {
  try {
    const res = await api.post('/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    if (autoLogin) {
      if (res.data?.token) {
        await setStoredToken(res.data.token);
      }
      if (res.data?.user) {
        await setStoredUser(res.data.user);
      }
    }

    return {
      success: true,
      user: res.data.user,
      token: res.data.token,
    };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.errors?.email?.[0] ||
      error.message ||
      'Registration failed';
    throw new Error(message);
  }
}

// 2. Login User ke pangkalan data Laravel (MySQL)
export async function login(email, password) {
  try {
    const res = await api.post('/login', {
      email: email.trim().toLowerCase(),
      password,
    });

    if (res.data?.token) {
      await setStoredToken(res.data.token);
    }
    if (res.data?.user) {
      await setStoredUser(res.data.user);
    }

    return {
      success: true,
      user: res.data.user,
      token: res.data.token,
    };
  } catch (error) {
    const message =
      error.response?.data?.message ||
      error.response?.data?.errors?.email?.[0] ||
      error.message ||
      'Login failed. Email atau password salah.';
    throw new Error(message);
  }
}

// 3. Logout dan padam token di backend & storan tempatan
export async function logout() {
  try {
    const token = await getStoredToken();
    if (token) {
      await api.post('/logout').catch(() => {});
    }
  } finally {
    await setStoredToken(null);
    await setStoredUser(null);
  }
}

// 4. Ambil maklumat user aktif
export async function getCurrentUser() {
  try {
    const res = await api.get('/user');
    if (res.data) {
      await setStoredUser(res.data);
      return res.data;
    }
  } catch {
    // Fallback ke storan tempatan jika offline
  }
  return await getStoredUser();
}

// 5. Ambil senarai subscriptions dari database MySQL
export async function getSubscriptions(params = {}) {
  try {
    const res = await api.get('/subscriptions', { params });
    return Array.isArray(res.data) ? res.data : [];
  } catch (error) {
    console.warn('API getSubscriptions error:', error.message);
    throw error;
  }
}

// 6. Tambah subscription baru ke database MySQL
export async function addSubscription(data) {
  try {
    const res = await api.post('/subscriptions', data);
    return res.data;
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || 'Gagal menambah langganan';
    throw new Error(message);
  }
}

// 7. Kemaskini subscription dalam database MySQL
export async function updateSubscription(id, data) {
  try {
    const res = await api.patch(`/subscriptions/${id}`, data);
    return res.data;
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || 'Gagal mengemaskini langganan';
    throw new Error(message);
  }
}

// 8. Tukar status aktif / tidak aktif (Toggle)
export async function toggleSubscription(id) {
  try {
    const res = await api.post(`/subscriptions/${id}/toggle`);
    return res.data?.subscription || res.data;
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || 'Gagal menukar status';
    throw new Error(message);
  }
}

// 9. Padam subscription dari database MySQL
export async function deleteSubscription(id) {
  try {
    await api.delete(`/subscriptions/${id}`);
    return true;
  } catch (error) {
    const message =
      error.response?.data?.message || error.message || 'Gagal memadam langganan';
    throw new Error(message);
  }
}

// 10. Ambil statistik bulanan & tahunan dari API
export async function getSubscriptionStats() {
  try {
    const res = await api.get('/subscriptions-stats');
    return res.data;
  } catch {
    return null;
  }
}
