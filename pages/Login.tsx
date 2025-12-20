import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveUser, findUserByUsername } from '../services/db';
import { User } from '../types';
import { ArrowRight, User as UserIcon, Lock } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLogin) {
        const success = await login(username, password);
        if (success) {
            navigate('/dashboard');
        } else {
            setError('Credenciais inválidas. Tente novamente.');
        }
    } else {
        if (findUserByUsername(username)) {
            setError('Este usuário já está em uso.');
            return;
        }

        const newUser: User = {
            id: Math.random().toString(36).substr(2, 9),
            username,
            password,
            fullName,
            role: 'user',
            balance: 0,
            createdAt: new Date().toISOString()
        };
        saveUser(newUser);
        await login(username, password);
        navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-slate-900">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 w-full h-full bg-slate-900">
          <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/30 blur-[120px] animate-pulse"></div>
          <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/30 blur-[120px] animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="bg-white/10 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-8 lg:p-10">
            <div className="text-center mb-10">
                <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-extrabold text-3xl shadow-lg shadow-indigo-500/30 mx-auto mb-6 transform -rotate-6">G</div>
                <h1 className="text-3xl font-bold text-white mb-2">
                    {isLogin ? 'Bem-vindo!' : 'Criar Conta'}
                </h1>
                <p className="text-slate-400 font-medium">
                    {isLogin ? 'Gerencie suas finanças com clareza.' : 'Comece sua jornada financeira hoje.'}
                </p>
            </div>

            {error && (
                <div className="bg-rose-500/20 border border-rose-500/50 text-rose-200 p-4 rounded-xl text-sm mb-6 text-center font-medium backdrop-blur-sm">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                {!isLogin && (
                     <div className="group">
                        <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 ml-1">Nome Completo</label>
                        <div className="relative">
                            <UserIcon className="absolute left-4 top-3.5 text-slate-400" size={20} />
                            <input 
                                type="text" 
                                className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 border border-slate-700 rounded-xl focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white placeholder-slate-500"
                                placeholder="Seu nome"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                required={!isLogin}
                            />
                        </div>
                    </div>
                )}
                <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 ml-1">Usuário</label>
                    <div className="relative">
                         <UserIcon className="absolute left-4 top-3.5 text-slate-400" size={20} />
                        <input 
                            type="text" 
                            className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 border border-slate-700 rounded-xl focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white placeholder-slate-500"
                            placeholder="ex: joao.silva"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 ml-1">Senha</label>
                    <div className="relative">
                        <Lock className="absolute left-4 top-3.5 text-slate-400" size={20} />
                        <input 
                            type="password" 
                            className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 border border-slate-700 rounded-xl focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-white placeholder-slate-500"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 mt-6 active:scale-95"
                >
                    {isLogin ? 'Entrar na Plataforma' : 'Criar minha conta'} <ArrowRight size={20} />
                </button>
            </form>

            <div className="mt-8 text-center">
                <button 
                    onClick={() => { setIsLogin(!isLogin); setError(''); }}
                    className="text-slate-400 hover:text-white font-medium transition-colors text-sm"
                >
                    {isLogin ? (
                        <>Não tem conta? <span className="text-indigo-400 hover:underline">Cadastre-se gratuitamente</span></>
                    ) : (
                        <>Já possui conta? <span className="text-indigo-400 hover:underline">Faça Login</span></>
                    )}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};