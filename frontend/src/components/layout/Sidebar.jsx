import React, { useState } from 'react';
import { useAuth } from '../../context/useAuth';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Receipt, Package, BarChart3, Settings, LogOut } from 'lucide-react';

const Sidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [showLogoutModal, setShowLogoutModal] = useState(false);

    const menuItems = [
        { name: 'Dashboard', path: '/', icon: <LayoutDashboard size={20}/> },
        { name: 'Billing/POS', path: '/billing', icon: <Receipt size={20}/> },
        { name: 'Inventory', path: '/inventory', icon: <Package size={20}/> },
        { name: 'Reports', path: '/reports', icon: <BarChart3 size={20}/> },
        { name: 'Settings', path: '/settings', icon: <Settings size={20}/> },
    ];

    return (
        <div className="w-64 h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 shadow-xl z-20">
            {/* DYNAMIC LOGO SECTION */}
            <div className="p-8 flex justify-center border-b border-slate-800">
                <div className="w-20 h-20 rounded-full flex items-center justify-center bg-white overflow-hidden shadow-lg border-2 border-slate-700">
                    {user?.logoUrl ? (
                        <img 
                            src={user.logoUrl} 
                            alt="Shop Logo" 
                            className="w-full h-full object-contain p-1" 
                        />
                    ) : (
                        <span className="text-3xl font-serif italic font-bold text-rose-600">
                            {user?.shopName?.charAt(0) || 'B'}
                        </span>
                    )}
                </div>
            </div>
            
            <nav className="flex-1 p-4 space-y-2 mt-4">
                {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link 
                            key={item.name} 
                            to={item.path}
                            className={`flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 no-underline ${
                                isActive 
                                ? 'bg-rose-600 text-white shadow-md' 
                                : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                            }`}
                        >
                            <span>{item.icon}</span>
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t border-slate-800">
                <button 
                    onClick={() => setShowLogoutModal(true)}
                    className="flex items-center space-x-3 p-3 text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 rounded-xl w-full transition-colors"
                >
                    <LogOut size={20}/>
                    <span className="font-medium">Logout</span>
                </button>
            </div>

            {/* Logout Modal */}
            {showLogoutModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100]">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-sm w-full text-center">
                        <h3 className="text-xl font-bold text-slate-800 mb-2">Confirm Logout</h3>
                        <p className="text-slate-500 mb-6">Are you sure you want to exit?</p>
                        <div className="flex space-x-3">
                            <button 
                                onClick={() => setShowLogoutModal(false)} 
                                className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={() => { logout(); navigate('/login'); }} 
                                className="flex-1 px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 shadow-lg shadow-rose-200"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sidebar;