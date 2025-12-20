import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { saveUser, getTransactions } from '../services/db';
import { Card } from '../components/ui/Card';
import { User as UserIcon, Save, Download, Key, Camera, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const Settings: React.FC = () => {
  const { user, refreshData } = useAuth();
  
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // Password Change State
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setUsername(user.username);
      setPhotoUrl(user.photoUrl);
    }
  }, [user]);

  const showMessage = (type: 'success' | 'error', text: string) => {
      setMessage({ type, text });
      setTimeout(() => setMessage(null), 3000);
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!fullName.trim() || !username.trim()) {
        showMessage('error', 'Todos os campos são obrigatórios.');
        return;
    }

    const updatedUser = { ...user, fullName, username, photoUrl };
    saveUser(updatedUser);
    
    refreshData();
    showMessage('success', 'Perfil atualizado com sucesso!');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 500 * 1024) { 
              showMessage('error', 'A imagem deve ter no máximo 500KB.');
              return;
          }
          const reader = new FileReader();
          reader.onloadend = () => {
              setPhotoUrl(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
      e.preventDefault();
      if (!user) return;
      
      if (newPassword.length < 6) {
          alert('A senha deve ter pelo menos 6 caracteres.');
          return;
      }
      
      if (newPassword !== confirmPassword) {
          alert('As senhas não coincidem.');
          return;
      }

      const updatedUser = { ...user, password: newPassword };
      saveUser(updatedUser);
      
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
      showMessage('success', 'Senha alterada com sucesso!');
  };

  const handleExportPDF = () => {
      if (!user) return;
      
      const doc = new jsPDF();
      const transactions = getTransactions(user.id);
      const now = new Date();
      
      // Timestamp formatado
      const dateTimeStr = now.toLocaleDateString('pt-AO', { 
          day: '2-digit', month: 'long', year: 'numeric',
          hour: '2-digit', minute: '2-digit'
      });

      // --- Header ---
      doc.setFillColor(30, 41, 59); // Slate 800
      doc.rect(0, 0, 210, 35, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.text('GESTORA', 14, 18);
      doc.setFontSize(10);
      doc.setTextColor(200, 200, 200);
      doc.text('Extrato Geral de Conta', 14, 25);

      // Info Block
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.text(`Cliente: ${user.fullName}`, 14, 45);
      doc.text(`Gerado em: ${dateTimeStr}`, 14, 50);
      
      const balance = new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(user.balance);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`Saldo Atual: ${balance}`, 14, 60);

      // Table
      const tableData = transactions.map(t => [
          new Date(t.date).toLocaleDateString() + ' ' + new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          t.description,
          t.category,
          t.type === 'income' ? 'Entrada' : 'Saída',
          new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA' }).format(t.amount)
      ]);

      autoTable(doc, {
          startY: 70,
          head: [['Data/Hora', 'Descrição', 'Categoria', 'Tipo', 'Valor']],
          body: tableData,
          headStyles: { fillColor: [30, 41, 59] }, 
          alternateRowStyles: { fillColor: [241, 245, 249] },
          styles: { fontSize: 8 },
      });

      // Footer
      const pageCount = doc.internal.pages.length - 1;
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`Gestora Finance App - Página 1 de ${pageCount}`, 105, 290, { align: 'center' });

      doc.save(`Extrato_Completo_${user.username}_${now.getTime()}.pdf`);
  };

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
        <p className="text-gray-500">Gerencie sua conta e preferências.</p>
      </div>

      {message && (
          <div className={`p-4 rounded-xl text-sm font-medium animate-fade-in ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
              {message.text}
          </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="md:col-span-2">
              <Card title="Perfil do Usuário">
                  <form onSubmit={handleUpdateProfile} className="space-y-5 mt-2">
                      <div className="flex items-center gap-4 mb-6">
                          <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                              {photoUrl ? (
                                  <img 
                                      src={photoUrl} 
                                      alt="Avatar" 
                                      className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg group-hover:opacity-75 transition-opacity"
                                  />
                              ) : (
                                  <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center text-3xl font-bold text-indigo-600 border-4 border-white shadow-lg group-hover:bg-slate-200 transition-colors">
                                      {user.fullName.charAt(0)}
                                  </div>
                              )}
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Camera className="text-slate-800 bg-white/80 p-1 rounded-full" size={24} />
                              </div>
                              <input 
                                  type="file" 
                                  ref={fileInputRef} 
                                  className="hidden" 
                                  accept="image/*"
                                  onChange={handlePhotoChange}
                              />
                          </div>
                          <div>
                              <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Sua Conta</p>
                              <p className="font-medium text-gray-900">Clique na foto para alterar</p>
                          </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
                              <div className="relative">
                                  <UserIcon className="absolute left-3 top-3 text-gray-400" size={18} />
                                  <input 
                                    type="text" 
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50"
                                    value={fullName}
                                    onChange={e => setFullName(e.target.value)}
                                  />
                              </div>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Nome de Usuário (Login)</label>
                              {/* Readonly username to simulate security */}
                              <div className="relative">
                                  <div className="absolute left-3 top-3 text-gray-400"><UserIcon size={18}/></div>
                                  <input 
                                    type="text" 
                                    className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl bg-gray-100 text-gray-500 cursor-not-allowed"
                                    value={username}
                                    readOnly
                                    title="O nome de usuário não pode ser alterado."
                                  />
                              </div>
                          </div>
                      </div>

                      <div className="pt-2">
                          <button 
                            type="submit"
                            className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                          >
                              <Save size={18} />
                              Salvar Alterações
                          </button>
                      </div>
                  </form>
              </Card>
          </div>

          {/* Side Options */}
          <div className="space-y-6">
              <Card title="Segurança">
                  <div className="text-center py-6">
                      <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-3 text-indigo-600">
                          <Key size={24} />
                      </div>
                      <p className="text-sm text-gray-500 mb-4">Mantenha sua conta segura.</p>
                      <button 
                        onClick={() => setShowPasswordModal(true)}
                        className="text-indigo-600 text-sm font-bold hover:underline bg-indigo-50 px-4 py-2 rounded-lg"
                      >
                          Alterar Senha
                      </button>
                  </div>
              </Card>

              <Card title="Relatório Geral">
                   <div className="space-y-4">
                       <p className="text-sm text-gray-500">Baixe um extrato completo de todas as suas atividades em PDF.</p>
                       <button 
                        onClick={handleExportPDF}
                        className="w-full border border-gray-200 text-gray-700 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors"
                       >
                           <Download size={18} />
                           Baixar PDF
                       </button>
                   </div>
              </Card>
          </div>
      </div>

      {/* Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-fade-in">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800">Alterar Senha</h3>
                    <button onClick={() => setShowPasswordModal(false)}><X className="text-gray-400" /></button>
                </div>
                <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nova Senha</label>
                        <input 
                            type="password" 
                            required 
                            minLength={6}
                            className="input-field w-full border p-3 rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-500"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Senha</label>
                        <input 
                            type="password" 
                            required 
                            minLength={6}
                            className="input-field w-full border p-3 rounded-xl bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-500"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200">
                        Confirmar
                    </button>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};