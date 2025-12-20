import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { getUsers, findUserByUsername } from '../services/db';

interface AuthContextType {
  user: User | null;
  login: (username: string, password?: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  refreshData: () => void;
  dataVersion: number; // Used to trigger re-fetches in components
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    const storedUserId = localStorage.getItem('gestora_current_user_id');
    if (storedUserId) {
      const users = getUsers();
      const found = users.find(u => u.id === storedUserId);
      if (found) {
        setUser(found);
      }
    }
  }, [dataVersion]);

  const login = async (username: string, password?: string): Promise<boolean> => {
    // In a real app, verify password hash. Here we trust the mock DB.
    const foundUser = findUserByUsername(username);
    if (foundUser) {
      if (foundUser.password === password) {
         setUser(foundUser);
         localStorage.setItem('gestora_current_user_id', foundUser.id);
         return true;
      }
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('gestora_current_user_id');
  };

  const refreshData = () => {
    // Re-fetch user to get updated balance
    if (user) {
        const users = getUsers();
        const updatedUser = users.find(u => u.id === user.id);
        if (updatedUser) setUser(updatedUser);
    }
    setDataVersion(prev => prev + 1);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, refreshData, dataVersion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);