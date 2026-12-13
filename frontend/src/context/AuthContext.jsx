import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('smartagri_token');
    const savedUser = localStorage.getItem('smartagri_user');
    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, mot_de_passe) => {
    const response = await authService.login({ email, mot_de_passe });
    const { user, token } = response.data;
    localStorage.setItem('smartagri_token', token);
    localStorage.setItem('smartagri_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const register = async (nom, email, mot_de_passe) => {
    const response = await authService.register({ nom, email, mot_de_passe });
    const { user, token } = response.data;
    localStorage.setItem('smartagri_token', token);
    localStorage.setItem('smartagri_user', JSON.stringify(user));
    setUser(user);
    return user;
  };

  const logout = () => {
    localStorage.removeItem('smartagri_token');
    localStorage.removeItem('smartagri_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
