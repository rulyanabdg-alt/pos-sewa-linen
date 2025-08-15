import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    {
      path: '/dashboard',
      label: 'Dashboard',
      icon: '📊',
      roles: ['admin', 'staff']
    },
    {
      path: '/transactions',
      label: 'Transactions',
      icon: '💰',
      roles: ['admin', 'staff']
    },
    {
      path: '/transactions/new',
      label: 'New Transaction',
      icon: '➕',
      roles: ['admin', 'staff']
    },
    {
      path: '/inventory',
      label: 'Inventory',
      icon: '📦',
      roles: ['admin']
    },
    {
      path: '/users',
      label: 'Users',
      icon: '👥',
      roles: ['admin']
    }
  ];

  const allowedNavItems = navItems.filter(item => 
    item.roles.includes(user?.role)
  );

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <img 
              src="/beyond-logo.png" 
              alt="Beyond Logo" 
              className="h-10 w-auto"
            />
            <div>
              <h1 className="text-lg font-bold beyond-blue">Beyond POS</h1>
              <p className="text-xs text-gray-500">Rental Management</p>
            </div>
          </div>
        </div>

        <nav className="mt-6 px-4">
          {allowedNavItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${
                location.pathname === item.path ? 'active' : ''
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">{user?.full_name}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-red-600 hover:text-red-800 text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-semibold text-gray-800">
                {navItems.find(item => item.path === location.pathname)?.label || 'Beyond POS'}
              </h1>
              <div className="text-sm text-gray-600">
                PT. Adhikara Bangun Abadi
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;