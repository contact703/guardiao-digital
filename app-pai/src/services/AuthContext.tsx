import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from './api';

interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  plan: string;
}

interface Family {
  id: string;
  name: string;
  inviteCode: string;
}

interface Child {
  id: string;
  name: string;
  birthDate?: string;
  deviceId?: string;
  deviceName?: string;
  lastSeenAt?: string;
  unreadAlerts?: number;
}

interface AuthContextData {
  user: User | null;
  family: Family | null;
  children: Child[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredData();
  }, []);

  const loadStoredData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (token && storedUser) {
        setUser(JSON.parse(storedUser));
        // Buscar dados atualizados
        await refreshData();
      }
    } catch (error) {
      console.error('Error loading stored data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      const response = await authApi.getMe();
      if (response.success) {
        setUser(response.data.user);
        setFamily(response.data.family);
        setChildrenList(response.data.children || []);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await authApi.login(email, password);
    
    if (response.success) {
      await AsyncStorage.setItem('token', response.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
      
      setUser(response.data.user);
      setFamily(response.data.family);
      setChildrenList(response.data.children || []);
    } else {
      throw new Error(response.message || 'Erro ao fazer login');
    }
  };

  const register = async (name: string, email: string, password: string, phone?: string) => {
    const response = await authApi.register(name, email, password, phone);
    
    if (response.success) {
      await AsyncStorage.setItem('token', response.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
      
      setUser(response.data.user);
      setFamily(response.data.family);
      setChildrenList([]);
    } else {
      throw new Error(response.message || 'Erro ao criar conta');
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    setUser(null);
    setFamily(null);
    setChildrenList([]);
  };

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        family, 
        children: childrenList, 
        loading, 
        login, 
        register, 
        logout,
        refreshData 
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
