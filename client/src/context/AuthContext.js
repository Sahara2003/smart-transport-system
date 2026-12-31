
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import API from '../services/api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  const persist = useCallback((newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  // Verify existing session
  useEffect(() => {
    const storedToken = localStorage.getItem('token');

    if (!storedToken) {
      setLoading(false);
      return;
    }

    API.get('/auth/me')
      .then(({ data }) => {
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
      })
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403 || status === 404) {
          logout();
        }
      })
      .finally(() => setLoading(false));
  }, [logout]);

  // Passenger: join using name only
  const joinAsPassenger = async (name) => {
    const { data } = await API.post('/auth/guest', {
      name: name.trim()
    });

    persist(data.token, data.user);
    return data;
  };

  // Existing email/password login (Conductor and other existing users)
  const login = async (email, password) => {
    const { data } = await API.post('/auth/login', {
      email,
      password
    });

    persist(data.token, data.user);
    return data;
  };

  // Admin-only login
  const loginAsAdmin = async (email, password) => {
    const { data } = await API.post('/auth/admin-login', {
      email,
      password
    });

    if (data.user?.role !== 'admin') {
      throw new Error('This login is only for administrators.');
    }

    persist(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await API.post('/auth/register', payload);
    persist(data.token, data.user);
    return data;
  };

  const updateUser = useCallback((updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        register,
        login,
        loginAsAdmin,
        joinAsPassenger,
        logout,
        updateUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
