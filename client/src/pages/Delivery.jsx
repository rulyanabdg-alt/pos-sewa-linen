import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';

export default function Delivery() {
  const { t } = useTranslation();
  const [deliveries, setDeliveries] = useState([]);
  const [form, setForm] = useState({ transaction_id: '', address: '', fee: '' });

  async function load() {
    const res = await api.get('/deliveries');
    setDeliveries(res.data.deliveries);
  }

  useEffect(() => { load(); }, []);

  async function addDelivery(e) {
    e.preventDefault();
    const payload = {
      transaction_id: form.transaction_id ? parseInt(form.transaction_id) : undefined,
      address: form.address,
      fee: form.fee ? parseFloat(form.fee) : undefined,
    };
    await api.post('/deliveries', payload);
    setForm({ transaction_id: '', address: '', fee: '' });
    await load();
  }

  async function remove(id) {
    if (!confirm(t('common.confirmDelete'))) return;
    await api.delete(`/deliveries/${id}`);
    await load();
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.delivery')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('delivery.add')}</h2>
          <form onSubmit={addDelivery} className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('delivery.transactionId')}</label>
              <input className="border rounded w-full px-3 py-2" value={form.transaction_id} onChange={(e)=>setForm({...form, transaction_id: e.target.value})} placeholder="optional" />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('delivery.address')}</label>
              <textarea className="border rounded w-full px-3 py-2" value={form.address} onChange={(e)=>setForm({...form, address: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('settings.deliveryFee')}</label>
              <input type="number" step="0.01" className="border rounded w-full px-3 py-2" value={form.fee} onChange={(e)=>setForm({...form, fee: e.target.value})} placeholder="optional" />
            </div>
            <button className="bg-blue-600 text-white px-4 py-2 rounded">{t('common.save')}</button>
          </form>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('delivery.list')}</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">ID</th>
                  <th className="py-2">{t('delivery.transactionId')}</th>
                  <th className="py-2">{t('settings.deliveryFee')}</th>
                  <th className="py-2">Status</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map(d => (
                  <tr key={d.id} className="border-b">
                    <td className="py-2 pr-2">{d.id}</td>
                    <td className="py-2 pr-2">{d.transaction_id || '-'}</td>
                    <td className="py-2 pr-2">{(d.fee||0).toFixed(2)}</td>
                    <td className="py-2 pr-2">{d.status}</td>
                    <td className="py-2 pr-2">
                      <button className="text-red-600" onClick={()=>remove(d.id)}>{t('common.delete')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}