import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAlerts, markAlertRead, deleteAlert } from '../services/db';
import { Alert } from '../types';
import { Card } from '../components/ui/Card';
import { 
  Bell, 
  Check, 
  Trash2, 
  Info, 
  AlertTriangle, 
  CheckCircle, 
  Brain,
  Target,
  Activity,
  Lightbulb
} from 'lucide-react';

export const Notifications: React.FC = () => {
  const { user, dataVersion, refreshData } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    if (user) {
      setAlerts(getAlerts(user.id));
    }
  }, [user, dataVersion]);

  const handleMarkAsRead = (id: string) => {
    markAlertRead(id);
    refreshData();
  };

  const handleDelete = (id: string) => {
    deleteAlert(id);
    refreshData();
  };

  const handleMarkAllRead = () => {
    alerts.forEach(a => {
        if (!a.read) markAlertRead(a.id);
    });
    refreshData();
  };
  
  const handleClearAll = () => {
      if (confirm('Tem certeza que deseja apagar todas as notificações?')) {
          alerts.forEach(a => deleteAlert(a.id));
          refreshData();
      }
  };

  const filteredAlerts = filter === 'all' 
    ? alerts 
    : alerts.filter(a => !a.read);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Bell className="text-indigo-600" /> Notificações
            </h1>
            <p className="text-gray-500">Histórico de alertas, insights e atividades.</p>
        </div>
        <div className="flex items-center gap-2">
            {alerts.length > 0 && (
                 <button 
                    onClick={handleClearAll}
                    className="text-sm font-medium text-red-500 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors flex items-center gap-1"
                >
                    <Trash2 size={16} /> Limpar tudo
                </button>
            )}
            {alerts.some(a => !a.read) && (
                <button 
                    onClick={handleMarkAllRead}
                    className="text-sm font-medium text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition-colors"
                >
                    Marcar todas como lidas
                </button>
            )}
        </div>
      </div>

      <div className="flex gap-2 border-b border-gray-200 mb-4">
        <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === 'all' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
            Todas
        </button>
        <button 
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === 'unread' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
            Não lidas
        </button>
      </div>

      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-200">
                <Bell size={48} className="mx-auto text-gray-200 mb-3" />
                <p className="text-gray-500 font-medium">Você não tem notificações {filter === 'unread' ? 'não lidas' : ''}.</p>
            </div>
        ) : (
            filteredAlerts.map(alert => (
                <div 
                    key={alert.id} 
                    className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
                        alert.read 
                            ? 'bg-white border-gray-100' 
                            : 'bg-indigo-50/50 border-indigo-100 shadow-sm'
                    }`}
                >
                    <div className={`mt-1 p-2 rounded-full shrink-0 ${
                        alert.type === 'success' ? 'bg-emerald-100 text-emerald-600' :
                        alert.type === 'warning' ? 'bg-amber-100 text-amber-600' :
                        alert.type === 'error' ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'
                    }`}>
                         {/* Ícone Inteligente baseado no contexto da mensagem */}
                         {alert.message.includes("Insight") ? <Brain size={20} /> :
                          alert.message.includes("Meta") || alert.type === 'success' ? <Target size={20} /> :
                          alert.type === 'error' ? <AlertTriangle size={20} /> :
                          alert.type === 'warning' ? <Activity size={20} /> :
                          <Lightbulb size={20} />}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                        <p className={`text-sm ${alert.read ? 'text-gray-700' : 'text-gray-900 font-semibold'} leading-relaxed`}>
                            {alert.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                            {new Date(alert.date).toLocaleDateString()} às {new Date(alert.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        {!alert.read && (
                            <button 
                                onClick={() => handleMarkAsRead(alert.id)}
                                className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-full transition-colors"
                                title="Marcar como lida"
                            >
                                <Check size={16} />
                            </button>
                        )}
                        <button 
                            onClick={() => handleDelete(alert.id)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                            title="Excluir"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};