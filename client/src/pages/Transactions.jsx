import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';

export default function Transactions() {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState({ vat_percentage: 11, delivery_fee: 0 });
  const [cart, setCart] = useState([]); // {item, quantity}
  const [creating, setCreating] = useState(false);
  const [lastTx, setLastTx] = useState(null);

  async function load() {
    const [itemsRes, settingsRes] = await Promise.all([
      api.get('/items'),
      api.get('/settings')
    ]);
    setItems(itemsRes.data.items);
    setSettings(settingsRes.data.settings || { vat_percentage: 11, delivery_fee: 0 });
  }

  useEffect(() => { load(); }, []);

  function addToCart(item) {
    setCart(prev => {
      const existing = prev.find(ci => ci.item.id === item.id);
      if (existing) return prev.map(ci => ci.item.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci);
      return [...prev, { item, quantity: 1 }];
    });
  }

  function updateQty(itemId, qty) {
    setCart(prev => prev.map(ci => ci.item.id === itemId ? { ...ci, quantity: qty } : ci));
  }

  function removeFromCart(itemId) {
    setCart(prev => prev.filter(ci => ci.item.id !== itemId));
  }

  const subtotal = useMemo(() => cart.reduce((s, ci) => s + ci.item.price * ci.quantity, 0), [cart]);
  const vat = useMemo(() => ((settings.vat_percentage || 11) / 100) * (subtotal + (settings.delivery_fee || 0)), [subtotal, settings]);
  const total = useMemo(() => subtotal + (settings.delivery_fee || 0) + vat, [subtotal, settings, vat]);

  async function createTransaction() {
    if (cart.length === 0) return;
    setCreating(true);
    try {
      const payload = {
        items: cart.map(ci => ({ item_id: ci.item.id, quantity: ci.quantity })),
        delivery_fee: settings.delivery_fee,
      };
      const res = await api.post('/transactions', payload);
      setLastTx(res.data);
      setCart([]);
      alert(t('transactions.created'));
    } catch (e) {
      alert(t('common.error'));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.transactions')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('transactions.items')}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {items.map(it => (
              <button key={it.id} onClick={()=>addToCart(it)} className="border rounded p-3 hover:bg-gray-50 text-left">
                <div className="font-medium">{it.name}</div>
                <div className="text-sm text-gray-600">{it.price.toFixed(2)}</div>
                <div className="text-xs text-gray-500">{t('inventory.stock')}: {it.stock}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('transactions.cart')}</h2>
          {cart.length === 0 ? (
            <div className="text-sm text-gray-600">{t('transactions.empty')}</div>
          ) : (
            <div className="space-y-2">
              {cart.map(ci => (
                <div key={ci.item.id} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <div className="font-medium">{ci.item.name}</div>
                    <div className="text-xs text-gray-500">{ci.item.price.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" min="1" className="border rounded w-20 px-2 py-1" value={ci.quantity} onChange={(e)=>updateQty(ci.item.id, parseInt(e.target.value||'1'))} />
                    <button className="text-red-600" onClick={()=>removeFromCart(ci.item.id)}>{t('common.remove')}</button>
                  </div>
                </div>
              ))}
              <div className="text-sm">
                <div className="flex justify-between"><span>{t('transactions.subtotal')}</span><span>{subtotal.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>{t('settings.deliveryFee')}</span><span>{(settings.delivery_fee||0).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>{t('transactions.vat', { percent: settings.vat_percentage||11 })}</span><span>{vat.toFixed(2)}</span></div>
                <div className="flex justify-between font-semibold"><span>{t('transactions.total')}</span><span>{total.toFixed(2)}</span></div>
              </div>
              <button disabled={creating} onClick={createTransaction} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">{t('transactions.create')}</button>
              {lastTx && (
                <div className="text-xs text-gray-600">{t('transactions.createdId', { id: lastTx.id })}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}