import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useTranslation } from 'react-i18next';

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      navigate('/');
    } catch (e) {
      setError(t('auth.invalid'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center justify-center h-[calc(100vh-56px)]">
      <form onSubmit={onSubmit} className="bg-white p-6 rounded shadow w-full max-w-sm">
        <h1 className="text-xl font-semibold mb-4">{t('auth.login')}</h1>
        {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
        <label className="block text-sm text-gray-700 mb-1">{t('auth.username')}</label>
        <input className="border rounded w-full px-3 py-2 mb-3" value={username} onChange={(e)=>setUsername(e.target.value)} required />
        <label className="block text-sm text-gray-700 mb-1">{t('auth.password')}</label>
        <input type="password" className="border rounded w-full px-3 py-2 mb-4" value={password} onChange={(e)=>setPassword(e.target.value)} required />
        <button disabled={loading} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">{t('auth.login')}</button>
      </form>
    </div>
  );
}