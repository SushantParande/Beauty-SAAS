import React, { useState, useEffect } from 'react';
import { Calendar, FileText, Download, Eye, TrendingUp, ShoppingBag, CreditCard, X, Printer, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import axios from 'axios';
import { useAuth } from '../context/useAuth'; // 1. Import useAuth

const Reports = () => {
    const { user } = useAuth(); // 2. Access dynamic shop data
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [salesData, setSalesData] = useState([]);
    const [loading, setLoading] = useState(false);
    
    const [selectedSale, setSelectedSale] = useState(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);

    const fetchSales = async () => {
        setLoading(true);
        try {
            const res = await axios.get(`http://localhost:5000/api/reports/sales?startDate=${startDate}&endDate=${endDate}`);
            setSalesData(res.data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    useEffect(() => { fetchSales(); }, [startDate, endDate]);

    // --- DYNAMIC EXCEL EXPORT ---
    const exportToExcel = () => {
        if (salesData.length === 0) return alert("No data available to export");

        const excelData = salesData.map(sale => ({
            'Date': new Date(sale.created_at).toLocaleDateString(),
            'Invoice No': sale.invoice_number,
            'Customer': sale.customer_name || 'Walk-in',
            'Phone': sale.customer_phone || 'N/A',
            'Items': sale.total_items || 0,
            'Mode': sale.payment_mode,
            'Total Amount': sale.total_amount
        }));

        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Sales");
        // Use dynamic name for filename
        const fileName = `${user?.shopName || 'Shop'}_Sales_${startDate}_to_${endDate}.xlsx`;
        XLSX.writeFile(workbook, fileName);
    };

    // --- DYNAMIC PDF REPORT LOGIC ---
    const exportToPDF = () => {
        if (salesData.length === 0) return alert("No data available to export");

        const doc = new jsPDF();
        
        // Add Dynamic Logo to Report
        if (user?.logoUrl) {
            doc.addImage(user.logoUrl, 'PNG', 14, 10, 20, 20);
        }

        doc.setFontSize(18);
        doc.setTextColor(225, 29, 72);
        // Dynamic Title
        doc.text(`${user?.shopName || 'Shop'} Sales Report`, user?.logoUrl ? 38 : 14, 20);
        
        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text(`Period: ${startDate} to ${endDate}`, user?.logoUrl ? 38 : 14, 27);

        autoTable(doc, {
            startY: 35,
            head: [['Date', 'Invoice #', 'Customer', 'Items', 'Total Amount']],
            body: salesData.map(s => [
                new Date(s.created_at).toLocaleDateString(),
                s.invoice_number,
                s.customer_name || 'Walk-in',
                s.total_items || 0,
                `Rs. ${s.total_amount}`
            ]),
            headStyles: { fillColor: [225, 29, 72] }
        });

        doc.save(`${user?.shopName || 'Shop'}_Report_${startDate}.pdf`);
    };

    const handleViewInvoice = async (id) => {
        try {
            const res = await axios.get(`http://localhost:5000/api/reports/sales/${id}`);
            setSelectedSale(res.data);
            setShowInvoiceModal(true);
        } catch (err) { alert("Failed to fetch invoice details"); }
    };

    const totalRevenue = salesData.reduce((acc, curr) => acc + parseFloat(curr.total_amount), 0);
    const totalItemsSold = salesData.reduce((acc, curr) => acc + (parseInt(curr.total_items) || 0), 0);
    const avgBill = salesData.length > 0 ? totalRevenue / salesData.length : 0;

    return (
        <div className="space-y-6">
            {/* TOP BAR: FILTERS + EXPORT BUTTONS */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-slate-700 mr-4 hidden lg:block">
                        {user?.shopName || 'Shop'} Reports
                    </h2>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                        <Calendar size={16} className="text-slate-400" />
                        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent text-sm font-medium outline-none" />
                    </div>
                    <span className="text-slate-400">to</span>
                    <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                        <Calendar size={16} className="text-slate-400" />
                        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent text-sm font-medium outline-none" />
                    </div>
                </div>

                <div className="flex gap-2">
                    <button onClick={exportToExcel} className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl hover:bg-green-50 hover:text-green-600 transition-all font-medium text-slate-600">
                        <Download size={18} /> Excel
                    </button>
                    <button onClick={exportToPDF} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 transition-all font-medium shadow-lg shadow-slate-200">
                        <FileText size={18} /> PDF Report
                    </button>
                </div>
            </div>

            {/* ANALYTICS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard icon={<CreditCard size={28}/>} color="rose" title="Total Revenue" value={`₹${totalRevenue.toLocaleString()}`} />
                <StatCard icon={<ShoppingBag size={28}/>} color="blue" title="Items Sold" value={`${totalItemsSold} Units`} />
                <StatCard icon={<TrendingUp size={28}/>} color="amber" title="Avg. Bill Value" value={`₹${avgBill.toFixed(2)}`} />
            </div>

            {/* TABLE */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b">
                        <tr>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase">Date</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase">Invoice</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase">Customer</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase">Amount</th>
                            <th className="p-4 text-xs font-bold text-center text-slate-400 uppercase">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {loading ? (
                            <tr><td colSpan="5" className="p-10 text-center"><Loader2 className="animate-spin mx-auto text-rosePrimary" /></td></tr>
                        ) : (
                            salesData.map((sale) => (
                                <tr key={sale.id} className="hover:bg-slate-50/50">
                                    <td className="p-4 text-sm text-slate-600">{new Date(sale.created_at).toLocaleDateString()}</td>
                                    <td className="p-4 text-sm font-mono text-rosePrimary font-medium">{sale.invoice_number}</td>
                                    <td className="p-4 text-sm font-bold text-slate-700">{sale.customer_name || 'Walk-in'}</td>
                                    <td className="p-4 text-sm font-bold text-slate-800">₹{sale.total_amount}</td>
                                    <td className="p-4 text-center">
                                        <button onClick={() => handleViewInvoice(sale.id)} className="text-slate-400 hover:text-rosePrimary p-2 hover:bg-rose-50 rounded-lg">
                                            <Eye size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* INVOICE MODAL */}
            {showInvoiceModal && selectedSale && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
                    <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl">
                        <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                            <h3 className="font-bold text-slate-800">Invoice Details</h3>
                            <button onClick={() => setShowInvoiceModal(false)}><X size={20}/></button>
                        </div>
                        <div id="printable-invoice" className="p-8 space-y-6">
                            <div className="flex justify-between items-start">
                                <div className="flex gap-3">
                                    {user?.logoUrl && <img src={user.logoUrl} alt="logo" className="w-12 h-12 object-contain rounded-lg" />}
                                    <div>
                                        <h2 className="text-2xl font-black text-rosePrimary uppercase tracking-tighter">
                                            {user?.shopName || "Shop Name"}
                                        </h2>
                                        <p className="text-xs text-slate-500">Official Sales Invoice</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-bold text-slate-400 uppercase">Invoice No</p>
                                    <p className="font-mono font-bold text-slate-800">#{selectedSale.invoice_number}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 text-sm border-y border-dashed py-4 border-slate-200">
                                <div>
                                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">Customer</p>
                                    <p className="font-bold text-slate-800">{selectedSale.customer_name || 'Walk-in Customer'}</p>
                                    <p className="text-slate-500">{selectedSale.customer_phone || 'N/A'}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">Date</p>
                                    <p className="font-bold text-slate-800">{new Date(selectedSale.created_at).toLocaleString()}</p>
                                    <p className="text-rosePrimary font-bold uppercase text-[10px]">{selectedSale.payment_mode}</p>
                                </div>
                            </div>

                            <table className="w-full text-sm">
                                <thead className="text-slate-400 border-b border-slate-100">
                                    <tr>
                                        <th className="pb-2 text-left">Item</th>
                                        <th className="pb-2 text-center">Qty</th>
                                        <th className="pb-2 text-right">Price</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {selectedSale.items.map((item, idx) => (
                                        <tr key={idx}>
                                            <td className="py-3 font-medium text-slate-700">{item.product_name}</td>
                                            <td className="py-3 text-center">{item.quantity}</td>
                                            <td className="py-3 text-right">₹{item.unit_price}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="pt-4 space-y-2 border-t border-slate-100">
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-500">Subtotal</span>
                                    <span className="font-bold text-slate-800">₹{selectedSale.subtotal}</span>
                                </div>
                                <div className="flex justify-between text-xl border-t border-slate-800 pt-2">
                                    <span className="font-black text-slate-800">TOTAL</span>
                                    <span className="font-black text-rosePrimary">₹{selectedSale.total_amount}</span>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 bg-slate-50 flex gap-3">
                            <button onClick={() => window.print()} className="flex-1 bg-slate-800 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2">
                                <Printer size={18}/> Print Bill
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const StatCard = ({ icon, color, title, value }) => (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group">
        <div className={`absolute -right-4 -top-4 w-24 h-24 bg-${color === 'rose' ? 'rose' : color === 'blue' ? 'blue' : 'amber'}-50 rounded-full transition-transform group-hover:scale-110`} />
        <div className={`text-${color === 'rose' ? 'rose-500' : color === 'blue' ? 'blue-500' : 'amber-500'} mb-4 relative`}>{icon}</div>
        <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
        <p className="text-3xl font-black text-slate-800 mt-1">{value}</p>
    </div>
);

export default Reports;