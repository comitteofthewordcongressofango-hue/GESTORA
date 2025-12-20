import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTransactions } from '../services/db';
import { Transaction } from '../types';
import { Card } from '../components/ui/Card';
import { FinancialBarChart, FinancialDoughnutChart } from '../components/Charts';
import { TrendingDown, TrendingUp, Minus, Download, Sparkles, BrainCircuit, Calendar } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const Reports: React.FC = () => {
  const { user, dataVersion } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState<'day' | 'week' | 'month' | 'year'>('month');

  useEffect(() => {
    if (user) {
      setTransactions(getTransactions(user.id));
    }
  }, [user, dataVersion]);

  // Helper para nomes dinâmicos
  const getPeriodLabel = (f: typeof filter) => {
      const now = new Date();
      if (f === 'day') return `Hoje, ${now.toLocaleDateString('pt-AO')}`;
      if (f === 'week') return 'Esta Semana';
      if (f === 'month') return now.toLocaleDateString('pt-AO', { month: 'long', year: 'numeric' }); // ex: Outubro 2023
      if (f === 'year') return `Ano de ${now.getFullYear()}`;
      return '';
  };

  const currentPeriodLabel = useMemo(() => getPeriodLabel(filter), [filter]);

  // --- Filter Logic & Comparison ---
  const { filteredTxs, comparisonText, trend } = useMemo(() => {
    const now = new Date();
    // Normalize "now" to midnight for consistent comparisons
    now.setHours(0,0,0,0);

    let currentPeriodTxs: Transaction[] = [];
    let previousPeriodTxs: Transaction[] = [];
    
    // 1. Filter Current Period
    currentPeriodTxs = transactions.filter(t => {
        const d = new Date(t.date);
        const dZero = new Date(d); 
        dZero.setHours(0,0,0,0);
        
        if (filter === 'day') {
            return dZero.getTime() === now.getTime();
        } else if (filter === 'week') {
            const diffTime = Math.abs(now.getTime() - dZero.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            return diffDays <= 7;
        } else if (filter === 'month') {
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        } else {
            return d.getFullYear() === now.getFullYear();
        }
    });

    // 2. Filter Previous Period (for Comparison)
    const prevDate = new Date(now);
    if (filter === 'day') prevDate.setDate(prevDate.getDate() - 1);
    else if (filter === 'week') prevDate.setDate(prevDate.getDate() - 7);
    else if (filter === 'month') prevDate.setMonth(prevDate.getMonth() - 1);
    else if (filter === 'year') prevDate.setFullYear(prevDate.getFullYear() - 1);

    previousPeriodTxs = transactions.filter(t => {
        const d = new Date(t.date);
        const dZero = new Date(d);
        dZero.setHours(0,0,0,0);

        if (filter === 'day') {
            return dZero.getTime() === prevDate.getTime();
        } else if (filter === 'week') {
            const diffTime = now.getTime() - dZero.getTime();
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            return diffDays > 7 && diffDays <= 14;
        } else if (filter === 'month') {
            return d.getMonth() === prevDate.getMonth() && d.getFullYear() === prevDate.getFullYear();
        } else {
            return d.getFullYear() === prevDate.getFullYear();
        }
    });

    // 3. Calculate Expense Totals
    const currentExpenses = currentPeriodTxs.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const prevExpenses = previousPeriodTxs.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

    // 4. Determine Trend
    let comparisonText = "";
    let trend: 'up' | 'down' | 'neutral' = 'neutral';

    if (prevExpenses === 0) {
        if (currentExpenses > 0) {
            trend = 'up';
            comparisonText = "Você teve gastos neste período, mas nenhum no anterior.";
        } else {
            comparisonText = "Sem gastos registrados em ambos os períodos.";
        }
    } else {
        const diff = currentExpenses - prevExpenses;
        const percent = Math.abs((diff / prevExpenses) * 100).toFixed(0);
        
        if (diff > 0) {
            trend = 'up'; // Spent more (Bad)
            comparisonText = `Gastos ${percent}% MAIORES que no período anterior.`;
        } else if (diff < 0) {
            trend = 'down'; // Spent less (Good)
            comparisonText = `Ótimo! Gastos ${percent}% MENORES que no período anterior.`;
        } else {
            comparisonText = "Seus gastos estão estáveis.";
        }
    }

    return { filteredTxs: currentPeriodTxs, comparisonText, trend };

  }, [transactions, filter]);

  // --- Predictive Analysis Logic (Linear Regression Simulation) ---
  const prediction = useMemo(() => {
      // Calculate average daily spending over the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const recentExpenses = transactions.filter(t => 
          t.type === 'expense' && new Date(t.date) >= thirtyDaysAgo
      );
      
      const totalRecent = recentExpenses.reduce((acc, t) => acc + t.amount, 0);
      const dailyAvg = totalRecent / 30;
      
      // Predict next 30 days
      const predictedNextMonth = dailyAvg * 30;
      
      return {
          dailyAvg,
          predictedNextMonth,
          status: predictedNextMonth > (user?.balance || 0) ? 'danger' : 'safe'
      };
  }, [transactions, user]);

  const expenseTxs = filteredTxs.filter(t => t.type === 'expense');
  const incomeTxs = filteredTxs.filter(t => t.type === 'income');

  const totalExpense = expenseTxs.reduce((acc, t) => acc + t.amount, 0);
  const totalIncome = incomeTxs.reduce((acc, t) => acc + t.amount, 0);

  // --- Chart Data Logic (Smart Grouping) ---
  const chartDataMap: Record<string, number> = {};
  
  filteredTxs.forEach(t => {
      let key = "";
      const d = new Date(t.date);

      if (filter === 'day') {
           key = t.category;
      } else if (filter === 'year') {
           const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
           key = months[d.getMonth()].substring(0, 3);
      } else {
           key = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      }

      if (!chartDataMap[key]) chartDataMap[key] = 0;
      if (t.type === 'income') chartDataMap[key] += t.amount;
      else chartDataMap[key] -= t.amount;
  });
  
  let chartKeys = Object.keys(chartDataMap);
  if (filter === 'week' || filter === 'month') {
      chartKeys.sort((a, b) => {
          const [dayA, monthA] = a.split('/').map(Number);
          const [dayB, monthB] = b.split('/').map(Number);
          return (monthA - monthB) || (dayA - dayB);
      });
  }

  const chartData = chartKeys.map(k => ({ name: k, value: chartDataMap[k] }));

  const pieData = [
      { name: 'Entradas', value: totalIncome, color: '#10b981' }, 
      { name: 'Saídas', value: totalExpense, color: '#ef4444' }
  ];

  const formatCurrency = (val: number) => new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(val);

  const handleExportPDF = () => {
    if (!user) return;
    
    const doc = new jsPDF();
    const now = new Date();
    const dateTimeStr = now.toLocaleDateString('pt-AO', { 
        day: '2-digit', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
    
    // --- Professional Header ---
    doc.setFillColor(67, 56, 202); // Indigo 700
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('GESTORA', 14, 20);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Relatório Financeiro Analítico', 14, 28);
    
    doc.text(`Gerado em: ${dateTimeStr}`, 200, 20, { align: 'right' });
    doc.text(`Cliente: ${user.fullName.toUpperCase()}`, 200, 28, { align: 'right' });

    // --- Summary Section ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text(`Período: ${currentPeriodLabel.toUpperCase()}`, 14, 50);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 55, 182, 25, 3, 3, 'FD');

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text('Total Entradas', 20, 62);
    doc.text('Total Saídas', 80, 62);
    doc.text('Resultado Líquido', 140, 62);

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 163, 74); 
    doc.text(formatCurrency(totalIncome), 20, 70);
    
    doc.setTextColor(220, 38, 38); 
    doc.text(formatCurrency(totalExpense), 80, 70);

    const netResult = totalIncome - totalExpense;
    doc.setTextColor(netResult >= 0 ? 22 : 220, netResult >= 0 ? 163 : 38, netResult >= 0 ? 74 : 38);
    doc.text(formatCurrency(netResult), 140, 70);

    // --- Table ---
    const tableData = filteredTxs.map(t => [
        new Date(t.date).toLocaleDateString() + ' ' + new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
        t.description,
        t.category,
        t.type === 'income' ? 'C' : 'D',
        formatCurrency(t.amount)
    ]);

    autoTable(doc, {
        startY: 90,
        head: [['Data/Hora', 'Descrição', 'Categoria', 'Tipo', 'Valor']],
        body: tableData,
        headStyles: { fillColor: [67, 56, 202], textColor: 255, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [243, 244, 246] },
        columnStyles: {
            4: { halign: 'right', fontStyle: 'bold' }
        },
        styles: { fontSize: 9, cellPadding: 3 },
    });

    const pageCount = doc.internal.pages.length - 1;
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Documento processado eletronicamente pelo sistema Gestora. Página 1 de ${pageCount}`, 105, 290, { align: 'center' });

    doc.save(`Gestora_Relatorio_${filter}.pdf`);
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                Relatórios <span className="text-gray-400 font-light">|</span> <span className="text-indigo-600 capitalize">{currentPeriodLabel}</span>
            </h1>
            <p className="text-gray-500">Análise detalhada do período selecionado.</p>
        </div>
        <div className="flex items-center gap-3">
            <button 
                onClick={handleExportPDF}
                className="bg-slate-900 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
                <Download size={16} /> PDF Oficial
            </button>
            <div className="flex bg-white rounded-xl p-1 border border-gray-200 shadow-sm">
                <button onClick={() => setFilter('day')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === 'day' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}>Hoje</button>
                <button onClick={() => setFilter('week')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === 'week' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}>Semana</button>
                <button onClick={() => setFilter('month')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === 'month' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}>Mês</button>
                <button onClick={() => setFilter('year')} className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === 'year' ? 'bg-indigo-50 text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}>Ano</button>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Comparative Analysis Card */}
          <div className={`lg:col-span-2 p-5 rounded-2xl border flex items-start gap-4 ${
              trend === 'down' ? 'bg-emerald-50/50 border-emerald-100' : 
              trend === 'up' ? 'bg-rose-50/50 border-rose-100' : 'bg-gray-50 border-gray-100'
          }`}>
              <div className={`p-3 rounded-xl shadow-sm ${
                  trend === 'down' ? 'bg-white text-emerald-600' : 
                  trend === 'up' ? 'bg-white text-rose-600' : 'bg-white text-gray-500'
              }`}>
                  {trend === 'down' ? <TrendingDown size={24} /> : 
                  trend === 'up' ? <TrendingUp size={24} /> : <Minus size={24} />}
              </div>
              <div>
                  <h3 className={`font-bold text-lg ${
                      trend === 'down' ? 'text-emerald-900' : 
                      trend === 'up' ? 'text-rose-900' : 'text-gray-900'
                  }`}>
                      Comparativo com Período Anterior
                  </h3>
                  <p className="text-sm text-gray-600 mt-1 leading-relaxed">{comparisonText}</p>
              </div>
          </div>

          {/* AI Prediction Card (New Tech) */}
          <div className="lg:col-span-1 bg-gradient-to-br from-violet-600 to-indigo-700 rounded-2xl p-5 text-white relative overflow-hidden shadow-xl shadow-indigo-200">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3 text-indigo-100">
                        <BrainCircuit size={20} />
                        <span className="text-xs font-bold uppercase tracking-wider">IA Preditiva</span>
                    </div>
                    <p className="text-indigo-100 text-sm mb-1">Previsão de gastos (+30 dias)</p>
                    <h3 className="text-2xl font-bold mb-3">{formatCurrency(prediction.predictedNextMonth)}</h3>
                    
                    <div className={`text-xs inline-flex items-center gap-1 px-2 py-1 rounded bg-white/20 backdrop-blur-md ${prediction.status === 'safe' ? 'text-emerald-200' : 'text-rose-200'}`}>
                        {prediction.status === 'safe' ? <Sparkles size={12} /> : <TrendingUp size={12} />}
                        {prediction.status === 'safe' ? 'Dentro da média' : 'Risco de alta'}
                    </div>
                </div>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={`Evolução (${currentPeriodLabel})`}>
             {chartData.length > 0 ? <FinancialBarChart data={chartData} /> : <p className="text-center py-10 text-gray-400">Sem dados para gráfico.</p>}
        </Card>
        <Card title="Entradas vs Saídas">
             <div className="flex justify-center">
                 {totalIncome === 0 && totalExpense === 0 ? 
                    <p className="text-center py-10 text-gray-400">Sem dados para gráfico.</p> :
                    <FinancialDoughnutChart data={pieData} />
                 }
             </div>
        </Card>
      </div>

      <Card title="Extrato Detalhado">
        <div className="overflow-x-auto">
             <table className="w-full text-left text-sm">
                <thead>
                    <tr className="border-b border-gray-100 text-gray-500">
                        <th className="py-3 px-2">Data e Hora</th>
                        <th className="py-3">Descrição</th>
                        <th className="py-3">Categoria</th>
                        <th className="py-3 text-right">Valor</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredTxs.length === 0 ? (
                        <tr><td colSpan={4} className="py-8 text-center text-gray-400">Sem dados neste período.</td></tr>
                    ) : (
                        filteredTxs.map(tx => (
                            <tr key={tx.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 transition-colors">
                                <td className="py-3 px-2 text-gray-500">
                                    <div className="font-medium text-gray-900">{new Date(tx.date).toLocaleDateString()}</div>
                                    <div className="text-xs">{new Date(tx.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                                </td>
                                <td className="py-3 font-medium text-gray-800">{tx.description}</td>
                                <td className="py-3 text-gray-500">
                                    <span className="bg-gray-100 px-2.5 py-1 rounded-lg text-xs font-medium">{tx.category}</span>
                                </td>
                                <td className={`py-3 text-right font-bold ${tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
             </table>
        </div>
      </Card>
    </div>
  );
};