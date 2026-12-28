import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  currentUserRequest,
  updateProfileRequest,
  loginRequest,
  logoutRequest,
  resetApiSession,
} from '../utils/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    currentUserRequest()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((error) => {
        if (error.status === 401) {
          return;
        }
        console.error('Unable to restore the backend session:', error);
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const { user: authenticatedUser } = await loginRequest(email, password);
    resetApiSession();
    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const updateProfile = async (profile) => {
    const { user: updatedUser } = await updateProfileRequest(profile);
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } catch (error) {
      console.error('Unable to close the backend session:', error);
    } finally {
      resetApiSession();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, updateProfile, authReady }}>
      {children}
    </AuthContext.Provider>
  );
};
