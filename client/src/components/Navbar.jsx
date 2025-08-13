import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '../i18n';
import { useAuth } from '../auth.jsx';

export default function Navbar() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();

  return (
    <nav className="bg-white shadow sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14 items-center">
          <div className="flex items-center gap-4">
            <Link to="/" className="font-semibold text-lg">POS</Link>
            {user && (
              <div className="hidden md:flex items-center gap-3 text-sm">
                <NavLink to="/" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.dashboard')}</NavLink>
                <NavLink to="/inventory" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.inventory')}</NavLink>
                <NavLink to="/transactions" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.transactions')}</NavLink>
                <NavLink to="/delivery" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.delivery')}</NavLink>
                <NavLink to="/invoice" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.invoice')}</NavLink>
                <NavLink to="/reports" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.reports')}</NavLink>
                {user.role === 'admin' && (
                  <>
                    <NavLink to="/settings" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.settings')}</NavLink>
                    <NavLink to="/users" className={({isActive})=>isActive? 'text-blue-600' : 'text-gray-700'}>{t('nav.users')}</NavLink>
                  </>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <select
              className="border rounded px-2 py-1"
              value={i18n.language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en">EN</option>
              <option value="id">ID</option>
            </select>
            {user ? (
              <>
                <span className="text-gray-700">{user.username} ({user.role})</span>
                <button onClick={logout} className="text-red-600 hover:underline">{t('auth.logout')}</button>
              </>
            ) : (
              <NavLink to="/login" className="text-blue-600">{t('auth.login')}</NavLink>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}