import { User, Transaction, Goal, Alert, Budget } from '../types';

// Keys for LocalStorage
const K_USERS = 'gestora_users';
const K_TXS = 'gestora_transactions';
const K_GOALS = 'gestora_goals';
const K_ALERTS = 'gestora_alerts';
const K_BUDGETS = 'gestora_budgets';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// --- User Operations ---

export const getUsers = (): User[] => {
  const data = localStorage.getItem(K_USERS);
  return data ? JSON.parse(data) : [];
};

export const saveUser = (user: User): void => {
  const users = getUsers();
  const existingIndex = users.findIndex(u => u.id === user.id);
  if (existingIndex >= 0) {
    users[existingIndex] = user;
  } else {
    users.push(user);
  }
  localStorage.setItem(K_USERS, JSON.stringify(users));
};

export const findUserByUsername = (username: string): User | undefined => {
  return getUsers().find(u => u.username === username);
};

// --- Transaction Operations ---

export const getTransactions = (userId?: string): Transaction[] => {
  const data = localStorage.getItem(K_TXS);
  const txs: Transaction[] = data ? JSON.parse(data) : [];
  if (userId) {
    return txs.filter(t => t.userId === userId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const addTransaction = (tx: Omit<Transaction, 'id'>): Transaction => {
  const newTx = { ...tx, id: generateId() };
  const txs = getTransactions();
  txs.push(newTx);
  localStorage.setItem(K_TXS, JSON.stringify(txs));

  // Update user balance automatically
  const users = getUsers();
  const userIndex = users.findIndex(u => u.id === tx.userId);
  if (userIndex >= 0) {
    const user = users[userIndex];
    if (tx.type === 'income') {
      user.balance += tx.amount;
    } else {
      user.balance -= tx.amount;
    }
    localStorage.setItem(K_USERS, JSON.stringify(users));
  }

  return newTx;
};

// --- Goal Operations ---

export const getGoals = (userId?: string): Goal[] => {
  const data = localStorage.getItem(K_GOALS);
  const goals: Goal[] = data ? JSON.parse(data) : [];
  if (userId) {
    return goals.filter(g => g.userId === userId);
  }
  return goals;
};

export const saveGoal = (goal: Goal): void => {
  const goals = getGoals();
  const index = goals.findIndex(g => g.id === goal.id);
  if (index >= 0) {
    goals[index] = goal;
  } else {
    goals.push(goal);
  }
  localStorage.setItem(K_GOALS, JSON.stringify(goals));
};

export const updateGoal = (goal: Goal): void => {
    saveGoal(goal);
};

export const createGoal = (goalData: Omit<Goal, 'id'>): Goal => {
  const newGoal = { ...goalData, id: generateId() };
  saveGoal(newGoal);
  return newGoal;
};

export const deleteGoal = (goalId: string): void => {
  const goals = getGoals().filter(g => g.id !== goalId);
  localStorage.setItem(K_GOALS, JSON.stringify(goals));
};

// --- Budget Operations (NEW) ---

export const getBudgets = (userId: string): Budget[] => {
    const data = localStorage.getItem(K_BUDGETS);
    const budgets: Budget[] = data ? JSON.parse(data) : [];
    return budgets.filter(b => b.userId === userId);
};

export const saveBudget = (budget: Omit<Budget, 'id'>): Budget => {
    const data = localStorage.getItem(K_BUDGETS);
    const budgets: Budget[] = data ? JSON.parse(data) : [];
    
    // Check if category already exists for this user, if so update
    const existingIndex = budgets.findIndex(b => b.userId === budget.userId && b.category === budget.category);
    
    let result: Budget;
    
    if (existingIndex >= 0) {
        budgets[existingIndex] = { ...budgets[existingIndex], amount: budget.amount };
        result = budgets[existingIndex];
    } else {
        result = { ...budget, id: generateId() };
        budgets.push(result);
    }
    
    localStorage.setItem(K_BUDGETS, JSON.stringify(budgets));
    return result;
};

export const deleteBudget = (budgetId: string): void => {
    const data = localStorage.getItem(K_BUDGETS);
    let budgets: Budget[] = data ? JSON.parse(data) : [];
    budgets = budgets.filter(b => b.id !== budgetId);
    localStorage.setItem(K_BUDGETS, JSON.stringify(budgets));
};

export const getCategorySpending = (userId: string, category: string): number => {
    const txs = getTransactions(userId);
    const now = new Date();
    return txs
        .filter(t => 
            t.type === 'expense' && 
            t.category === category &&
            new Date(t.date).getMonth() === now.getMonth() &&
            new Date(t.date).getFullYear() === now.getFullYear()
        )
        .reduce((acc, t) => acc + t.amount, 0);
};

// --- Alert Operations ---

export const getAlerts = (userId: string): Alert[] => {
  const data = localStorage.getItem(K_ALERTS);
  const alerts: Alert[] = data ? JSON.parse(data) : [];
  // Retorna ordenado por data (mais recente primeiro)
  return alerts.filter(a => a.userId === userId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const addAlert = (alertData: Omit<Alert, 'id' | 'date' | 'read'>): Alert | null => {
  const allAlertsRaw = localStorage.getItem(K_ALERTS);
  const allAlerts: Alert[] = allAlertsRaw ? JSON.parse(allAlertsRaw) : [];
  
  // SPAM PREVENTION: 
  // Bloqueia duplicatas exatas se a anterior ainda não foi lida
  const duplicate = allAlerts.find(a => 
      a.userId === alertData.userId && 
      a.message === alertData.message && 
      !a.read 
  );

  if (duplicate) {
      return null; 
  }

  const newAlert: Alert = {
    ...alertData,
    id: generateId(),
    date: new Date().toISOString(),
    read: false
  };
  
  allAlerts.push(newAlert);
  localStorage.setItem(K_ALERTS, JSON.stringify(allAlerts));
  return newAlert;
};

export const markAlertRead = (alertId: string) => {
    const allAlertsRaw = localStorage.getItem(K_ALERTS);
    if (!allAlertsRaw) return;
    
    let allAlerts: Alert[] = JSON.parse(allAlertsRaw);
    
    // Força a atualização do estado
    const index = allAlerts.findIndex(a => a.id === alertId);
    if (index !== -1) {
        allAlerts[index].read = true;
        localStorage.setItem(K_ALERTS, JSON.stringify(allAlerts));
    }
};

export const deleteAlert = (alertId: string) => {
    const allAlertsRaw = localStorage.getItem(K_ALERTS);
    let allAlerts: Alert[] = allAlertsRaw ? JSON.parse(allAlertsRaw) : [];
    allAlerts = allAlerts.filter(a => a.id !== alertId);
    localStorage.setItem(K_ALERTS, JSON.stringify(allAlerts));
};

// --- Mock Exchange Rates for Angola ---
export const getExchangeRates = () => {
    // Em um app real, isso viria de uma API. Aqui simulamos o mercado paralelo/bancos.
    return {
        USD: { buy: 890, sell: 920, trend: 'up' },
        EUR: { buy: 950, sell: 990, trend: 'stable' }
    };
};