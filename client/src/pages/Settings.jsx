import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';
import { setLanguage } from '../i18n';

export default function Settings() {
  const { t, i18n } = useTranslation();
  const [settings, setSettings] = useState({ vat_percentage: 11, delivery_fee: 0, default_language: 'en', invoice_template: '' });
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await api.get('/settings');
    setSettings(res.data.settings || settings);
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setSaving(true);
    try {
      await api.put('/settings', settings);
      if (!localStorage.getItem('lang')) {
        setLanguage(settings.default_language || 'en');
      }
      alert(t('common.saved'));
    } finally {
      setSaving(false);
    }
  }

  const previewHtml = useMemo(() => settings.invoice_template || '', [settings.invoice_template]);

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.settings')}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow space-y-3">
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('settings.vat')}</label>
            <input type="number" step="0.01" className="border rounded w-full px-3 py-2" value={settings.vat_percentage} onChange={(e)=>setSettings({...settings, vat_percentage: parseFloat(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('settings.deliveryFee')}</label>
            <input type="number" step="0.01" className="border rounded w-full px-3 py-2" value={settings.delivery_fee} onChange={(e)=>setSettings({...settings, delivery_fee: parseFloat(e.target.value)})} />
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-1">{t('settings.defaultLanguage')}</label>
            <select className="border rounded w-full px-3 py-2" value={settings.default_language} onChange={(e)=>setSettings({...settings, default_language: e.target.value})}>
              <option value="en">English</option>
              <option value="id">Indonesia</option>
            </select>
            <div className="text-xs text-gray-500 mt-1">{t('settings.langNote')}</div>
          </div>
          <button disabled={saving} onClick={save} className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50">{t('common.save')}</button>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-2">{t('settings.invoiceTemplate')}</h2>
          <textarea className="border rounded w-full px-3 py-2 h-60 font-mono text-xs" value={settings.invoice_template} onChange={(e)=>setSettings({...settings, invoice_template: e.target.value})} />
          <div className="mt-3 border-t pt-3">
            <div className="text-sm text-gray-600 mb-2">{t('settings.templatePreview')}</div>
            <div className="p-3 border rounded" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        </div>
      </div>
    </div>
  );
}