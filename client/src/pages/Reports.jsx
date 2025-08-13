import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';
import html2pdf from 'html2pdf.js';

export default function Reports() {
  const { t } = useTranslation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [rows, setRows] = useState([]);
  const tableRef = useRef(null);

  async function load() {
    const params = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await api.get('/transactions', { params });
    setRows(res.data.transactions);
  }

  useEffect(() => { load(); }, []);

  const csvUrl = useMemo(() => {
    const url = new URL('/api/reports/transactions.csv', import.meta.env.VITE_API_URL || 'http://localhost:4000');
    if (from) url.searchParams.set('from', from);
    if (to) url.searchParams.set('to', to);
    return url.toString();
  }, [from, to]);

  function downloadPdf() {
    const opt = {
      margin: 10,
      filename: 'transactions-report.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().from(tableRef.current).set(opt).save();
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.reports')}</h1>
      <div className="bg-white p-4 rounded shadow mb-4 grid grid-cols-1 md:grid-cols-5 gap-3">
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('reports.from')}</label>
          <input type="date" className="border rounded w-full px-3 py-2" value={from} onChange={(e)=>setFrom(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-gray-700 mb-1">{t('reports.to')}</label>
          <input type="date" className="border rounded w-full px-3 py-2" value={to} onChange={(e)=>setTo(e.target.value)} />
        </div>
        <div className="flex items-end gap-2">
          <button onClick={load} className="bg-blue-600 text-white px-4 py-2 rounded">{t('common.apply')}</button>
          <a href={csvUrl} className="border px-4 py-2 rounded" target="_blank" rel="noreferrer">{t('reports.exportCsv')}</a>
          <button onClick={downloadPdf} className="border px-4 py-2 rounded">{t('reports.exportPdf')}</button>
        </div>
      </div>
      <div className="bg-white p-4 rounded shadow overflow-x-auto" ref={tableRef}>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="py-2">ID</th>
              <th className="py-2">Date</th>
              <th className="py-2">Subtotal</th>
              <th className="py-2">VAT</th>
              <th className="py-2">Delivery</th>
              <th className="py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} className="border-b">
                <td className="py-2 pr-2">{r.id}</td>
                <td className="py-2 pr-2">{new Date(r.date).toLocaleString()}</td>
                <td className="py-2 pr-2">{r.subtotal.toFixed(2)}</td>
                <td className="py-2 pr-2">{r.vat.toFixed(2)}</td>
                <td className="py-2 pr-2">{r.delivery_fee.toFixed(2)}</td>
                <td className="py-2 pr-2">{r.total.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}