import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = __DEV__ 
  ? 'http://localhost:3000/api' 
  : 'https://guardiao-api.railway.app/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para adicionar token
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para tratar erros
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      // TODO: redirect to login
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  
  register: async (name: string, email: string, password: string, phone?: string) => {
    const response = await api.post('/auth/register', { name, email, password, phone });
    return response.data;
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  updateFcmToken: async (fcmToken: string) => {
    const response = await api.post('/auth/fcm-token', { fcmToken });
    return response.data;
  },
};

// Family
export const familyApi = {
  getChildren: async () => {
    const response = await api.get('/family/children');
    return response.data;
  },
  
  addChild: async (name: string, birthDate?: string) => {
    const response = await api.post('/family/child', { name, birthDate });
    return response.data;
  },
  
  removeChild: async (childId: string) => {
    const response = await api.delete(`/family/child/${childId}`);
    return response.data;
  },
  
  getInviteCode: async () => {
    const response = await api.post('/family/invite');
    return response.data;
  },
};

// Alerts
export const alertsApi = {
  getAlerts: async (params?: { 
    childId?: string; 
    severity?: string; 
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/alerts', { params });
    return response.data;
  },
  
  markAsRead: async (alertId: string) => {
    const response = await api.put(`/alerts/${alertId}/read`);
    return response.data;
  },
  
  markAllAsRead: async (childId?: string) => {
    const response = await api.put('/alerts/read-all', { childId });
    return response.data;
  },
};

// Notifications
export const notificationsApi = {
  getNotifications: async (params: {
    childId: string;
    riskLevel?: string;
    app?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },
  
  getStats: async (childId: string, days?: number) => {
    const response = await api.get('/notifications/stats', { params: { childId, days } });
    return response.data;
  },
};

// Reports
export const reportsApi = {
  getDaily: async (childId: string, date?: string) => {
    const response = await api.get('/reports/daily', { params: { childId, date } });
    return response.data;
  },
  
  getWeekly: async (childId: string) => {
    const response = await api.get('/reports/weekly', { params: { childId } });
    return response.data;
  },
};

// Device
export const deviceApi = {
  getSettings: async (deviceId: string) => {
    const response = await api.get(`/device/${deviceId}/settings`);
    return response.data;
  },
  
  updateSettings: async (deviceId: string, settings: any) => {
    const response = await api.put(`/device/${deviceId}/settings`, settings);
    return response.data;
  },
};

export default api;
