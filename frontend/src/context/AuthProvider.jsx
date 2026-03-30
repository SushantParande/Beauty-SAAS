import React, { useState, useEffect, useMemo } from 'react';
import { AuthContext } from './AuthContext';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initializeAuth = () => {
            const savedUser = localStorage.getItem('beauty_user');
            if (savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                } catch {
                    localStorage.removeItem('beauty_user');
                }
            }
            setLoading(false);
        };
        initializeAuth();
    }, []); // Empty array is fine here

    const login = (userData) => {
        setUser(userData);
        localStorage.setItem('beauty_user', JSON.stringify(userData));
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('beauty_user');
    };

    const value = useMemo(() => ({
        user, login, logout
    }), [user]);

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center text-rose-500 font-bold bg-slate-50">
                Loading BeautyPOS...
            </div>
        );
    }

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};