export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  date: string; // ISO string
  paymentMethod?: 'credit_card' | 'debit_card' | 'cash' | 'transfer' | 'other';
  attachment?: string; // Base64 string for image storage
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  status: 'active' | 'completed';
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  amount: number; // Limite mensal
}

export interface User {
  id: string;
  username: string;
  password?: string; // In a real app, never store plain text
  fullName: string;
  role: 'admin' | 'user';
  balance: number;
  createdAt: string;
  photoUrl?: string; // Base64 avatar
}

export interface Alert {
  id: string;
  userId: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  date: string;
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRate: number;
}