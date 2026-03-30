import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, Upload, Edit2, Trash2, X, Loader2, FileSpreadsheet, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import axios from 'axios';

const Inventory = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showAddModal, setShowAddModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState(null);
    const fileInputRef = useRef(null);

    const [productForm, setProductForm] = useState({
        sku: '', name: '', brand: '', category_id: '', 
        cost_price: '', selling_price: '', stock_quantity: '', 
        reorder_level: '10', expiry_date: ''
    });

    // Helper to get Auth Config
    const getAuthHeader = () => {
    const token = localStorage.getItem('token');
        if (!token) {
            console.warn("No token found in localStorage");
            return { headers: {} };
        }
        return {
             headers: { Authorization: `Bearer ${token}` }
      };
    };

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const res = await axios.get('http://localhost:5000/api/products', getAuthHeader());
            setProducts(res.data);
        } catch (err) {
            console.error("Fetch Error:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchProducts(); }, []);

    // Excel Import Logic - Fixed URL and Error Handling
  const handleImportXLSX = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
        try {
            const bstr = evt.target.result;
            const wb = XLSX.read(bstr, { 
                type: 'binary',
                cellDates: true, 
                dateNF: 'yyyy-mm-dd' 
            });
            
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const rawData = XLSX.utils.sheet_to_json(ws, { raw: false });

            if (rawData.length === 0) return alert("Excel file is empty");

            const cleanedData = rawData.map(row => {
                let formattedExpiry = null;

                // --- SAFE DATE CHECKING ---
                if (row.expiry_date) {
                    const dateObj = new Date(row.expiry_date);
                    
                    // Check if dateObj is a valid date and not "Invalid Date"
                    if (!isNaN(dateObj.getTime())) {
                        formattedExpiry = dateObj.toISOString().split('T')[0];
                    } else {
                        // If it's a string like "2026-05-20", try to use it directly
                        const dateStr = String(row.expiry_date).trim();
                        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
                            formattedExpiry = dateStr;
                        }
                    }
                }

                return {
                    sku: String(row.sku || ''),
                    name: String(row.name || ''),
                    brand: String(row.brand || ''),
                    category_id: parseInt(row.category_id) || 1,
                    cost_price: parseFloat(row.cost_price) || 0,
                    selling_price: parseFloat(row.selling_price) || 0,
                    stock_quantity: parseInt(row.stock_quantity) || 0,
                    reorder_level: parseInt(row.reorder_level) || 10,
                    expiry_date: formattedExpiry 
                };
            });

            await axios.post('http://localhost:5000/api/products/bulk', cleanedData, getAuthHeader());
            
            alert(`${cleanedData.length} Products imported successfully!`);
            fetchProducts();
            e.target.value = null; 
        } catch (err) {
            console.error("Import Error:", err);
            const msg = err.response?.data?.error || "Import failed. Please check your data.";
            alert(msg);
        }
    };
    reader.readAsBinaryString(file);
};

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await axios.put(`http://localhost:5000/api/products/${currentId}`, productForm, getAuthHeader());
            } else {
                // Using /bulk even for single product to keep backend logic consistent
                await axios.post('http://localhost:5000/api/products/bulk', productForm, getAuthHeader());
            }
            setShowAddModal(false);
            resetForm();
            fetchProducts();
        } catch (err) {
            alert("Action failed: " + (err.response?.data?.error || err.message));
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this product?")) return;
        try {
            await axios.delete(`http://localhost:5000/api/products/${id}`, getAuthHeader());
            fetchProducts();
        } catch (err) {
            alert("Delete failed");
        }
    };

    const handleEditClick = (p) => {
        setIsEditing(true);
        setCurrentId(p.id);
        setProductForm({
            sku: p.sku,
            name: p.name,
            brand: p.brand || '',
            category_id: p.category_id || '',
            cost_price: p.cost_price,
            selling_price: p.selling_price,
            stock_quantity: p.stock_quantity,
            reorder_level: p.reorder_level || '10',
            expiry_date: p.expiry_date ? p.expiry_date.split('T')[0] : ''
        });
        setShowAddModal(true);
    };

    const resetForm = () => {
        setProductForm({ sku: '', name: '', brand: '', category_id: '', cost_price: '', selling_price: '', stock_quantity: '', reorder_level: '10', expiry_date: '' });
        setIsEditing(false);
        setCurrentId(null);
    };

    const filteredProducts = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* TOP BAR */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-3 flex-1 min-w-[300px]">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                        <input 
                            type="text" 
                            placeholder="Search by name or SKU..." 
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-rose-500/20" 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                        />
                    </div>
                </div>

                <div className="flex gap-2">
                    <input type="file" ref={fileInputRef} hidden accept=".xlsx, .xls, .csv" onChange={handleImportXLSX} />
                    
                    <button onClick={() => fileInputRef.current.click()} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 font-medium text-slate-600 transition-all">
                        <Upload size={18} /> Import Excel
                    </button>
                    
                    <button onClick={() => { resetForm(); setShowAddModal(true); }} className="flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl hover:bg-rose-700 font-medium transition-all shadow-lg shadow-rose-100">
                        <Plus size={18} /> New Product
                    </button>
                </div>
            </div>

            {/* TABLE */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase">Product</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase">SKU</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase">Price</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase">Stock</th>
                            <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {loading ? (
                            <tr><td colSpan="5" className="p-10 text-center text-slate-400"><Loader2 className="animate-spin mx-auto mb-2" /> Loading inventory...</td></tr>
                        ) : filteredProducts.length === 0 ? (
                            <tr><td colSpan="5" className="p-10 text-center text-slate-400">No products found.</td></tr>
                        ) : filteredProducts.map(p => (
                            <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-slate-800">{p.name}</div>
                                    <div className="text-xs text-slate-500">{p.brand || 'No Brand'}</div>
                                </td>
                                <td className="p-4 text-sm font-mono text-slate-600">{p.sku}</td>
                                <td className="p-4">
                                    <div className="text-sm font-bold text-slate-800">₹{p.selling_price}</div>
                                    <div className="text-[10px] text-slate-400">Cost: ₹{p.cost_price}</div>
                                </td>
                                <td className="p-4">
                                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${p.stock_quantity <= p.reorder_level ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                        {p.stock_quantity} in stock
                                    </div>
                                </td>
                                <td className="p-4 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => handleEditClick(p)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"><Edit2 size={16}/></button>
                                        <button onClick={() => handleDelete(p.id)} className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"><Trash2 size={16}/></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* MODAL */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden">
                        <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                            <h3 className="text-xl font-bold text-slate-800">{isEditing ? 'Edit Product' : 'Add New Product'}</h3>
                            <button onClick={() => setShowAddModal(false)}><X className="text-slate-400"/></button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-2 gap-4 max-h-[80vh] overflow-y-auto">
                            <div className="col-span-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Product Name</label>
                                <input required type="text" className="w-full p-2.5 border border-slate-200 rounded-xl outline-none focus:border-rose-500" value={productForm.name} onChange={e => setProductForm({...productForm, name: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">SKU (Barcode/Unique ID)</label>
                                <input required type="text" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.sku} onChange={e => setProductForm({...productForm, sku: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Brand</label>
                                <input type="text" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.brand} onChange={e => setProductForm({...productForm, brand: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Cost Price (₹)</label>
                                <input required type="number" step="0.01" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.cost_price} onChange={e => setProductForm({...productForm, cost_price: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Selling Price (₹)</label>
                                <input required type="number" step="0.01" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.selling_price} onChange={e => setProductForm({...productForm, selling_price: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Current Stock</label>
                                <input required type="number" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.stock_quantity} onChange={e => setProductForm({...productForm, stock_quantity: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Low Stock Alert Level</label>
                                <input type="number" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.reorder_level} onChange={e => setProductForm({...productForm, reorder_level: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category ID</label>
                                <input type="number" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.category_id} onChange={e => setProductForm({...productForm, category_id: e.target.value})} />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Expiry Date</label>
                                <input type="date" className="w-full p-2.5 border border-slate-200 rounded-xl" value={productForm.expiry_date} onChange={e => setProductForm({...productForm, expiry_date: e.target.value})} />
                            </div>

                            <div className="col-span-2 flex gap-3 mt-4">
                                <button type="submit" className="flex-1 bg-rose-600 text-white py-3 rounded-xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-100">
                                    {isEditing ? 'Update Changes' : 'Save Product'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Inventory;