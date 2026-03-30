import React, { useState } from 'react';
import { Mail, Lock, User, Store, Loader2, ShieldPlus, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const Register = () => {
    const [formData, setFormData] = useState({
        shop_name: '',
        full_name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) {
            return setError("Passwords do not match");
        }

        setLoading(true);
        try {
            await axios.post('http://localhost:5000/api/auth/register', {
                shop_name: formData.shop_name,
                full_name: formData.full_name,
                email: formData.email,
                password: formData.password
            });
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            {/* Increased max-width to md (28rem) or lg (32rem) to accommodate two columns */}
            <div className="max-w-2xl w-full space-y-6 bg-white p-8 md:p-10 rounded-3xl shadow-xl border border-slate-100">
                
                <div className="text-center">
                    <div className="bg-rosePrimary w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-rose-100">
                        <ShieldPlus className="text-slate-900" size={28} />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800">Partner Registration</h2>
                    <p className="text-slate-500 text-sm mt-1">Setup your beauty business multi-tenant account</p>
                </div>

                {error && (
                    <div className="bg-rose-50 text-rose-600 p-3 rounded-xl text-xs font-medium border border-rose-100 text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegister} className="space-y-6">
                    {/* SECTION 1: Business Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1 md:col-span-2">
                             <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-rosePrimary rounded-full"></span> Business Information
                             </h3>
                        </div>
                        
                        <div className="space-y-1 md:col-span-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Shop Name</label>
                            <div className="relative">
                                <Store className="absolute left-3 top-3 text-slate-400" size={16} />
                                <input required name="shop_name" type="text" placeholder="Glow & Lovely Salon" 
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary text-sm transition-all"
                                    value={formData.shop_name} onChange={handleChange} />
                            </div>
                        </div>

                        {/* SECTION 2: Personal & Security */}
                        <div className="md:col-span-2 mt-2">
                             <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-2">
                                <span className="w-2 h-2 bg-slate-900 rounded-full"></span> Owner & Security
                             </h3>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 text-slate-400" size={16} />
                                <input required name="full_name" type="text" placeholder="Sushant Parande" 
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary text-sm transition-all"
                                    value={formData.full_name} onChange={handleChange} />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-3 text-slate-400" size={16} />
                                <input required name="email" type="email" placeholder="admin@shop.com" 
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary text-sm transition-all"
                                    value={formData.email} onChange={handleChange} />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 text-slate-400" size={16} />
                                <input required name="password" type="password" placeholder="••••••••" 
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary text-sm transition-all"
                                    value={formData.password} onChange={handleChange} />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Confirm</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-3 text-slate-400" size={16} />
                                <input required name="confirmPassword" type="password" placeholder="••••••••" 
                                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rosePrimary text-sm transition-all"
                                    value={formData.confirmPassword} onChange={handleChange} />
                            </div>
                        </div>
                    </div>

                    <button disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg mt-2">
                        {loading ? <Loader2 className="animate-spin" /> : <>Complete Registration <ArrowRight size={18}/></>}
                    </button>
                </form>

                <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                    <div className="relative flex justify-center text-[10px] uppercase"><span className="bg-white px-2 text-slate-400 font-medium">Already registered?</span></div>
                </div>

                <p className="text-center">
                    <Link to="/login" className="text-slate-800 text-sm font-bold hover:text-rosePrimary transition-colors">
                        Sign in to Dashboard
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Register;