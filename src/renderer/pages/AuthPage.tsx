import React, { useState } from 'react';
import type { AuthUser } from '../types';

interface AuthPageProps {
  onLogin: (user: AuthUser) => void | Promise<void>;
  onGuest: () => void | Promise<void>;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin, onGuest }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = isRegister 
        ? await window.api.register({ email, password })
        : await window.api.login({ email, password });

      if (result.success && result.user) {
        onLogin(result.user);
      } else {
        setError(result.error || 'Ошибка авторизации');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить запрос');
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setGuestLoading(true);
    try {
      await onGuest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти как гость');
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-[#14161a] text-white font-sans">
      <div className="w-[400px] p-8 rounded-lg border border-[#2a2e37]" style={{ background: '#1a1d23' }}>
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded border-2 border-[#ff9d1c] mb-4">
            <div className="w-4 h-4 rounded-full bg-[#ff9d1c]" />
          </div>
          <h1 className="text-2xl font-bold">Фокус</h1>
          <p className="text-sm text-gray-400 mt-2">
            {isRegister ? 'Создайте новый аккаунт' : 'Войдите в свой аккаунт'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-500/10 border border-red-500/50 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 rounded bg-[#14161a] border border-[#2a2e37] focus:border-[#ff9d1c] outline-none transition-colors"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Пароль</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 rounded bg-[#14161a] border border-[#2a2e37] focus:border-[#ff9d1c] outline-none transition-colors"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading || guestLoading}
            className="w-full py-3 mt-4 rounded font-bold text-black transition-opacity disabled:opacity-50"
            style={{ background: '#ff9d1c' }}
          >
            {loading ? 'Загрузка...' : (isRegister ? 'Зарегистрироваться' : 'Войти')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            disabled={loading || guestLoading}
            onClick={() => { setIsRegister(!isRegister); setError(''); }}
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            {isRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Создать'}
          </button>
          <div className="mt-4">
            <button
              type="button"
              onClick={handleGuest}
              disabled={loading || guestLoading}
              className="text-sm text-[#ff9d1c] hover:text-white transition-colors disabled:opacity-50"
            >
              {guestLoading ? 'Загрузка...' : 'Продолжить без регистрации'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};