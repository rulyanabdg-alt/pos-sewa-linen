import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';
import html2pdf from 'html2pdf.js';

function formatCurrency(value) {
  return Number(value || 0).toFixed(2);
}

export default function Invoice() {
  const { t } = useTranslation();
  const [transactions, setTransactions] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [tx, setTx] = useState(null);
  const [txItems, setTxItems] = useState([]);
  const [settings, setSettings] = useState(null);
  const previewRef = useRef(null);

  async function loadTransactions() {
    const res = await api.get('/transactions');
    setTransactions(res.data.transactions);
  }

  async function loadSettings() {
    const res = await api.get('/settings');
    setSettings(res.data.settings);
  }

  useEffect(() => { loadTransactions(); loadSettings(); }, []);

  useEffect(() => {
    if (!selectedId) { setTx(null); setTxItems([]); return; }
    (async () => {
      const res = await api.get(`/transactions/${selectedId}`);
      setTx(res.data.transaction);
      setTxItems(res.data.items);
    })();
  }, [selectedId]);

  const invoiceHtml = useMemo(() => {
    if (!settings || !tx) return '';
    const template = settings.invoice_template || '';
    const rows = txItems.map(item => `
      <tr>
        <td>${item.name}</td>
        <td class=\"right\">${item.quantity}</td>
        <td class=\"right\">${formatCurrency(item.price)}</td>
        <td class=\"right\">${formatCurrency(item.price * item.quantity)}</td>
      </tr>
    `).join('');
    return template
      .replace('{{TRANSACTION_ID}}', tx.id)
      .replace('{{DATE}}', new Date(tx.date).toLocaleString())
      .replace('{{ITEM_ROWS}}', rows)
      .replace('{{SUBTOTAL}}', formatCurrency(tx.subtotal))
      .replace('{{DELIVERY_FEE}}', formatCurrency(tx.delivery_fee))
      .replace('{{VAT_PERCENT}}', settings.vat_percentage)
      .replace('{{VAT}}', formatCurrency(tx.vat))
      .replace('{{TOTAL}}', formatCurrency(tx.total));
  }, [settings, tx, txItems]);

  function downloadPdf() {
    if (!previewRef.current) return;
    const opt = {
      margin: 10,
      filename: `invoice-${tx?.id || 'preview'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().from(previewRef.current).set(opt).save();
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.invoice')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('invoice.select')}</h2>
          <select className="border rounded w-full px-3 py-2" value={selectedId} onChange={(e)=>setSelectedId(e.target.value)}>
            <option value="">{t('invoice.selectPlaceholder')}</option>
            {transactions.map(tr => (
              <option key={tr.id} value={tr.id}>#{tr.id} - {new Date(tr.date).toLocaleString()} - {formatCurrency(tr.total)}</option>
            ))}
          </select>
          <button disabled={!tx} onClick={downloadPdf} className="mt-3 bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50">{t('invoice.download')}</button>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('invoice.preview')}</h2>
          <div ref={previewRef} dangerouslySetInnerHTML={{ __html: invoiceHtml }} />
        </div>
      </div>
    </div>
  );
}