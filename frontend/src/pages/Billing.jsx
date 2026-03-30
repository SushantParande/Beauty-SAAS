import React, { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Minus, X, Printer, Tag, Package, AlertCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import axios from 'axios';
import { useAuth } from '../context/useAuth';

const Billing = () => {
    const { user } = useAuth();
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [customer, setCustomer] = useState({ name: "", phone: "" });
    const [taxRate] = useState(18); 
    const [loading, setLoading] = useState(true);

    // 1. Defined fetchProducts outside so it can be reused after a sale
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            const res = await axios.get('http://localhost:5000/api/pos/products');
            setProducts(res.data);
            setLoading(false);
        } catch (err) {
            console.error("Error fetching products:", err);
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user) fetchProducts();
    }, [user, fetchProducts]);

    const addToCart = (product) => {
        // Prevent adding if stock is 0
        if (product.stock_quantity <= 0) {
            alert("This item is out of stock!");
            return;
        }

        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            // Check if we are exceeding available stock
            if (existing.qty >= product.stock_quantity) {
                alert(`Only ${product.stock_quantity} units available in stock.`);
                return;
            }
            setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
        } else {
            setCart([...cart, { ...product, qty: 1 }]);
        }
    };

    const updateQty = (id, delta) => {
        const product = products.find(p => p.id === id);
        setCart(cart.map(item => {
            if (item.id === id) {
                const newQty = item.qty + delta;
                // Boundary checks: Min 1, Max available stock
                if (newQty < 1) return item;
                if (newQty > product.stock_quantity) {
                    alert("Cannot exceed available stock");
                    return item;
                }
                return { ...item, qty: newQty };
            }
            return item;
        }));
    };

    const removeFromCart = (id) => setCart(cart.filter(item => item.id !== id));

    const getItemPrice = (item) => parseFloat(item.price || item.selling_price || 0);

    const subtotal = cart.reduce((acc, item) => acc + (getItemPrice(item) * item.qty), 0);
    const taxAmount = (subtotal * taxRate) / 100;
    const grandTotal = subtotal + taxAmount;

    const handleCheckout = async () => {
        if (cart.length === 0) return;

        const saleData = {
            customer_name: customer.name || 'Walk-in Customer',
            phone: customer.phone || '',
            subtotal: subtotal,
            tax_percent: taxRate,
            total_amount: grandTotal,
            // Ensure product_id is sent as expected by saleController.js
            items: cart.map(item => ({
                product_id: item.id, 
                quantity: item.qty,
                price: getItemPrice(item),
                name: item.name // passing name for error logging in backend
            }))
        };

        try {
            const response = await axios.post('http://localhost:5000/api/sales', saleData);
            
            if (response.data.success) {
                generatePDF();
                
                // 2. CRITICAL: Refresh products from database to show reduced stock
                await fetchProducts(); 
                
                setCart([]);
                setCustomer({ name: "", phone: "" });
                alert("Sale completed and stock updated!");
            }
        } catch (err) {
            console.error("Checkout Error:", err);
            alert("Failed to save sale: " + (err.response?.data?.error || "Server Error"));
        }
    };

    const generatePDF = () => {
        const doc = new jsPDF();
        const date = new Date().toLocaleString();
        const invoiceNumber = `INV-${Date.now()}`;

        if (user?.logoUrl) {
            doc.addImage(user.logoUrl, 'PNG', 14, 10, 25, 25);
        }

        doc.setFontSize(22);
        doc.setTextColor(225, 29, 72); 
        doc.text(user?.shopName?.toUpperCase() || "BEAUTY EMPIRE", user?.logoUrl ? 45 : 14, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text("Official Business Invoice", user?.logoUrl ? 45 : 14, 26);
        doc.text(`Date: ${date}`, 140, 20);
        doc.text(`Invoice: ${invoiceNumber}`, 140, 26);

        doc.setDrawColor(200);
        doc.line(14, 38, 196, 38);
        
        doc.setTextColor(0);
        doc.setFontSize(11);
        doc.text(`Customer: ${customer.name || 'Walk-in Customer'}`, 14, 48);
        doc.text(`Phone: ${customer.phone || 'N/A'}`, 14, 54);

        const tableColumn = ["Product", "Price", "Qty", "Total"];
        const tableRows = cart.map(item => {
            const p = getItemPrice(item);
            return [item.name, `INR ${p.toFixed(2)}`, item.qty, `INR ${(p * item.qty).toFixed(2)}` ];
        });

        autoTable(doc, {
            startY: 62,
            head: [tableColumn],
            body: tableRows,
            headStyles: { fillColor: [30, 41, 59] },
            theme: 'striped',
        });

        const finalY = doc.lastAutoTable.finalY + 10;
        doc.setFontSize(10);
        doc.text(`Subtotal: INR ${subtotal.toFixed(2)}`, 140, finalY);
        doc.text(`Tax (${taxRate}%): INR ${taxAmount.toFixed(2)}`, 140, finalY + 7);
        doc.setFontSize(14);
        doc.setTextColor(225, 29, 72);
        doc.text(`Grand Total: INR ${grandTotal.toFixed(2)}`, 140, finalY + 18);

        doc.setFontSize(9);
        doc.setTextColor(150);
        doc.text(`Thank you for choosing ${user?.shopName || 'us'}!`, 14, finalY + 30);

        doc.save(`${invoiceNumber}.pdf`);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-120px)] space-y-4">
            {/* Search Bar */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex gap-4 items-center">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
                    <input 
                        type="text" 
                        placeholder={`Search in ${user?.shopName || 'Inventory'}...`} 
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-600 outline-none"
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="flex flex-1 gap-6 overflow-hidden">
                {/* Left Side: Cart */}
                <div className="w-1/2 flex flex-col bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="p-4 bg-slate-50 border-b flex gap-4 items-center">
                        <div className="flex-1">
                            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Customer Details</h2>
                            <div className="flex gap-4 mt-1">
                                <input 
                                    type="text" placeholder="Name" value={customer.name}
                                    className="bg-transparent border-b border-slate-300 outline-none w-full text-sm py-1 focus:border-rose-600"
                                    onChange={(e) => setCustomer({...customer, name: e.target.value})}
                                />
                                <input 
                                    type="text" placeholder="Phone" value={customer.phone}
                                    className="bg-transparent border-b border-slate-300 outline-none w-full text-sm py-1 focus:border-rose-600"
                                    onChange={(e) => setCustomer({...customer, phone: e.target.value})}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                        {cart.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300">
                                <Tag size={48} className="mb-2 opacity-20" />
                                <p>No items in cart</p>
                            </div>
                        ) : (
                            cart.map(item => (
                                <div key={item.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-transparent hover:border-slate-200 transition-all">
                                    <div className="flex-1">
                                        <h4 className="font-bold text-slate-700 text-sm">{item.name}</h4>
                                        <p className="text-xs text-slate-400">INR {getItemPrice(item).toFixed(2)}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center border border-slate-200 rounded-lg bg-white">
                                            <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:text-rose-600"><Minus size={14}/></button>
                                            <span className="px-2 font-bold text-sm">{item.qty}</span>
                                            <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:text-rose-600"><Plus size={14}/></button>
                                        </div>
                                        <button onClick={() => removeFromCart(item.id)} className="text-slate-300 hover:text-red-500"><X size={18}/></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="p-6 bg-slate-900 text-white space-y-2">
                        <div className="flex justify-between text-sm opacity-70">
                            <span>Subtotal</span>
                            <span>INR {subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm opacity-70">
                            <span>Tax ({taxRate}%)</span>
                            <span>INR {taxAmount.toFixed(2)}</span>
                        </div>
                        <div className="pt-4 border-t border-slate-700 flex justify-between items-center">
                            <span className="text-xl font-bold">Grand Total</span>
                            <span className="text-2xl font-black text-rose-500">INR {grandTotal.toFixed(2)}</span>
                        </div>
                        <button 
                            onClick={handleCheckout}
                            disabled={cart.length === 0}
                            className="w-full bg-rose-600 hover:bg-rose-700 disabled:bg-slate-800 text-white font-bold py-3 rounded-xl mt-4 flex items-center justify-center gap-2 transition-all shadow-lg shadow-rose-900/20"
                        >
                            <Printer size={20} />
                            PRINT BILL & SAVE
                        </button>
                    </div>
                </div>

                {/* Right Side: Inventory Grid */}
                <div className="w-1/2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-y-auto p-4">
                    <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                        <Package size={18} className="text-rose-600" />
                        {user?.shopName || 'Shop'} Inventory
                    </h3>
                    
                    {loading ? (
                        <p className="text-slate-400 text-center py-10">Loading products...</p>
                    ) : (
                        <div className="grid grid-cols-2 gap-4">
                            {products.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).map(product => {
                                const price = getItemPrice(product);
                                const isOutOfStock = product.stock_quantity <= 0;
                                
                                return (
                                    <div 
                                        key={product.id} 
                                        className={`border p-4 rounded-2xl transition-all group cursor-pointer bg-white hover:shadow-md 
                                            ${isOutOfStock ? 'opacity-60 grayscale border-slate-100 cursor-not-allowed' : 'border-slate-100 hover:border-rose-600'}`} 
                                        onClick={() => !isOutOfStock && addToCart(product)}
                                    >
                                        <div className="flex justify-between items-start mb-1">
                                            <h4 className="font-bold text-slate-800 text-sm truncate w-2/3">{product.name}</h4>
                                            {/* Stock Badge */}
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isOutOfStock ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
                                                Qty: {product.stock_quantity}
                                            </span>
                                        </div>
                                        
                                        <p className="text-xs text-slate-400 mb-1">{product.sku}</p>
                                        <p className="text-rose-600 font-black text-lg">INR {price.toFixed(2)}</p>
                                        
                                        <div className={`mt-3 w-full flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold transition-colors 
                                            ${isOutOfStock 
                                                ? 'bg-slate-100 text-slate-400' 
                                                : 'bg-slate-50 text-slate-600 group-hover:bg-rose-600 group-hover:text-white'}`}>
                                            {isOutOfStock ? (
                                                <> <AlertCircle size={14} /> OUT OF STOCK </>
                                            ) : (
                                                <> <Plus size={14} /> ADD TO CART </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Billing;