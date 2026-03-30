import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';

const Header = () => {
    const [time, setTime] = useState(new Date());
    const { user } = useAuth();

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
            <div className="flex flex-col">
                <h1 className="text-xl font-bold text-slate-800 uppercase tracking-wider">
                    {/* Displays the dynamic shop name or a fallback */}
                    {user?.shopName || "Beauty Empire"}
                </h1>
                <p className="text-xs text-rose-600 font-medium">Beauty Products Management</p>
            </div>
            
            <div className="bg-slate-50 px-4 py-2 rounded-full border border-slate-200">
                <span className="text-slate-600 font-mono font-bold">
                    {time.toLocaleDateString()} | {time.toLocaleTimeString()}
                </span>
            </div>
        </header>
    );
};

export default Header;