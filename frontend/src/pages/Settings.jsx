import React, { useState, useEffect, useRef } from 'react';
import { Store, UserCog, FileText, Save, Image as ImageIcon, Lock, Loader2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/useAuth';

const Settings = () => {
    const { user, updateUser } = useAuth();
    const fileInputRef = useRef(null);
    const [loading, setLoading] = useState(false);

    const [shopProfile, setShopProfile] = useState({
        name: "",
        address: "",
        phone: "",
        email: "",
        logo_url: ""
    });

    const [adminProfile, setAdminProfile] = useState({
        name: "",
        email: "",
        newPassword: ""
    });

    const [invoiceSettings, setInvoiceSettings] = useState({
        thankYouNote: "",
        terms: ""
    });

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/settings`);
                const { shop, admin } = res.data;
                
                setShopProfile({
                    name: shop.shop_name || "",
                    address: shop.address || "",
                    phone: shop.phone || "",
                    email: shop.owner_email || "",
                    logo_url: shop.logo_url || ""
                });
                setInvoiceSettings({
                    thankYouNote: shop.invoice_note || "",
                    terms: shop.terms_conditions || ""
                });
                setAdminProfile({
                    name: admin?.full_name || "",
                    email: admin?.email || "",
                    newPassword: ""
                });
            } catch (err) { 
                console.error("Error loading settings", err); 
            }
        };
        fetchSettings();
    }, []);

    const handleLogoChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setShopProfile(prev => ({ ...prev, logo_url: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveShop = async () => {
        setLoading(true);
        try {
            const updatePayload = {
                shop_name: shopProfile.name,
                phone: shopProfile.phone,
                address: shopProfile.address,
                logo_url: shopProfile.logo_url,
                invoice_note: invoiceSettings.thankYouNote,
                terms_conditions: invoiceSettings.terms
            };
            await axios.put(`http://localhost:5000/api/settings/shop`, updatePayload);
            updateUser({
                ...user,
                shopName: shopProfile.name,
                logoUrl: shopProfile.logo_url
            });
            alert("Shop settings updated successfully!");
        } catch (err) { 
            alert("Error saving shop settings"); 
        } finally { setLoading(false); }
    };

    // --- NEW: UPDATE ADMIN LOGIC ---
    const handleSaveAdmin = async () => {
        if (!adminProfile.name.trim()) return alert("Admin name is required");
        
        setLoading(true);
        try {
            const updatePayload = {
                full_name: adminProfile.name,
                password: adminProfile.newPassword 
            };

            await axios.put(`http://localhost:5000/api/settings/admin`, updatePayload);

            // Update local context so navbar name changes immediately
            updateUser({
                ...user,
                fullName: adminProfile.name
            });

            setAdminProfile(prev => ({ ...prev, newPassword: "" }));
            alert("Admin profile updated successfully!");
        } catch (err) {
            console.error(err);
            alert("Error updating admin profile");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 pb-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* SHOP PROFILE */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-xl"><Store size={24} /></div>
                        <h3 className="text-lg font-bold text-slate-800">Shop Profile</h3>
                    </div>
                    <div className="space-y-4">
                        <div onClick={() => fileInputRef.current.click()} className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 p-4 rounded-2xl mb-4 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-all overflow-hidden h-32">
                            <input type="file" ref={fileInputRef} hidden onChange={handleLogoChange} accept="image/*" />
                            {shopProfile.logo_url ? <img src={shopProfile.logo_url} className="h-full object-contain" alt="Logo" /> : <div className="text-center"><ImageIcon className="text-slate-300 mx-auto mb-2" size={32} /><span className="text-xs font-medium text-slate-500">Upload Shop Logo</span></div>}
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Shop Name</label>
                            <input type="text" value={shopProfile.name} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-600" onChange={(e) => setShopProfile({...shopProfile, name: e.target.value})} />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Address</label>
                            <textarea value={shopProfile.address} rows="2" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-rose-600" onChange={(e) => setShopProfile({...shopProfile, address: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Phone</label>
                                <input type="text" value={shopProfile.phone} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none" onChange={(e) => setShopProfile({...shopProfile, phone: e.target.value})} />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Email (Owner)</label>
                                <input type="email" value={shopProfile.email} disabled className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl outline-none text-slate-400 cursor-not-allowed" />
                            </div>
                        </div>
                        <button onClick={handleSaveShop} disabled={loading} className="w-full flex items-center justify-center gap-2 bg-rose-600 text-white py-3 rounded-xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-100 disabled:opacity-50">
                           {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Save Shop Info
                        </button>
                    </div>
                </div>

                {/* ADMIN ACCOUNT */}
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-slate-100 text-slate-600 rounded-xl"><UserCog size={24} /></div>
                        <h3 className="text-lg font-bold text-slate-800">Admin Account</h3>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Admin Name</label>
                            <input type="text" value={adminProfile.name} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none" onChange={(e) => setAdminProfile({...adminProfile, name: e.target.value})} />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Login Email</label>
                            <input type="email" value={adminProfile.email} disabled className="w-full px-4 py-2 bg-slate-100 border border-slate-200 rounded-xl outline-none text-slate-400" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Change Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 text-slate-300" size={18} />
                                <input type="password" placeholder="Enter new password" value={adminProfile.newPassword} className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-800" onChange={(e) => setAdminProfile({...adminProfile, newPassword: e.target.value})} />
                            </div>
                        </div>
                        <div className="pt-10">
                            {/* UPDATED BUTTON */}
                            <button 
                                onClick={handleSaveAdmin} 
                                disabled={loading}
                                className="w-full flex items-center justify-center gap-2 bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-900 transition-all disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Update Admin Profile
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* INVOICE CUSTOMIZATION */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-50 text-blue-500 rounded-xl"><FileText size={24} /></div>
                    <h3 className="text-lg font-bold text-slate-800">Invoice Customization</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">"Thank You" Message</label>
                        <textarea value={invoiceSettings.thankYouNote} rows="3" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-400" onChange={(e) => setInvoiceSettings({...invoiceSettings, thankYouNote: e.target.value})} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Terms & Conditions</label>
                        <textarea value={invoiceSettings.terms} rows="3" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-400" onChange={(e) => setInvoiceSettings({...invoiceSettings, terms: e.target.value})} />
                    </div>
                </div>
                <button onClick={handleSaveShop} className="mt-6 flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-xl font-bold hover:bg-blue-600 transition-all">
                    <Save size={18} /> Apply Design Changes
                </button>
            </div>
        </div>
    );
};

export default Settings;