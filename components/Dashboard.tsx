import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ArrowUpRightIcon, TruckIcon } from './Icons';
// FIX: Update Timestamp import for Firebase v8 compatibility.
import { getCollection, Timestamp } from '../services/firebase';
import type { Sale, Purchase } from '../types';
import { useTheme } from '../App';

interface StatCardProps {
    title: string;
    value: string;
    icon: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon }) => {
    return (
        <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border] shadow-[--card-shadow]">
            <div className="flex items-start justify-between">
                <div>
                    <h3 className="text-base font-medium text-[--text-secondary]">{title}</h3>
                    <p className="text-3xl font-bold text-[--text-primary] mt-2">{value}</p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 rounded-lg">
                    {icon}
                </div>
            </div>
        </div>
    );
};


const RecentActivity: React.FC<{sales: Sale[], purchases: Purchase[]}> = ({ sales, purchases }) => {
    const combined = [
        // FIX: Use 'as const' to allow TypeScript to infer literal types for the 'type' property,
        // enabling discriminated union type narrowing.
        ...sales.map(s => ({ ...s, type: 'Sale' as const })),
        ...purchases.map(p => ({ ...p, type: 'Purchase' as const }))
    ]
    .sort((a, b) => b.date.toMillis() - a.date.toMillis())
    .slice(0, 5);
    
    return (
        <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border] shadow-[--card-shadow]">
            <h3 className="text-lg font-semibold text-[--text-primary] mb-4">Recent Activity</h3>
            <div className="space-y-4">
                {combined.map((item) => (
                     <div key={item.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                             <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.type === 'Sale' ? 'bg-green-100 dark:bg-green-900/50' : 'bg-red-100 dark:bg-red-900/50'}`}>
                                <TruckIcon />
                             </div>
                             <div>
                                 <p className="font-semibold text-[--text-primary]">
                                    {item.type === 'Sale' ? `Sale to ${item.customerName}` : `Purchase from ${item.supplierName}`}
                                </p>
                                 <p className="text-sm text-[--text-secondary]">
                                    {item.date.toDate().toLocaleDateString()} - ₹{(item.amount || 0).toLocaleString('en-IN')}
                                 </p>
                             </div>
                        </div>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${item.type === 'Sale' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {item.type}
                        </span>
                     </div>
                ))}
            </div>
        </div>
    );
}

const PerformanceChart: React.FC<{ data: any[] }> = ({ data }) => {
    const { theme } = useTheme();
    return (
        <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border] shadow-[--card-shadow] h-96">
            <h3 className="text-lg font-semibold text-[--text-primary] mb-4">Last 7 Days Performance</h3>
            <ResponsiveContainer width="100%" height="90%">
                <BarChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--card-border)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)' }} tickFormatter={(value) => `₹${Number(value)/1000}k`} />
                    <Tooltip
                        cursor={{ fill: 'rgba(125, 125, 125, 0.1)' }}
                        contentStyle={{
                            backgroundColor: 'var(--card-background)',
                            border: '1px solid var(--card-border)',
                            color: 'var(--text-primary)'
                        }}
                    />
                    <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
                    <Bar dataKey="Sales" fill="var(--primary-color)" barSize={20} radius={[10, 10, 0, 0]} />
                    <Bar dataKey="Purchases" fill="#DC2626" barSize={20} radius={[10, 10, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

const Dashboard: React.FC = () => {
    const [todayStats, setTodayStats] = useState({ revenue: 0, expenses: 0, loadSold: 0, loadPurchased: 0 });
    const [recentSales, setRecentSales] = useState<Sale[]>([]);
    const [recentPurchases, setRecentPurchases] = useState<Purchase[]>([]);
    const [chartData, setChartData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [salesData, purchasesData] = await Promise.all([
                    getCollection<Sale>('sales'),
                    getCollection<Purchase>('purchases'),
                ]);
                
                 // Process dates safely
                const processItems = <T extends {date: any}>(items: T[]): T[] => {
                    return items.map(item => {
                        let date = item.date;
                        if (date && !(date instanceof Timestamp)) {
                           date = Timestamp.fromDate(new Date(date.seconds * 1000));
                        }
                        return { ...item, date };
                    });
                };

                const processedSales = processItems(salesData);
                const processedPurchases = processItems(purchasesData);

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const todaysSales = processedSales.filter(s => s.date.toDate() >= today);
                const todaysPurchases = processedPurchases.filter(p => p.date.toDate() >= today);

                const revenue = todaysSales.reduce((sum, s) => sum + (s.amount || 0), 0);
                const expenses = todaysPurchases.reduce((sum, p) => sum + (p.amount || 0), 0);
                const loadSold = todaysSales.reduce((sum, s) => sum + (s.loadQuantity || 0), 0);
                const loadPurchased = todaysPurchases.reduce((sum, p) => sum + (p.loadQuantity || 0), 0);

                setTodayStats({ revenue, expenses, loadSold, loadPurchased });
                
                setRecentSales(processedSales.sort((a, b) => b.date.toMillis() - a.date.toMillis()));
                setRecentPurchases(processedPurchases.sort((a, b) => b.date.toMillis() - a.date.toMillis()));

                // Prepare chart data for the last 7 days
                const last7Days: any[] = [];
                for (let i = 6; i >= 0; i--) {
                    const d = new Date();
                    d.setDate(d.getDate() - i);
                    const dayKey = d.toLocaleDateString('en-US', { weekday: 'short' });
                    last7Days.push({ name: dayKey, Sales: 0, Purchases: 0, date: d });
                }
                
                processedSales.forEach(s => {
                    const saleDate = s.date.toDate();
                    const day = last7Days.find(d => d.date.toDateString() === saleDate.toDateString());
                    if (day) day.Sales += s.amount;
                });

                processedPurchases.forEach(p => {
                    const purchaseDate = p.date.toDate();
                    const day = last7Days.find(d => d.date.toDateString() === purchaseDate.toDateString());
                    if (day) day.Purchases += p.amount;
                });
                
                setChartData(last7Days);

            } catch (error) {
                console.error("Error fetching dashboard data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <div className="p-8 text-center text-[--text-secondary]">Loading dashboard...</div>
    }

    return (
        <div className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Today's Revenue" value={`₹${todayStats.revenue.toLocaleString('en-IN')}`} icon={<ArrowUpRightIcon />} />
                <StatCard title="Today's Expenses" value={`₹${todayStats.expenses.toLocaleString('en-IN')}`} icon={<ArrowUpRightIcon />} />
                <StatCard title="Today's Load Sold" value={`${todayStats.loadSold} tons`} icon={<TruckIcon />} />
                <StatCard title="Today's Load Purchased" value={`${todayStats.loadPurchased} tons`} icon={<TruckIcon />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <PerformanceChart data={chartData} />
                </div>
                <div className="lg:col-span-1">
                    <RecentActivity sales={recentSales} purchases={recentPurchases} />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
