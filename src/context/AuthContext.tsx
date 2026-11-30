// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { apiClient } from '../api/client';

interface AuthContextData {
  token: string | null;
  user: any | null;
  loading: boolean;
  signIn: (email: string, senha: string) => Promise<any>;
  signOut: () => Promise<void>;
  mudarSenhaTemporaria: (novaSenha: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStorageData() {
      const storedToken = await SecureStore.getItemAsync('user_token');
      const storedUser = await SecureStore.getItemAsync('user_data');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
      setLoading(false);
    }
    loadStorageData();
  }, []);

  async function signIn(email: string, senha: string) {
    try {
      const response = await apiClient.post('/api/auth/login', { email, senha });
      const { accessToken, usuario } = response.data;

      await SecureStore.setItemAsync('user_token', accessToken);
      await SecureStore.setItemAsync('user_data', JSON.stringify(usuario));

      setToken(accessToken);
      setUser(usuario);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Erro ao realizar login');
    }
  }

  async function mudarSenhaTemporaria(senhaAtual: string, novaSenha: string) {
    await apiClient.put('/api/usuarios/senha', { senhaAtual, novaSenha });
  }

  async function signOut() {
    await SecureStore.deleteItemAsync('user_token');
    await SecureStore.deleteItemAsync('user_data');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, loading, signIn, signOut, mudarSenhaTemporaria }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);