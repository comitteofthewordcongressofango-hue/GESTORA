import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getBudgets, saveBudget, deleteBudget, getCategorySpending } from '../services/db';
import { Budget } from '../types';
import { Card } from '../components/ui/Card';
import { Calculator, Plus, Trash2, AlertCircle, CheckCircle } from 'lucide-react';

export const Budgets: React.FC = () => {
  const { user, dataVersion, refreshData } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [spendingData, setSpendingData] = useState<Record<string, number>>({});

  // Form
  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');

  const expenseCategories = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Educação', 'Compras', 'Outros'];

  useEffect(() => {
    if (user) {
      const userBudgets = getBudgets(user.id);
      setBudgets(userBudgets);
      
      // Calculate spending for each budget category
      const spending: Record<string, number> = {};
      userBudgets.forEach(b => {
          spending[b.category] = getCategorySpending(user.id, b.category);
      });
      setSpendingData(spending);
    }
  }, [user, dataVersion]);

  const formatKZ = (val: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    saveBudget({
        userId: user.id,
        category,
        amount: parseFloat(limit)
    });

    setShowModal(false);
    setCategory('');
    setLimit('');
    refreshData();
  };

  const handleDelete = (id: string) => {
      deleteBudget(id);
      refreshData();
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Orçamentos Mensais</h1>
            <p className="text-gray-500">Defina limites para suas categorias e controle seus gastos.</p>
        </div>
        <button 
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 transition-colors shadow-md"
        >
            <Plus size={18} />
            Novo Orçamento
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.map(budget => {
              const spent = spendingData[budget.category] || 0;
              const percent = Math.min(100, (spent / budget.amount) * 100);
              let statusColor = 'bg-emerald-500';
              if (percent > 80) statusColor = 'bg-rose-500';
              else if (percent > 50) statusColor = 'bg-amber-500';

              return (
                  <Card key={budget.id} className="relative overflow-hidden">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Categoria</p>
                              <h3 className="font-bold text-lg text-gray-800">{budget.category}</h3>
                          </div>
                          <button 
                            onClick={() => handleDelete(budget.id)}
                            className="text-gray-300 hover:text-rose-500 transition-colors"
                          >
                              <Trash2 size={18} />
                          </button>
                      </div>

                      <div className="mb-2 flex justify-between items-end">
                          <div>
                              <span className={`text-2xl font-bold ${percent > 100 ? 'text-rose-600' : 'text-gray-800'}`}>
                                  {formatKZ(spent)}
                              </span>
                              <span className="text-xs text-gray-500 ml-1">gastos</span>
                          </div>
                          <div className="text-right">
                              <span className="text-sm font-semibold text-gray-600">{formatKZ(budget.amount)}</span>
                              <p className="text-xs text-gray-400">Limite</p>
                          </div>
                      </div>

                      <div className="w-full bg-gray-100 rounded-full h-3 mb-2 overflow-hidden">
                          <div 
                              className={`h-full rounded-full transition-all duration-1000 ${statusColor}`} 
                              style={{ width: `${percent}%` }}
                          ></div>
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs font-medium">
                          {percent >= 100 ? (
                              <span className="text-rose-600 flex items-center gap-1"><AlertCircle size={12} /> Orçamento estourado!</span>
                          ) : percent > 80 ? (
                              <span className="text-amber-600 flex items-center gap-1"><AlertCircle size={12} /> Perto do limite</span>
                          ) : (
                              <span className="text-emerald-600 flex items-center gap-1"><CheckCircle size={12} /> Dentro do controle</span>
                          )}
                      </div>
                  </Card>
              );
          })}

          {budgets.length === 0 && (
             <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-dashed border-gray-200">
                <Calculator className="mx-auto text-gray-300 mb-4" size={48} />
                <h3 className="text-lg font-bold text-gray-700">Sem orçamentos definidos</h3>
                <p className="text-gray-500 mb-4">Crie limites para categorias como Alimentação ou Lazer.</p>
                <button onClick={() => setShowModal(true)} className="text-indigo-600 font-bold hover:underline">
                    Começar agora
                </button>
             </div>
          )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-fade-in">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800">Definir Orçamento</h3>
                    <button onClick={() => setShowModal(false)}><Plus className="rotate-45 text-gray-400" /></button>
                </div>
                <form onSubmit={handleSaveBudget} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Categoria</label>
                        <select 
                            required 
                            className="input-field w-full border p-3 rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-500"
                            value={category}
                            onChange={e => setCategory(e.target.value)}
                        >
                            <option value="">Selecione...</option>
                            {expenseCategories.map(c => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Limite Mensal (KZ)</label>
                        <input 
                            required 
                            type="number" 
                            className="input-field w-full border p-3 rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-500" 
                            value={limit} 
                            onChange={e => setLimit(e.target.value)} 
                            placeholder="Ex: 50000" 
                        />
                    </div>
                    <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200">
                        Salvar Limite
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};