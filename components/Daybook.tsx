import React, { useState, useEffect, useCallback } from 'react';
import { Sale, Purchase } from '../types';
import { getTransactionsForDate } from '../services/firebase';
// FIX: The Timestamp type is not needed here as it's handled within the service.

const Daybook: React.FC = () => {
    const [date, setDate] = useState(new Date());
    const [transactions, setTransactions] = useState<{ sales: Sale[], purchases: Purchase[] }>({ sales: [], purchases: [] });
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async (selectedDate: Date) => {
        setLoading(true);
        try {
            const data = await getTransactionsForDate(selectedDate);
            setTransactions(data);
        } catch (error) {
            console.error("Failed to fetch daybook data:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData(date);
    }, [date, fetchData]);

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDate(new Date(e.target.value));
    };
    
    const totalSales = transactions.sales.reduce((sum, s) => sum + s.amount, 0);
    const totalPurchases = transactions.purchases.reduce((sum, p) => sum + p.amount, 0);
    const netBalance = totalSales - totalPurchases;

    const TransactionTable: React.FC<{ title: string; items: (Sale | Purchase)[]; type: 'sale' | 'purchase' }> = ({ title, items, type }) => (
        <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-sm overflow-hidden">
            <h2 className={`text-xl font-bold p-4 border-b border-[--card-border] ${type === 'sale' ? 'text-green-600' : 'text-red-600'}`}>{title}</h2>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-[--table-header-bg] border-b border-[--card-border]">
                        <tr>
                            <th className="p-4 text-sm font-semibold text-[--text-secondary]">
                                {type === 'sale' ? 'Invoice #' : 'Invoice #'}
                            </th>
                            <th className="p-4 text-sm font-semibold text-[--text-secondary]">
                                {type === 'sale' ? 'Customer' : 'Supplier'}
                            </th>
                            <th className="p-4 text-sm font-semibold text-[--text-secondary]">Vehicle</th>
                            <th className="p-4 text-sm font-semibold text-[--text-secondary] text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.length > 0 ? items.map(item => (
                            <tr key={item.id} className="border-b border-[--card-border] last:border-b-0">
                                <td className="p-4 font-medium text-[--text-primary]">
                                    {'invoiceNumber' in item ? item.invoiceNumber : item.purchaseInvoiceNumber}
                                </td>
                                <td className="p-4 text-[--text-secondary]">
                                    {'customerName' in item ? item.customerName : item.supplierName}
                                </td>
                                <td className="p-4 text-[--text-secondary]">{item.vehicleRegNumber || 'N/A'}</td>
                                <td className="p-4 font-medium text-[--text-primary] text-right">₹{item.amount.toLocaleString('en-IN')}</td>
                            </tr>
                        )) : (
                            <tr><td colSpan={4} className="p-4 text-center text-[--text-secondary]">No transactions for this day.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-[--text-primary]">Daybook</h1>
                <input
                    type="date"
                    value={date.toISOString().split('T')[0]}
                    onChange={handleDateChange}
                    className="px-3 py-2 border border-[--input-border] bg-[--input-bg] rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500"
                />
            </div>

            {loading ? <p>Loading transactions...</p> : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                        <div className="p-4 bg-green-100 dark:bg-green-900/50 rounded-lg">
                            <h3 className="text-sm font-medium text-green-800 dark:text-green-200">Total Income (Sales)</h3>
                            <p className="text-2xl font-bold text-green-700 dark:text-green-300">₹{totalSales.toLocaleString('en-IN')}</p>
                        </div>
                         <div className="p-4 bg-red-100 dark:bg-red-900/50 rounded-lg">
                            <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Total Expenses (Purchases)</h3>
                            <p className="text-2xl font-bold text-red-700 dark:text-red-300">₹{totalPurchases.toLocaleString('en-IN')}</p>
                        </div>
                        <div className={`p-4 rounded-lg ${netBalance >= 0 ? 'bg-blue-100 dark:bg-blue-900/50' : 'bg-yellow-100 dark:bg-yellow-900/50'}`}>
                            <h3 className={`text-sm font-medium ${netBalance >= 0 ? 'text-blue-800 dark:text-blue-200' : 'text-yellow-800 dark:text-yellow-200'}`}>Net Balance</h3>
                            <p className={`text-2xl font-bold ${netBalance >= 0 ? 'text-blue-700 dark:text-blue-300' : 'text-yellow-700 dark:text-yellow-300'}`}>₹{netBalance.toLocaleString('en-IN')}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <TransactionTable title="Sales / Income" items={transactions.sales} type="sale" />
                        <TransactionTable title="Purchases / Expenses" items={transactions.purchases} type="purchase" />
                    </div>
                </>
            )}
        </div>
    );
};

export default Daybook;
