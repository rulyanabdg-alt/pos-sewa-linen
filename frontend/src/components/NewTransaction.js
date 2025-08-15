import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const NewTransaction = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    phone: '',
    address: ''
  });
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProducts(response.data.filter(p => p.stock_available > 0));
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.product_id === product.id);
    
    if (existingItem) {
      setCart(cart.map(item =>
        item.product_id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        product_name: product.name,
        sku: product.sku,
        price_per_day: product.rental_price_per_day,
        quantity: 1,
        days: 1,
        max_stock: product.stock_available
      }]);
    }
  };

  const updateCartItem = (productId, field, value) => {
    setCart(cart.map(item =>
      item.product_id === productId
        ? { ...item, [field]: parseInt(value) || 0 }
        : item
    ));
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const calculateSubtotal = () => {
    return cart.reduce((total, item) => 
      total + (item.price_per_day * item.quantity * item.days), 0
    );
  };

  const calculateTax = () => {
    return calculateSubtotal() * 0.11; // 11% VAT
  };

  const calculateTotal = () => {
    return calculateSubtotal() + deliveryFee + calculateTax();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Please add items to cart');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const transactionData = {
        items: cart.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          days: item.days
        })),
        delivery_fee: deliveryFee,
        customer_name: customerInfo.name,
        customer_phone: customerInfo.phone,
        customer_address: customerInfo.address
      };

      const response = await axios.post(`${API}/transactions`, transactionData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Navigate to transaction details or show success
      alert('Transaction created successfully!');
      navigate('/transactions');
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert(error.response?.data?.detail || 'Error creating transaction');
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">New Rental Transaction</h1>
        <p className="text-gray-600">Create a new linen rental transaction</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Selection */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Available Products</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {products.map(product => (
                <div key={product.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-800">{product.name}</h3>
                      <p className="text-sm text-gray-600">{product.description}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-blue-600">
                          {formatCurrency(product.rental_price_per_day)}/day
                        </span>
                        <span className="text-xs text-gray-500">
                          Stock: {product.stock_available}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full btn-primary text-sm py-2"
                    disabled={product.stock_available === 0}
                  >
                    Add to Cart
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Customer Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={customerInfo.name}
                  onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                  className="form-input"
                  placeholder="Enter customer name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={customerInfo.phone}
                  onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                  className="form-input"
                  placeholder="Enter phone number"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address
                </label>
                <textarea
                  value={customerInfo.address}
                  onChange={(e) => setCustomerInfo({...customerInfo, address: e.target.value})}
                  className="form-input"
                  rows="3"
                  placeholder="Enter customer address"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Cart and Summary */}
        <div className="space-y-6">
          {/* Cart */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Cart ({cart.length} items)</h2>
            
            {cart.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <span className="text-4xl block mb-2">🛒</span>
                <p>No items in cart</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map(item => (
                  <div key={item.product_id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800">{item.product_name}</h4>
                        <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                        <p className="text-sm text-blue-600">{formatCurrency(item.price_per_day)}/day</p>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product_id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        ✕
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          max={item.max_stock}
                          value={item.quantity}
                          onChange={(e) => updateCartItem(item.product_id, 'quantity', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Days</label>
                        <input
                          type="number"
                          min="1"
                          value={item.days}
                          onChange={(e) => updateCartItem(item.product_id, 'days', e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-sm"
                        />
                      </div>
                    </div>
                    
                    <div className="mt-2 text-right">
                      <span className="font-semibold text-gray-800">
                        {formatCurrency(item.price_per_day * item.quantity * item.days)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Order Summary</h2>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">{formatCurrency(calculateSubtotal())}</span>
              </div>
              
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-gray-600">Delivery Fee:</label>
                </div>
                <input
                  type="number"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(parseInt(e.target.value) || 0)}
                  className="form-input"
                  placeholder="0"
                />
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Tax (11%):</span>
                <span className="font-medium">{formatCurrency(calculateTax())}</span>
              </div>
              
              <hr />
              
              <div className="flex justify-between text-lg font-bold">
                <span>Total:</span>
                <span className="text-blue-600">{formatCurrency(calculateTotal())}</span>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading || cart.length === 0}
              className="w-full btn-primary mt-6"
            >
              {loading ? (
                <>
                  <div className="loading-spinner mr-2"></div>
                  Processing...
                </>
              ) : (
                'Create Transaction'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewTransaction;