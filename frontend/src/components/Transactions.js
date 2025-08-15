import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/transactions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTransactions(response.data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const viewInvoice = (transaction) => {
    setSelectedTransaction(transaction);
    setShowInvoice(true);
  };

  const printInvoice = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner text-xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Transactions</h1>
          <p className="text-gray-600">View and manage rental transactions</p>
        </div>
        <a href="/transactions/new" className="btn-primary">
          ➕ New Transaction
        </a>
      </div>

      {/* Transactions Table */}
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Transaction #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm font-medium text-blue-600">
                      {transaction.transaction_number}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {transaction.customer_name || 'Walk-in Customer'}
                      </div>
                      {transaction.customer_phone && (
                        <div className="text-sm text-gray-500">{transaction.customer_phone}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {format(new Date(transaction.created_at), 'dd/MM/yyyy HH:mm')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {transaction.items.length} item(s)
                    </div>
                    <div className="text-sm text-gray-500">
                      {transaction.items.slice(0, 2).map(item => item.sku).join(', ')}
                      {transaction.items.length > 2 && '...'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(transaction.total_amount)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-semibold bg-green-100 text-green-800 rounded-full">
                      {transaction.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => viewInvoice(transaction)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      View Invoice
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {transactions.length === 0 && (
          <div className="text-center py-12">
            <span className="text-4xl block mb-4">📄</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-500 mb-4">Start creating rental transactions to see them here</p>
            <a href="/transactions/new" className="btn-primary">
              Create First Transaction
            </a>
          </div>
        )}
      </div>

      {/* Invoice Modal */}
      {showInvoice && selectedTransaction && (
        <div className="modal-overlay">
          <div className="modal-content max-w-4xl">
            <div className="flex justify-between items-center mb-6 no-print">
              <h2 className="text-xl font-bold text-gray-800">Proforma Invoice</h2>
              <div className="space-x-2">
                <button onClick={printInvoice} className="btn-primary">
                  Print Invoice
                </button>
                <button onClick={() => setShowInvoice(false)} className="btn-secondary">
                  Close
                </button>
              </div>
            </div>

            {/* Invoice Content */}
            <div className="invoice-content bg-white p-8 border border-gray-200 rounded-lg">
              {/* Header */}
              <div className="flex justify-between items-start mb-8">
                <div>
                  <img src="/beyond-logo.png" alt="Beyond Logo" className="h-16 w-auto mb-4" />
                  <h1 className="text-2xl font-bold text-gray-800 mb-2">PROFORMA INVOICE</h1>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-blue-600 mb-2">
                    {selectedTransaction.transaction_number}
                  </div>
                  <div className="text-sm text-gray-600">
                    Date: {format(new Date(selectedTransaction.created_at), 'dd/MM/yyyy')}
                  </div>
                </div>
              </div>

              {/* Company & Customer Info */}
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">From:</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-medium">PT. Adhikara Bangun Abadi</p>
                    <p>Jl. Raya Narogong KM 11 Bantar Gebang</p>
                    <p>Bekasi 17151 Indonesia</p>
                    <p>Phone: 021 82622916</p>
                    <p>Mobile: 0857 9313 6896</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800 mb-2">To:</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="font-medium">
                      {selectedTransaction.customer_name || 'Walk-in Customer'}
                    </p>
                    {selectedTransaction.customer_phone && (
                      <p>Phone: {selectedTransaction.customer_phone}</p>
                    )}
                    {selectedTransaction.customer_address && (
                      <p>{selectedTransaction.customer_address}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="mb-8">
                <table className="w-full border border-gray-300">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium">Item</th>
                      <th className="border border-gray-300 px-4 py-2 text-left text-sm font-medium">SKU</th>
                      <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Qty</th>
                      <th className="border border-gray-300 px-4 py-2 text-center text-sm font-medium">Days</th>
                      <th className="border border-gray-300 px-4 py-2 text-right text-sm font-medium">Rate/Day</th>
                      <th className="border border-gray-300 px-4 py-2 text-right text-sm font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedTransaction.items.map((item, index) => (
                      <tr key={index}>
                        <td className="border border-gray-300 px-4 py-2 text-sm">{item.product_name}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm">{item.sku}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm text-center">{item.quantity}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm text-center">{item.days}</td>
                        <td className="border border-gray-300 px-4 py-2 text-sm text-right">
                          {formatCurrency(item.price_per_day)}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-sm text-right">
                          {formatCurrency(item.total_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm">Subtotal:</span>
                    <span className="text-sm font-medium">{formatCurrency(selectedTransaction.subtotal)}</span>
                  </div>
                  {selectedTransaction.delivery_fee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm">Delivery Fee:</span>
                      <span className="text-sm font-medium">{formatCurrency(selectedTransaction.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-sm">Tax (11%):</span>
                    <span className="text-sm font-medium">{formatCurrency(selectedTransaction.tax_amount)}</span>
                  </div>
                  <hr />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span className="text-blue-600">{formatCurrency(selectedTransaction.total_amount)}</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-600">
                <p>Thank you for your business!</p>
                <p className="mt-2">This is a computer-generated invoice and does not require a signature.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;