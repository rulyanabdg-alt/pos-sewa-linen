import React from 'react';
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
  const { t } = useTranslation();
  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.dashboard')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded shadow">
          <div className="text-gray-500 text-sm">{t('dashboard.quickLinks')}</div>
          <ul className="mt-2 text-blue-600 text-sm list-disc list-inside">
            <li>{t('nav.inventory')}</li>
            <li>{t('nav.transactions')}</li>
            <li>{t('nav.reports')}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}