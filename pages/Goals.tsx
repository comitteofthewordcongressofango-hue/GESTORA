import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getGoals, createGoal, deleteGoal, updateGoal, addAlert } from '../services/db';
import { Goal } from '../types';
import { Card } from '../components/ui/Card';
import { Target, Plus, Trash2, CheckCircle, Coins } from 'lucide-react';

export const Goals: React.FC = () => {
  const { user, dataVersion, refreshData } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  
  // Create Goal Form
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');

  // Deposit Form
  const [depositAmount, setDepositAmount] = useState('');

  useEffect(() => {
    if (user) {
      setGoals(getGoals(user.id));
    }
  }, [user, dataVersion]);

  const formatKZ = (val: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val);

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    createGoal({
      userId: user.id,
      title,
      targetAmount: parseFloat(target),
      currentAmount: parseFloat(current || '0'),
      status: 'active'
    });
    setTitle('');
    setTarget('');
    setCurrent('');
    setShowModal(false);
    setGoals(getGoals(user.id));
  };

  const handleDelete = (id: string) => {
    deleteGoal(id);
    if(user) setGoals(getGoals(user.id));
  };

  const openDepositModal = (goal: Goal) => {
    setSelectedGoal(goal);
    setDepositAmount('');
    setShowDepositModal(true);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !user || !depositAmount) return;

    const depositVal = parseFloat(depositAmount);
    if (depositVal <= 0) return;

    const currentVal = selectedGoal.currentAmount;
    const targetVal = selectedGoal.targetAmount;
    
    // Algorithm: Sum the reinforcement
    const newAmount = currentVal + depositVal;
    
    // Check Status based on numeric values
    const isNowCompleted = newAmount >= targetVal;
    const wasCompleted = currentVal >= targetVal;

    const updatedGoal: Goal = {
        ...selectedGoal,
        currentAmount: newAmount,
        status: isNowCompleted ? 'completed' : 'active'
    };

    updateGoal(updatedGoal);

    // Notification Logic: Only notify if it wasn't completed before and is now.
    if (isNowCompleted && !wasCompleted) {
        // Mensagem distinta para aparecer claramente no Dashboard
        addAlert({
            userId: user.id,
            message: `🏆 PARABÉNS! Você atingiu a meta: ${selectedGoal.title}. Grande conquista!`,
            type: 'success'
        });
        refreshData(); // Updates bell icon AND Dashboard Smart Alerts
    }

    setGoals(getGoals(user.id));
    setShowDepositModal(false);
    setSelectedGoal(null);
  };

  const getProgressColor = (percent: number) => {
    if (percent >= 100) return 'bg-emerald-500';
    if (percent >= 50) return 'bg-blue-500';
    return 'bg-yellow-500';
  };

  if(!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Metas & Poupança</h1>
            <p className="text-gray-500">Defina objetivos e acompanhe seu progresso.</p>
        </div>
        <button 
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-md"
        >
            <Plus size={18} />
            Nova Meta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.map(goal => {
            const percent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
            const isCompleted = percent >= 100;

            return (
                <Card key={goal.id} className="relative overflow-visible">
                    {isCompleted && (
                        <div className="absolute -top-3 -right-3 bg-emerald-500 text-white p-1 rounded-full shadow-lg z-10 animate-bounce">
                            <CheckCircle size={20} />
                        </div>
                    )}
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                <Target size={20} />
                            </div>
                            <h3 className="font-bold text-gray-800">{goal.title}</h3>
                        </div>
                        <div className="flex items-center gap-1">
                             <button 
                                onClick={() => openDepositModal(goal)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Reforçar"
                             >
                                <Coins size={18} />
                             </button>
                            <button onClick={() => handleDelete(goal.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Atual: <span className="text-gray-900 font-semibold">{formatKZ(goal.currentAmount)}</span></span>
                            <span className="text-gray-500">Meta: <span className="text-gray-900 font-semibold">{formatKZ(goal.targetAmount)}</span></span>
                        </div>
                        
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div 
                                className={`h-full transition-all duration-1000 ease-out ${getProgressColor(percent)}`} 
                                style={{ width: `${percent}%` }}
                            ></div>
                        </div>
                        
                        <div className="text-right text-xs font-bold text-gray-600">
                            {percent}% Completo
                        </div>
                    </div>
                </Card>
            );
        })}
        
        {goals.length === 0 && (
            <div className="col-span-full py-12 text-center bg-white rounded-xl border border-dashed border-gray-300">
                <Target className="mx-auto text-gray-300 mb-3" size={48} />
                <p className="text-gray-500">Você ainda não tem metas cadastradas.</p>
                <button onClick={() => setShowModal(true)} className="mt-2 text-blue-600 font-medium hover:underline">Criar primeira meta</button>
            </div>
        )}
      </div>

       {/* Create Goal Modal */}
       {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800">Nova Meta</h3>
                    <button onClick={() => setShowModal(false)}><Plus className="rotate-45 text-gray-400" /></button>
                </div>
                <form onSubmit={handleCreateGoal} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Meta</label>
                        <input required type="text" className="input-field w-full border p-2 rounded-lg" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex: Viagem, Carro..." />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Valor Alvo (KZ)</label>
                        <input required type="number" className="input-field w-full border p-2 rounded-lg" value={target} onChange={e => setTarget(e.target.value)} placeholder="0.00" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Valor Inicial (Opcional)</label>
                        <input type="number" className="input-field w-full border p-2 rounded-lg" value={current} onChange={e => setCurrent(e.target.value)} placeholder="0.00" />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 text-white font-bold py-2 rounded-lg">Criar Meta</button>
                </form>
            </div>
        </div>
      )}

      {/* Deposit Modal */}
      {showDepositModal && selectedGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-fade-in">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800">Reforçar Meta</h3>
                    <button onClick={() => setShowDepositModal(false)}><Plus className="rotate-45 text-gray-400" /></button>
                </div>
                <div className="p-6">
                    <div className="mb-4">
                        <p className="text-sm text-gray-500">Adicionar valor para:</p>
                        <p className="font-bold text-lg text-blue-600">{selectedGoal.title}</p>
                    </div>
                    <form onSubmit={handleDeposit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Valor do Reforço (KZ)</label>
                            <input 
                                required 
                                type="number" 
                                min="0.01"
                                step="0.01"
                                className="input-field w-full border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" 
                                value={depositAmount} 
                                onChange={e => setDepositAmount(e.target.value)} 
                                placeholder="0.00" 
                                autoFocus
                            />
                        </div>
                        <button type="submit" className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200">
                            Confirmar Reforço
                        </button>
                    </form>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};