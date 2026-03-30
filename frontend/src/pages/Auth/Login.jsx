import React, { useState } from 'react';
import { Mail, Lock, LogIn, Loader2, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth'; // Adjusted path for your structure

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth(); // Assuming login function is in your AuthContext
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await login(email, password);
            navigate('/'); // Redirect to Dashboard
        } catch (err) {
            alert("Invalid credentials. Please try again.");
        } finally { setLoading(false); }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-xl border border-slate-100">
                <div className="text-center">
                    <div className="bg-slate-900 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <ShieldCheck className="text-white" size={32} />
                    </div>
                    <h2 className="text-3xl font-black text-slate-800">Welcome Back</h2>
                    <p className="text-slate-500 mt-2">Access your shop dashboard</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                            <input required type="email" placeholder="admin@shop.com" 
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary transition-all"
                                value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                            <input required type="password" placeholder="••••••••" 
                                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary transition-all"
                                value={password} onChange={(e) => setPassword(e.target.value)} />
                        </div>
                    </div>

                    <button disabled={loading} className="w-full bg-rosePrimary hover:bg-rose-600 text-slate-400 py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-rose-100">
                        {loading ? <Loader2 className="animate-spin" /> : <>Sign In <LogIn size={18}/></>}
                    </button>
                </form>

                <div className="relative py-4">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400">New around here?</span></div>
                </div>

                <p className="text-center">
                    <Link to="/register" className="text-slate-800 font-bold hover:text-rosePrimary transition-colors">
                        Register your Business
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;