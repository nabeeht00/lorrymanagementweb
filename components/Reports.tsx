import React, { useEffect, useState } from 'react';
// FIX: Update Timestamp import for Firebase v8 compatibility.
import { getCollection, Timestamp } from '../services/firebase';
import type { Sale, Purchase } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useTheme } from '../App';

const StatCard: React.FC<{ title: string; value: string; description: string; color: 'green' | 'red' | 'blue' }> = ({ title, value, description, color }) => {
    const colorClasses = {
        green: 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300',
        red: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300',
        blue: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300',
    };
    const textColors = {
        green: 'text-green-700 dark:text-green-300',
        red: 'text-red-700 dark:text-red-300',
        blue: 'text-blue-700 dark:text-blue-300',
    }

    return (
        <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border]">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${colorClasses[color]}`}>
                {/* Placeholder for an icon */}
                <span className="text-2xl font-bold">∑</span>
            </div>
            <p className="text-base font-medium text-[--text-secondary] mt-4">{title}</p>
            <p className={`text-4xl font-bold mt-1 ${textColors[color]}`}>{value}</p>
            <p className="text-sm text-[--text-secondary] mt-2">{description}</p>
        </div>
    );
};


const Reports: React.FC = () => {
    const [summary, setSummary] = useState({ revenue: 0, expenses: 0, profit: 0, salesCount: 0, purchaseCount: 0 });
    const [monthlyData, setMonthlyData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { theme } = useTheme();

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [sales, purchases] = await Promise.all([
                    getCollection<Sale>('sales'),
                    getCollection<Purchase>('purchases'),
                ]);

                const revenue = sales.reduce((acc, s) => acc + (s.amount || 0), 0);
                const expenses = purchases.reduce((acc, p) => acc + (p.amount || 0), 0);
                
                setSummary({
                    revenue,
                    expenses,
                    profit: revenue - expenses,
                    salesCount: sales.length,
                    purchaseCount: purchases.length,
                });

                // Process data for monthly chart
                const dataByMonth: {[key: string]: {revenue: number, expenses: number}} = {};
                
                const processDate = (itemDate: any): Date => {
                    if (itemDate instanceof Timestamp) {
                        return itemDate.toDate();
                    }
                    // Fallback for cases where it might be a plain object
                    if (itemDate && typeof itemDate.seconds === 'number') {
                        return new Date(itemDate.seconds * 1000);
                    }
                    // If it's already a Date object or a string, try to parse
                    return new Date(itemDate);
                }

                sales.forEach(s => {
                    if (!s.date) return;
                    const month = processDate(s.date).toLocaleString('default', { month: 'short', year: '2-digit' });
                    if (!dataByMonth[month]) dataByMonth[month] = { revenue: 0, expenses: 0 };
                    dataByMonth[month].revenue += s.amount;
                });
                
                purchases.forEach(p => {
                    if (!p.date) return;
                    const month = processDate(p.date).toLocaleString('default', { month: 'short', year: '2-digit' });
                    if (!dataByMonth[month]) dataByMonth[month] = { revenue: 0, expenses: 0 };
                    dataByMonth[month].expenses += p.amount;
                });

                const chartData = Object.keys(dataByMonth).map(month => ({
                    name: month,
                    Revenue: dataByMonth[month].revenue,
                    Expenses: dataByMonth[month].expenses,
                })).sort((a,b) => new Date(`1 ${a.name}`) > new Date(`1 ${b.name}`) ? 1 : -1);

                setMonthlyData(chartData);

            } catch (error) {
                console.error("Failed to generate report:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    if (loading) {
        return <div className="p-8 text-center text-[--text-secondary]">Generating financial summary...</div>;
    }

    return (
        <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="Total Revenue" value={`₹${summary.revenue.toLocaleString('en-IN')}`} description={`From ${summary.salesCount} sales`} color="green" />
                <StatCard title="Total Expenses" value={`₹${summary.expenses.toLocaleString('en-IN')}`} description={`From ${summary.purchaseCount} purchases`} color="red" />
                <StatCard title="Net Profit" value={`₹${summary.profit.toLocaleString('en-IN')}`} description="Revenue minus Expenses" color="blue" />
            </div>

            <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border] h-96 mb-8">
                <h3 className="text-lg font-semibold text-[--text-primary] mb-4">Monthly Performance</h3>
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyData} margin={{ top: 20, right: 0, left: -20, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--card-border)" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)' }} tickFormatter={(value) => `₹${Number(value)/1000}k`} />
                        <Tooltip
                            cursor={{fill: 'rgba(125, 125, 125, 0.1)'}}
                            contentStyle={{ 
                                backgroundColor: 'var(--card-background)', 
                                border: '1px solid var(--card-border)',
                                color: 'var(--text-primary)'
                            }} 
                         />
                        <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
                        <Bar dataKey="Revenue" fill="#16A34A" barSize={20} radius={[10, 10, 0, 0]} />
                        <Bar dataKey="Expenses" fill="#DC2626" barSize={20} radius={[10, 10, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Monthly Sales Table */}
                <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border]">
                    <h3 className="text-lg font-semibold text-[--text-primary] mb-4">Monthly Sales Summary</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[--table-header-bg]">
                                <tr>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Month</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary] text-right">Total Sales</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyData.map(month => (
                                    <tr key={month.name} className="border-t border-[--card-border]">
                                        <td className="p-4 font-medium text-[--text-primary]">{month.name}</td>
                                        <td className="p-4 text-green-600 font-semibold text-right">₹{month.Revenue.toLocaleString('en-IN')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Monthly Purchases Table */}
                <div className="bg-[--card-background] p-6 rounded-2xl border border-[--card-border]">
                    <h3 className="text-lg font-semibold text-[--text-primary] mb-4">Monthly Purchases Summary</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[--table-header-bg]">
                                <tr>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Month</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary] text-right">Total Purchases</th>
                                </tr>
                            </thead>
                            <tbody>
                                {monthlyData.map(month => (
                                    <tr key={month.name} className="border-t border-[--card-border]">
                                        <td className="p-4 font-medium text-[--text-primary]">{month.name}</td>
                                        <td className="p-4 text-red-600 font-semibold text-right">₹{month.Expenses.toLocaleString('en-IN')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Reports;
