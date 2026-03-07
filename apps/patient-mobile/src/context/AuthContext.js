import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMe, login as loginApi, logout as logoutApi, register as registerApi } from '../services/authService';

const TOKEN_KEY = 'mv_token';
const USER_KEY = 'mv_user';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function hydrate() {
      try {
        const savedToken = await AsyncStorage.getItem(TOKEN_KEY);
        const savedUser = await AsyncStorage.getItem(USER_KEY);

        if (savedToken) setToken(savedToken);
        if (savedUser) setUser(JSON.parse(savedUser));

        if (savedToken) {
          const me = await getMe(savedToken);
          setUser(me);
          await AsyncStorage.setItem(USER_KEY, JSON.stringify(me));
        }
      } catch (error) {
        await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    hydrate();
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const response = await loginApi({ email: email.trim().toLowerCase(), password });
    setToken(response.token);
    setUser(response.user);
    await AsyncStorage.multiSet([
      [TOKEN_KEY, response.token],
      [USER_KEY, JSON.stringify(response.user)],
    ]);
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const response = await registerApi({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'patient',
    });

    setToken(response.token);
    setUser(response.user);
    await AsyncStorage.multiSet([
      [TOKEN_KEY, response.token],
      [USER_KEY, JSON.stringify(response.user)],
    ]);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) return;
    const me = await getMe(token);
    setUser(me);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(me));
  }, [token]);

  const logout = useCallback(async () => {
    try {
      if (token) {
        await logoutApi(token);
      }
    } catch (error) {
      // ignore and clear local state anyway
    } finally {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
      setToken(null);
      setUser(null);
    }
  }, [token]);

  const value = useMemo(
    () => ({ token, user, loading, login, register, logout, refreshProfile }),
    [token, user, loading, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
