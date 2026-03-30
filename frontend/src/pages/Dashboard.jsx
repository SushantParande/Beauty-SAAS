import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const Dashboard = () => {
    const [data, setData] = useState({
        stats: { todaySales: 0, todayOrders: 0, lowStockCount: 0, expiringSoon: 0 },
        chartData: [],
        topItems: [],
        lowStockList: []
    });

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/dashboard/summary');
                
                // Format day names to "Mon", "Tue", etc. for the chart
                const formattedChart = res.data.chartData.map(item => ({
                    ...item,
                    day: item.day.substring(0, 3)
                }));

                setData({
                    ...res.data,
                    chartData: formattedChart
                });
            } catch (err) {
                console.error("Failed to fetch dashboard", err);
            }
        };
        fetchDashboard();
    }, []);

    return (
        <div className="space-y-6">
            {/* Top Stats */}
            <div className="grid grid-cols-4 gap-6">
                <StatCard title="Today's Sales" value={`₹${data.stats.todaySales || 0}`} color="bg-rose-50 text-rosePrimary" />
                <StatCard title="Today's Orders" value={data.stats.todayOrders || 0} color="bg-blue-50 text-blue-600" />
                <StatCard title="Low Stock Items" value={data.stats.lowStockCount || 0} color="bg-orange-50 text-orange-600" />
                <StatCard title="Expiring Items" value={data.stats.expiringSoon || 0} color="bg-red-50 text-red-600" />
            </div>

            <div className="grid grid-cols-12 gap-6">
                {/* Chart */}
                <div className="col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Sales Analytics (Last 7 Days)</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data.chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="day" />
                                <YAxis />
                                <Tooltip />
                                <Line type="monotone" dataKey="sales" stroke="#E11D48" strokeWidth={3} dot={{ r: 6 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Top Items */}
                <div className="col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <h3 className="text-lg font-bold mb-4">Top 5 Best Sellers</h3>
                    <ul className="space-y-4">
                        {data.topItems.map((item, i) => (
                            <li key={i} className="flex justify-between items-center p-2 hover:bg-slate-50 rounded-lg">
                                <span className="text-slate-600 font-medium">{item.name}</span>
                                <span className="bg-slate-100 px-3 py-1 rounded text-xs font-bold">{item.qty} sold</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {/* Low Stock Table */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold mb-4 text-orange-600">Low Stock Alert</h3>
                <table className="w-full text-left">
                    <thead>
                        <tr className="border-b border-slate-100 text-slate-400 uppercase text-xs">
                            <th className="pb-3">Product Name</th>
                            <th className="pb-3 text-center">In Stock</th>
                            <th className="pb-3 text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.lowStockList.map((product, index) => (
                            <tr key={index} className="border-b border-slate-50">
                                <td className="py-4 font-medium">{product.name}</td>
                                <td className="py-4 text-center text-red-500 font-bold">{product.stock} Units</td>
                                <td className="py-4 text-right"><button className="text-rosePrimary text-sm font-bold underline">Reorder</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// --- Helper Component ---
const StatCard = ({ title, value, color }) => (
    <div className={`p-6 rounded-2xl ${color} flex flex-col items-center justify-center border border-current opacity-90`}>
        <span className="text-sm font-medium uppercase opacity-80">{title}</span>
        <span className="text-2xl font-black mt-1">{value}</span>
    </div>
);

// --- CRITICAL EXPORT ---
export default Dashboard;