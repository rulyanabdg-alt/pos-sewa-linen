import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';

export default function Inventory() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', price: 0, stock: 0 });
  const [editingId, setEditingId] = useState(null);

  async function load() {
    const res = await api.get('/items');
    setItems(res.data.items);
  }

  useEffect(() => { load(); }, []);

  async function saveItem(e) {
    e.preventDefault();
    if (editingId) {
      await api.put(`/items/${editingId}`, form);
    } else {
      await api.post('/items', form);
    }
    setForm({ name: '', description: '', price: 0, stock: 0 });
    setEditingId(null);
    await load();
  }

  async function editItem(item) {
    setEditingId(item.id);
    setForm({ name: item.name, description: item.description || '', price: item.price, stock: item.stock });
  }

  async function deleteItem(id) {
    if (!confirm(t('common.confirmDelete'))) return;
    await api.delete(`/items/${id}`);
    await load();
  }

  async function adjustStock(item, delta) {
    await api.post(`/items/${item.id}/adjust`, { delta });
    await load();
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.inventory')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{editingId ? t('inventory.editItem') : t('inventory.addItem')}</h2>
          <form onSubmit={saveItem} className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('inventory.name')}</label>
              <input className="border rounded w-full px-3 py-2" value={form.name} onChange={(e)=>setForm({...form, name: e.target.value})} required />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('inventory.description')}</label>
              <input className="border rounded w-full px-3 py-2" value={form.description} onChange={(e)=>setForm({...form, description: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">{t('inventory.price')}</label>
                <input type="number" step="0.01" className="border rounded w-full px-3 py-2" value={form.price} onChange={(e)=>setForm({...form, price: parseFloat(e.target.value)})} required />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">{t('inventory.stock')}</label>
                <input type="number" className="border rounded w-full px-3 py-2" value={form.stock} onChange={(e)=>setForm({...form, stock: parseInt(e.target.value||'0')})} required />
              </div>
            </div>
            <div className="flex gap-2">
              <button className="bg-blue-600 text-white px-4 py-2 rounded">{t('common.save')}</button>
              {editingId && <button type="button" className="border px-4 py-2 rounded" onClick={()=>{setEditingId(null); setForm({ name:'', description:'', price:0, stock:0});}}>{t('common.cancel')}</button>}
            </div>
          </form>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('inventory.items')}</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">ID</th>
                  <th className="py-2">{t('inventory.name')}</th>
                  <th className="py-2">{t('inventory.price')}</th>
                  <th className="py-2">{t('inventory.stock')}</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.id} className="border-b">
                    <td className="py-2 pr-2">{item.id}</td>
                    <td className="py-2 pr-2">{item.name}</td>
                    <td className="py-2 pr-2">{item.price.toFixed(2)}</td>
                    <td className="py-2 pr-2">{item.stock}</td>
                    <td className="py-2 pr-2">
                      <div className="flex gap-2">
                        <button className="text-blue-600" onClick={()=>editItem(item)}>{t('common.edit')}</button>
                        <button className="text-red-600" onClick={()=>deleteItem(item.id)}>{t('common.delete')}</button>
                        <button className="border px-2 rounded" onClick={()=>adjustStock(item, 1)}>+1</button>
                        <button className="border px-2 rounded" onClick={()=>adjustStock(item, -1)}>-1</button>
                      </div>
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