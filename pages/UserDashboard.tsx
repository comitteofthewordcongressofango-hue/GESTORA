import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTransactions, addTransaction, getGoals, getAlerts, addAlert, getExchangeRates, getBudgets, getCategorySpending } from '../services/db';
import { Transaction, Goal, Alert } from '../types';
import { Card } from '../components/ui/Card';
import { FinancialBarChart, FinancialDoughnutChart } from '../components/Charts';
import { ArrowUp, ArrowDown, Plus, TrendingUp, AlertTriangle, Lightbulb, Activity, Pencil, Wallet, Upload, FileText, X, CreditCard, Banknote, Landmark, Receipt, RefreshCw, Sparkles, Brain, Target, Search, Eye, EyeOff, User, Crown, ShieldCheck } from 'lucide-react';

export const UserDashboard: React.FC = () => {
  const { user, refreshData, dataVersion } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [exchangeRates, setExchangeRates] = useState<any>(null);
  
  // UI States
  const [privacyMode, setPrivacyMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals State
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // Add Transaction Form State
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'credit_card' | 'debit_card' | 'cash' | 'transfer' | 'other'>('debit_card');
  const [attachment, setAttachment] = useState<string | undefined>(undefined);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const incomeCategories = ['Salário', 'Freelance', 'Investimentos', 'Presente', 'Vendas', 'Outros'];
  const expenseCategories = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Educação', 'Compras', 'Outros'];

  useEffect(() => {
    if (user) {
      setTransactions(getTransactions(user.id));
      setGoals(getGoals(user.id));
      setAlerts(getAlerts(user.id).slice(0, 5));
      setExchangeRates(getExchangeRates());
    }
  }, [user, dataVersion]);

  const currentMonthName = new Date().toLocaleDateString('pt-AO', { month: 'long' });

  const formatKZ = (val: number) => {
      if (privacyMode) return 'Kz •••••••';
      return new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val);
  };

  // --- AUTO CATEGORIZATION AI ---
  const handleDescChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value;
      setDesc(val);
      
      // Basic heuristic-based "AI" categorization
      const lower = val.toLowerCase();
      
      if (lower.length > 2) {
          if (lower.includes('uber') || lower.includes('yango') || lower.includes('taxi') || lower.includes('combustivel')) {
              setCategory('Transporte');
              setType('expense');
          } else if (lower.includes('kero') || lower.includes('candando') || lower.includes('shoprite') || lower.includes('jantar') || lower.includes('almoço')) {
              setCategory('Alimentação');
              setType('expense');
          } else if (lower.includes('netflix') || lower.includes('spotify') || lower.includes('cinema') || lower.includes('unitel') || lower.includes('movicel')) {
              setCategory('Lazer');
              setType('expense');
          } else if (lower.includes('salario') || lower.includes('salário') || lower.includes('pagamento')) {
              setCategory('Salário');
              setType('income');
          } else if (lower.includes('farmacia') || lower.includes('consulta')) {
              setCategory('Saúde');
              setType('expense');
          }
      }
  };

  // --- LÓGICA MATEMÁTICA PROFUNDA PARA SAÚDE FINANCEIRA ---
  const financialAnalysis = useMemo(() => {
    if (!user) return { monthIncome: 0, monthExpense: 0, score: 0, aiAdvice: "", adviceType: 'info' as const, persona: 'Novato' };

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // 1. Filtrar Transações do Mês Atual
    const monthlyTxs = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const monthIncome = monthlyTxs.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const monthExpense = monthlyTxs.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

    // 2. Cálculo dos Índices
    const expenseRatio = monthIncome > 0 ? (monthExpense / monthIncome) * 100 : (monthExpense > 0 ? 100 : 0);
    const savingsRate = monthIncome > 0 ? ((monthIncome - monthExpense) / monthIncome) * 100 : 0;
    
    // 3. Sistema de Pontuação
    let calcScore = 0;
    if (user.balance > 0) calcScore += 30;
    else if (user.balance < 0) calcScore -= 50; 
    if (monthIncome > 0) {
        if (savingsRate >= 20) calcScore += 30; 
        else if (savingsRate >= 10) calcScore += 20; 
        else if (savingsRate > 0) calcScore += 10; 
    }
    const activeGoals = goals.filter(g => g.status === 'active');
    if (activeGoals.length > 0) calcScore += 20;
    if (expenseRatio < 50) calcScore += 20;
    else if (expenseRatio < 80) calcScore += 10;
    
    calcScore = Math.max(0, Math.min(100, calcScore));
    if (transactions.length === 0 && user.balance === 0) calcScore = 50;

    // --- Financial Persona (Gamification) ---
    let persona = "Iniciante";
    if (user.balance > 100000 && savingsRate > 20) persona = "Investidor Visionário";
    else if (user.balance > 0 && savingsRate > 5) persona = "Guardião Prudente";
    else if (user.balance < 0) persona = "Equilibrista Arriscado";
    else if (expenseRatio > 95) persona = "Gastador Despreocupado";

    // --- Smart Advisor Logic (Simulated GenAI) ---
    let aiAdvice = "Comece registrando suas transações para receber insights personalizados.";
    let adviceType: 'info' | 'warning' | 'error' | 'success' = 'info';
    
    if (user.balance < 0) {
        aiAdvice = "Detectei saldo negativo. Priorize cortar gastos supérfluos (Lazer/Compras) esta semana para evitar juros acumulados.";
        adviceType = 'error';
    } else if (monthIncome > 0 && expenseRatio > 90) {
        aiAdvice = `Crítico: Você já comprometeu ${expenseRatio.toFixed(0)}% da sua renda. Pare de gastar imediatamente até o próximo recebimento.`;
        adviceType = 'warning';
    } else if (monthIncome > 0 && expenseRatio > 70) {
        aiAdvice = `Atenção: Seus gastos atingiram ${expenseRatio.toFixed(0)}% da renda. Tente reduzir custos com Alimentação fora de casa.`;
        adviceType = 'info';
    } else if (calcScore > 80) {
        aiAdvice = "Sua saúde financeira está excelente! Considere aumentar seus aportes nas Metas de longo prazo.";
        adviceType = 'success';
    } else if (activeGoals.length === 0 && user.balance > 50000) {
        aiAdvice = "Você tem saldo disponível mas nenhuma Meta ativa. Que tal criar um objetivo de 'Reserva de Emergência'?";
        adviceType = 'info';
    }

    return { monthIncome, monthExpense, score: calcScore, aiAdvice, adviceType, persona };
  }, [transactions, user, goals]);

  // --- SYNC ENGINE: Push Insights to Notifications ---
  useEffect(() => {
      if (!user || !financialAnalysis.aiAdvice) return;

      const today = new Date().toDateString();
      const storageKey = `gestora_last_insight_${user.id}`;
      const lastLogged = localStorage.getItem(storageKey);
      
      // Avoid spamming the same advice on the same day
      const currentHash = `${today}-${financialAnalysis.aiAdvice}`;

      if (lastLogged !== currentHash) {
          const newAlert = addAlert({
              userId: user.id,
              message: `🤖 Insight IA: ${financialAnalysis.aiAdvice}`,
              type: financialAnalysis.adviceType
          });

          if (newAlert) {
              localStorage.setItem(storageKey, currentHash);
              refreshData(); 
          }
      }
  }, [financialAnalysis, user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 2 * 1024 * 1024) {
              alert("A imagem é muito grande. Por favor escolha uma imagem menor que 2MB.");
              return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
              setAttachment(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const removeAttachment = () => {
      setAttachment(undefined);
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !amount || !desc) return;

    const valAmount = parseFloat(amount);
    const finalCategory = category.trim() || (type === 'income' ? 'Outras Entradas' : 'Outros Gastos');

    addTransaction({
      userId: user.id,
      amount: valAmount,
      description: desc,
      type: type,
      category: finalCategory,
      date: new Date().toISOString(),
      paymentMethod: paymentMethod,
      attachment: attachment
    });

    if (type === 'expense') {
        const userBudgets = getBudgets(user.id);
        const budget = userBudgets.find(b => b.category === finalCategory);
        if (budget) {
            const freshSpent = getCategorySpending(user.id, finalCategory);
            if (freshSpent > budget.amount) {
                 addAlert({
                     userId: user.id,
                     message: `⚠️ Orçamento Excedido: Você ultrapassou o limite de ${new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(budget.amount)} para ${finalCategory}.`,
                     type: 'error'
                 });
            }
        }
    }

    setAmount('');
    setDesc('');
    setCategory('');
    setAttachment(undefined);
    setPaymentMethod('debit_card');
    setShowAddModal(false);
    
    refreshData();
  };
  
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  }).reverse();

  const chartData = last7Days.map(date => {
    const dayTxs = transactions.filter(t => t.date.startsWith(date));
    const net = dayTxs.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc - t.amount, 0);
    return { name: date.slice(5), value: net };
  });

  const pieData = [
    { name: 'Entradas', value: financialAnalysis.monthIncome, color: '#6366f1' }, 
    { name: 'Saídas', value: financialAnalysis.monthExpense, color: '#f43f5e' } 
  ];

  const getPaymentIcon = (method?: string) => {
      switch(method) {
          case 'credit_card': return <CreditCard size={14} />;
          case 'debit_card': return <CreditCard size={14} />;
          case 'cash': return <Banknote size={14} />;
          case 'transfer': return <Landmark size={14} />;
          default: return <Wallet size={14} />;
      }
  };

  const getPaymentLabel = (method?: string) => {
      switch(method) {
          case 'credit_card': return 'Cartão de Crédito';
          case 'debit_card': return 'Multicaixa';
          case 'cash': return 'Dinheiro';
          case 'transfer': return 'Transferência';
          default: return 'Outro';
      }
  }

  // Filter transactions for search
  const displayedTransactions = transactions
    .filter(t => 
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
        t.category.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .slice(0, 5); // Show only 5 filtered

  if (!user) return null;

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
            <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Bem-vindo, {user.fullName.split(' ')[0]}!</h1>
            <div className="flex items-center gap-2 mt-1">
                <p className="text-slate-500 font-medium">Gestão inteligente para o seu bolso.</p>
                <button 
                    onClick={() => setPrivacyMode(!privacyMode)}
                    className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    title={privacyMode ? "Mostrar valores" : "Ocultar valores"}
                >
                    {privacyMode ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
            </div>
        </div>
        <div>
            <button 
                onClick={() => setShowAddModal(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-3.5 rounded-2xl font-semibold flex items-center gap-2 shadow-xl shadow-slate-200 transition-all transform hover:scale-105 active:scale-95"
            >
                <Plus size={20} strokeWidth={3} />
                Nova Movimentação
            </button>
        </div>
      </div>

      {/* AI Smart Insight Banner */}
      <div className={`rounded-[2rem] p-6 text-white shadow-lg relative overflow-hidden flex items-start gap-4 transition-all duration-500 ${
          financialAnalysis.adviceType === 'error' ? 'bg-gradient-to-r from-rose-600 to-red-600' :
          financialAnalysis.adviceType === 'warning' ? 'bg-gradient-to-r from-amber-500 to-orange-600' :
          financialAnalysis.adviceType === 'success' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' :
          'bg-gradient-to-r from-violet-600 to-indigo-600'
      }`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm z-10 animate-pulse">
              <Sparkles className="text-white" size={24} />
          </div>
          <div className="z-10 flex-1">
              <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
                  Consultor Inteligente
                  <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Auto-Sync</span>
              </h3>
              <p className="text-white/90 leading-relaxed text-sm font-medium">
                  {financialAnalysis.aiAdvice}
              </p>
          </div>
      </div>

      {/* Modern Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Balance Card */}
        <div className="bg-white p-8 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative overflow-hidden group md:col-span-2 lg:col-span-1">
            <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-slate-100 rounded-xl">
                        <Wallet className="w-5 h-5 text-slate-600" />
                    </div>
                    <span className="font-medium tracking-wide text-slate-500">Saldo Disponível</span>
                </div>
                <div className="text-4xl font-extrabold mb-3 tracking-tight text-slate-900 transition-all">
                    {formatKZ(user.balance)}
                </div>
                <div className={`text-sm inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold ${user.balance >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                    {user.balance >= 0 ? <TrendingUp size={14} /> : <TrendingUp size={14} className="rotate-180" />}
                    {user.balance >= 0 ? 'Conta Saudável' : 'Saldo Negativo'}
                </div>
            </div>
        </div>

        {/* Financial Persona Card (Gamification AI) */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-[2rem] p-8 shadow-xl relative overflow-hidden flex flex-col justify-between">
             <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/20 rounded-full -mr-10 -mt-10 blur-3xl"></div>
             <div className="relative z-10">
                 <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-white/10 rounded-lg"><Crown size={16} className="text-yellow-400" /></div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Sua Personalidade</span>
                 </div>
                 <h3 className="text-2xl font-bold mb-1">{financialAnalysis.persona}</h3>
                 <p className="text-slate-400 text-xs mb-4">Baseado nos seus hábitos de {currentMonthName}.</p>
                 <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                     <div className="h-full bg-indigo-500 rounded-full w-3/4"></div>
                 </div>
             </div>
        </div>

        {/* Score Card */}
        <div className="bg-white rounded-[2rem] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 flex flex-col items-center justify-center relative">
             <div className="absolute top-4 left-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Score</div>
             <div className="relative w-32 h-32 flex items-center justify-center mt-4">
                <svg className="w-full h-full transform -rotate-90">
                    <circle cx="64" cy="64" r="56" stroke="#f1f5f9" strokeWidth="10" fill="transparent" />
                    <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="10" fill="transparent" 
                        strokeDasharray={351} 
                        strokeDashoffset={351 - (351 * financialAnalysis.score) / 100} 
                        className={`transition-all duration-1000 ease-out ${
                            financialAnalysis.score >= 80 ? 'text-emerald-500' : 
                            financialAnalysis.score >= 50 ? 'text-indigo-500' : 
                            financialAnalysis.score >= 30 ? 'text-amber-500' : 'text-rose-500'
                        }`} 
                        strokeLinecap="round"
                    />
                </svg>
                <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-bold text-slate-800">{financialAnalysis.score}</span>
                </div>
            </div>
            <p className={`mt-2 text-sm font-bold ${
                financialAnalysis.score >= 80 ? 'text-emerald-600' : 
                financialAnalysis.score >= 50 ? 'text-indigo-600' : 'text-rose-600'
            }`}>
                {financialAnalysis.score >= 80 ? 'Excelente' : 
                 financialAnalysis.score >= 50 ? 'Bom' : 'Precisa Melhorar'}
            </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={`Fluxo Semanal (${currentMonthName})`}>
             <FinancialBarChart data={chartData} />
        </Card>
        <Card title="Entradas vs Saídas">
             <div className="flex items-center justify-center py-2">
                <FinancialDoughnutChart data={pieData} />
             </div>
        </Card>
      </div>

      {/* Recent Transactions & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
            <Card title="Transações Recentes">
                <div className="mb-4 relative group">
                    <Search className="absolute left-3 top-3 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input 
                        type="text" 
                        placeholder="Buscar transação (ex: mercado, salário)..." 
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:bg-white outline-none transition-all text-sm"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="space-y-2">
                    {displayedTransactions.length === 0 ? (
                        <div className="text-center text-slate-400 py-8">
                            <p>{transactions.length === 0 ? "Nenhuma transação registrada." : "Nenhum resultado encontrado."}</p>
                        </div>
                    ) : (
                        displayedTransactions.map(tx => (
                            <div 
                                key={tx.id} 
                                onClick={() => setSelectedTransaction(tx)}
                                className="group flex items-center justify-between p-4 hover:bg-slate-50 rounded-2xl transition-all cursor-pointer border border-transparent hover:border-slate-200 hover:shadow-sm"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${tx.type === 'income' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'}`}>
                                        {tx.type === 'income' ? <ArrowUp size={20} strokeWidth={3} /> : <ArrowDown size={20} strokeWidth={3} />}
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-800">{tx.description}</p>
                                        <div className="flex items-center gap-3 text-xs text-slate-400 font-medium mt-0.5">
                                            <span>{new Date(tx.date).toLocaleDateString()}</span>
                                            <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                            <span className="flex items-center gap-1">{getPaymentIcon(tx.paymentMethod)} {getPaymentLabel(tx.paymentMethod)}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {tx.attachment && (
                                        <div className="p-1.5 bg-slate-100 text-slate-500 rounded-lg" title="Com comprovativo">
                                            <FileText size={16} />
                                        </div>
                                    )}
                                    <span className={`font-bold text-lg ${tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {tx.type === 'income' ? '+' : '-'}{formatKZ(tx.amount)}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </Card>
        </div>

        <div className="lg:col-span-1">
             <Card title="Notificações Recentes">
                <div className="space-y-3">
                    {alerts.length > 0 ? alerts.map(alert => (
                         <div key={alert.id} className={`p-4 rounded-2xl text-sm flex gap-3 transition-all ${
                             alert.type === 'error' ? 'bg-rose-50 text-rose-800' :
                             alert.type === 'warning' ? 'bg-amber-50 text-amber-800' :
                             alert.type === 'success' ? 'bg-emerald-50 text-emerald-800' :
                             'bg-indigo-50 text-indigo-800'
                         }`}>
                            <div className="shrink-0 pt-0.5">
                                {/* Lógica de ícones sincronizada com o tipo de alerta */}
                                {alert.message.includes("Insight") ? <Brain size={18} /> :
                                 alert.message.includes("Meta") || alert.type === 'success' ? <Target size={18} /> :
                                 alert.type === 'error' ? <AlertTriangle size={18} /> :
                                 alert.type === 'warning' ? <Activity size={18} /> :
                                 <Lightbulb size={18} />}
                            </div>
                            <div className="flex-1 font-medium leading-relaxed">
                                {alert.message}
                            </div>
                         </div>
                    )) : (
                         <div className="p-6 text-center text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-2xl">
                            Sem notificações recentes.
                        </div>
                    )}
                </div>
             </Card>
        </div>
      </div>

      {/* NEW TRANSACTION MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md transition-all">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in ring-1 ring-white/20 max-h-[90vh] overflow-y-auto">
                <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 sticky top-0 z-10 backdrop-blur-md">
                    <h3 className="font-bold text-xl text-slate-800">Nova Movimentação</h3>
                    <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><Plus className="rotate-45 text-slate-400" /></button>
                </div>
                <form onSubmit={handleAddTransaction} className="p-8 space-y-6">
                    
                    <div className="grid grid-cols-2 gap-4 p-1 bg-slate-100 rounded-2xl">
                        <button 
                            type="button"
                            onClick={() => { setType('income'); setCategory(''); }}
                            className={`py-3 rounded-xl font-bold text-sm transition-all shadow-sm ${type === 'income' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 shadow-none'}`}
                        >
                            Entrada
                        </button>
                        <button 
                            type="button"
                            onClick={() => { setType('expense'); setCategory(''); }}
                            className={`py-3 rounded-xl font-bold text-sm transition-all shadow-sm ${type === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-slate-500 hover:text-slate-700 shadow-none'}`}
                        >
                            Saída
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Valor (KZ)</label>
                            <div className="relative">
                                <span className="absolute left-4 top-3.5 text-slate-400 font-bold">Kz</span>
                                <input 
                                    required 
                                    type="number" 
                                    min="0"
                                    step="0.01"
                                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-bold text-lg text-slate-800"
                                    placeholder="0.00"
                                    value={amount}
                                    onChange={e => setAmount(e.target.value)}
                                />
                            </div>
                        </div>

                        <div>
                             <label className="block text-sm font-bold text-slate-700 mb-2">Método de Pagamento</label>
                             <div className="relative">
                                <CreditCard className="absolute left-4 top-3.5 text-slate-400" size={18} />
                                <select 
                                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium appearance-none text-slate-700"
                                    value={paymentMethod}
                                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                                >
                                    <option value="debit_card">Multicaixa / Débito</option>
                                    <option value="credit_card">Cartão de Crédito</option>
                                    <option value="cash">Dinheiro (Cash)</option>
                                    <option value="transfer">Transferência Bancária</option>
                                    <option value="other">Outro</option>
                                </select>
                             </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Descrição</label>
                        <div className="relative">
                            <input 
                                required 
                                type="text" 
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium"
                                placeholder="Ex: Supermercado, Uber, Salário..."
                                value={desc}
                                onChange={handleDescChange} 
                            />
                            {/* Smart Input Icon */}
                            <Sparkles className="absolute left-3 top-3.5 text-indigo-400 animate-pulse" size={18} />
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 ml-1 flex items-center gap-1">
                            <Brain size={10} /> IA: Digite palavras-chave (ex: "Kero") para auto-categorizar.
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Categoria</label>
                        <div className="relative">
                            <input 
                                list="category-options"
                                required 
                                type="text" 
                                className="w-full px-4 py-3 pl-10 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none transition-all font-medium"
                                placeholder="Selecione ou digite..."
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            />
                            <Pencil className="absolute left-3 top-3.5 text-slate-400" size={18} />
                            <datalist id="category-options">
                                {type === 'income' 
                                    ? incomeCategories.map(c => <option key={c} value={c} />)
                                    : expenseCategories.map(c => <option key={c} value={c} />)
                                }
                            </datalist>
                        </div>
                    </div>

                    <div>
                         <label className="block text-sm font-bold text-slate-700 mb-2">Comprovativo / Recibo</label>
                         {!attachment ? (
                            <div 
                                onClick={() => fileInputRef.current?.click()}
                                className="border-2 border-dashed border-slate-300 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-50 hover:border-indigo-400 transition-all group"
                            >
                                <div className="p-3 bg-slate-100 rounded-full mb-3 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                    <Upload size={24} className="text-slate-400 group-hover:text-indigo-600" />
                                </div>
                                <p className="text-sm font-medium text-slate-600">Clique para anexar extrato ou foto</p>
                                <p className="text-xs text-slate-400 mt-1">JPG, PNG (Max 2MB)</p>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={handleFileChange}
                                />
                            </div>
                         ) : (
                             <div className="relative rounded-2xl overflow-hidden border border-slate-200 group">
                                 <img src={attachment} alt="Preview" className="w-full h-48 object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                                 <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        type="button"
                                        onClick={removeAttachment}
                                        className="bg-white/20 backdrop-blur-md text-white p-2 rounded-full hover:bg-red-500/80 transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                 </div>
                                 <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-lg text-white text-xs font-medium flex items-center gap-1">
                                    <FileText size={12} /> Comprovativo anexado
                                 </div>
                             </div>
                         )}
                    </div>

                    <button type="submit" className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all shadow-lg shadow-slate-300 transform active:scale-95 mt-4">
                        Confirmar Transação
                    </button>
                </form>
            </div>
        </div>
      )}

      {/* TRANSACTION DETAILS MODAL */}
      {selectedTransaction && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-all">
                <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden animate-fade-in relative">
                     <div className={`h-32 w-full absolute top-0 left-0 ${selectedTransaction.type === 'income' ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-gradient-to-br from-rose-500 to-pink-600'}`}></div>
                     
                     <div className="relative pt-20 px-8 pb-8">
                         <button 
                            onClick={() => setSelectedTransaction(null)}
                            className="absolute top-4 right-4 text-white/80 hover:text-white p-2 hover:bg-white/20 rounded-full transition-colors z-10"
                         >
                             <X size={24} />
                         </button>

                         <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-100 text-center relative mb-6">
                             <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto -mt-12 mb-4 shadow-lg text-white font-bold text-2xl ${selectedTransaction.type === 'income' ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                                 {selectedTransaction.type === 'income' ? <ArrowUp size={32} /> : <ArrowDown size={32} />}
                             </div>
                             <h2 className="text-2xl font-bold text-slate-800 mb-1">{selectedTransaction.description}</h2>
                             <p className="text-slate-500 text-sm font-medium flex items-center justify-center gap-2">
                                 {new Date(selectedTransaction.date).toLocaleDateString()}
                                 <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                 {selectedTransaction.category}
                             </p>
                             <div className={`mt-4 text-3xl font-extrabold ${selectedTransaction.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                 {selectedTransaction.type === 'income' ? '+' : '-'}{formatKZ(selectedTransaction.amount)}
                             </div>
                         </div>

                         <div className="space-y-4">
                             <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                                 <div className="flex items-center gap-3">
                                     <div className="p-2 bg-white rounded-lg text-slate-600 shadow-sm border border-slate-100">
                                         {getPaymentIcon(selectedTransaction.paymentMethod)}
                                     </div>
                                     <div>
                                         <p className="text-xs text-slate-400 font-bold uppercase">Pagamento</p>
                                         <p className="text-sm font-semibold text-slate-700">{getPaymentLabel(selectedTransaction.paymentMethod)}</p>
                                     </div>
                                 </div>
                             </div>

                             {selectedTransaction.attachment ? (
                                 <div className="rounded-xl overflow-hidden border border-slate-200">
                                     <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center gap-2 text-xs font-bold text-slate-500 uppercase">
                                         <Receipt size={14} /> Comprovativo
                                     </div>
                                     <div className="relative group cursor-pointer">
                                         <img 
                                            src={selectedTransaction.attachment} 
                                            alt="Comprovativo" 
                                            className="w-full max-h-64 object-cover" 
                                         />
                                         <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                             <a 
                                                href={selectedTransaction.attachment} 
                                                download={`comprovativo-${selectedTransaction.id}.png`}
                                                className="opacity-0 group-hover:opacity-100 bg-white text-slate-800 px-4 py-2 rounded-full text-sm font-bold shadow-lg transition-all transform scale-95 group-hover:scale-100"
                                                onClick={(e) => e.stopPropagation()}
                                             >
                                                 Baixar Imagem
                                             </a>
                                         </div>
                                     </div>
                                 </div>
                             ) : (
                                 <div className="text-center p-6 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                                     <Receipt size={24} className="mx-auto mb-2 opacity-50" />
                                     <p className="text-xs font-medium">Sem comprovativo anexado</p>
                                 </div>
                             )}
                         </div>
                     </div>
                </div>
           </div>
      )}
    </div>
  );
};