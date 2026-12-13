import { useState, useCallback } from 'react';
import { AuthContext } from './useAuth';
import * as authService from '../services/authService';

function readInitialUser() {
  const token = localStorage.getItem('uniride_token');
  const stored = authService.getCurrentUser();
  return token && stored ? stored : null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const { user: loggedInUser } = await authService.login(email, password);
      setUser(loggedInUser);
      return loggedInUser;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await authService.register(payload);
      if (data.user) {
        setUser(data.user);
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const verifyOtp = useCallback(async (email, otp) => {
    setLoading(true);
    setError(null);
    try {
      const data = await authService.verifyOtp(email, otp);
      if (data.user) {
        setUser(data.user);
      }
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const resendOtp = useCallback(async (email) => {
    setLoading(true);
    setError(null);
    try {
      return await authService.resendOtp(email);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setError(null);
    await authService.logout();
    setUser(null);
  }, []);

  const updateUser = useCallback((updated) => {
    setUser(updated);
    if (updated) {
      localStorage.setItem('uniride_user', JSON.stringify(updated));
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        setError,
        login,
        register,
        verifyOtp,
        resendOtp,
        logout,
        updateUser,
        isAuthenticated: Boolean(user && localStorage.getItem('uniride_token')),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
