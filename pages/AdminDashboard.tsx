import React, { useState, useEffect } from 'react';
import { getUsers, getTransactions } from '../services/db';
import { User, Transaction } from '../types';
import { Card } from '../components/ui/Card';
import { FinancialBarChart } from '../components/Charts';
import { Users, TrendingUp, DollarSign, Search } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [globalBalance, setGlobalBalance] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const users = getUsers().filter(u => u.role !== 'admin');
    setAllUsers(users);
    setGlobalBalance(users.reduce((acc, u) => acc + u.balance, 0));
  }, []);

  const formatKZ = (val: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val);

  const filteredUsers = allUsers.filter(u => u.fullName.toLowerCase().includes(searchTerm.toLowerCase()));

  // Mock Ranking logic
  const sortedByBalance = [...filteredUsers].sort((a, b) => b.balance - a.balance);

  // Global Activity Chart Data
  const chartData = [
    { name: 'Jan', value: 4000 },
    { name: 'Fev', value: 3000 },
    { name: 'Mar', value: 2000 },
    { name: 'Abr', value: 2780 },
    { name: 'Mai', value: 1890 },
    { name: 'Jun', value: 2390 },
    { name: 'Jul', value: 3490 },
  ]; // Static mock for demo purposes as getting historical global data is complex for this scope

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Painel do Administrador</h1>
        <p className="text-gray-500">Gestão global da plataforma Gestora.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                <Users size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium">Total de Usuários</p>
                <p className="text-2xl font-bold text-gray-900">{allUsers.length}</p>
            </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
                <DollarSign size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium">Saldo Global (Usuários)</p>
                <p className="text-2xl font-bold text-gray-900">{formatKZ(globalBalance)}</p>
            </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="p-3 bg-purple-100 text-purple-600 rounded-xl">
                <TrendingUp size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium">Crescimento</p>
                <p className="text-2xl font-bold text-gray-900">+15%</p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User List & Ranking */}
        <div className="lg:col-span-2 space-y-6">
            <Card title="Ranking e Gestão de Usuários">
                <div className="mb-4 relative">
                    <Search className="absolute left-3 top-3 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="Buscar usuário..." 
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                                <th className="pb-3 pl-2">Usuário</th>
                                <th className="pb-3">Saldo</th>
                                <th className="pb-3">Status</th>
                                <th className="pb-3 text-right">Ação</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {sortedByBalance.length === 0 && (
                                <tr><td colSpan={4} className="py-4 text-center text-gray-400">Nenhum usuário encontrado.</td></tr>
                            )}
                            {sortedByBalance.map(u => (
                                <tr key={u.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                                    <td className="py-3 pl-2 font-medium text-gray-900">{u.fullName}</td>
                                    <td className="py-3 font-mono text-gray-600">{formatKZ(u.balance)}</td>
                                    <td className="py-3">
                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${u.balance >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                            {u.balance >= 0 ? 'Saudável' : 'Crítico'}
                                        </span>
                                    </td>
                                    <td className="py-3 text-right">
                                        <button className="text-blue-600 hover:text-blue-800 text-xs font-semibold">Detalhes</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>

        {/* Global Stats Chart */}
        <div className="lg:col-span-1">
            <Card title="Movimentação Global">
                <FinancialBarChart data={chartData} />
                <div className="mt-4 p-4 bg-gray-50 rounded-xl text-sm text-gray-600">
                    <p>O volume de transações aumentou significativamente neste mês em comparação com o mês anterior.</p>
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};