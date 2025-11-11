import React, { useState, useEffect, useCallback } from 'react';
import { Sale, Vehicle, Driver, Customer, Supplier } from '../types';
// FIX: Update Timestamp import for Firebase v8 compatibility.
import { getCollection, addDocument, updateDocument, deleteDocument, getNextInvoiceNumber, Timestamp } from '../services/firebase';
import { PlusIcon } from './Icons';
import Invoice from './Invoice';

// Reusable Modal Component
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title: string;
    size?: 'md' | 'lg' | 'xl';
}
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, title, size = 'lg' }) => {
    if (!isOpen) return null;
    
    const sizeClasses = {
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center" onClick={onClose}>
            <div className={`bg-[--card-background] rounded-lg shadow-xl p-6 w-full ${sizeClasses[size]}`} onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-[--text-primary]">{title}</h2>
                    <button onClick={onClose} className="text-[--text-secondary] hover:text-[--text-primary] text-3xl leading-none">&times;</button>
                </div>
                {children}
            </div>
        </div>
    );
};

// Helper to format date object to YYYY-MM-DD in local timezone
const toLocalDateString = (date: Date) => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
};


// Sale Form
interface SaleFormProps {
    sale: Partial<Sale> | null;
    onSave: (sale: Omit<Sale, 'id'>) => void;
    onCancel: () => void;
    vehicles: Vehicle[];
    drivers: Driver[];
    customers: Customer[];
    suppliers: Supplier[];
}
const SaleForm: React.FC<SaleFormProps> = ({ sale, onSave, onCancel, vehicles, drivers, customers, suppliers }) => {
    const [formData, setFormData] = useState({
        date: sale?.date ? toLocalDateString((sale.date as any).toDate()) : toLocalDateString(new Date()),
        invoiceNumber: sale?.invoiceNumber || '',
        vehicleId: sale?.vehicleId || '',
        driverId: sale?.driverId || '',
        customerId: sale?.customerId || '',
        supplierId: sale?.supplierId || '',
        loadQuantity: sale?.loadQuantity || 0,
        amount: sale?.amount || 0,
    });
    
    useEffect(() => {
        setFormData({
            date: sale?.date ? toLocalDateString((sale.date as any).toDate()) : toLocalDateString(new Date()),
            invoiceNumber: sale?.invoiceNumber || '',
            vehicleId: sale?.vehicleId || '',
            driverId: sale?.driverId || '',
            customerId: sale?.customerId || '',
            supplierId: sale?.supplierId || '',
            loadQuantity: sale?.loadQuantity || 0,
            amount: sale?.amount || 0,
        });
    }, [sale]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: (name === 'loadQuantity' || name === 'amount') ? Number(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Timezone fix: Ensure date is parsed in local time, not UTC.
        // new Date('YYYY-MM-DD') is parsed as UTC midnight, which can be the previous day locally.
        const [year, month, day] = formData.date.split('-').map(Number);
        // Month is 0-indexed in JavaScript Date constructor.
        const localDate = new Date(year, month - 1, day);
        onSave({ ...formData, date: Timestamp.fromDate(localDate) });
    };

    const inputClass = "mt-1 block w-full px-3 py-2 border border-[--input-border] bg-[--input-bg] rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 text-[--text-primary]";

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="text-sm font-medium text-[--text-secondary]">Date</label><input type="date" name="date" value={formData.date} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Invoice Number</label><input type="text" name="invoiceNumber" value={formData.invoiceNumber} readOnly className={`${inputClass} bg-gray-100 dark:bg-gray-600 cursor-not-allowed`} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Vehicle</label><select name="vehicleId" value={formData.vehicleId} onChange={handleChange} required className={inputClass}><option value="">Select Vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.registrationNumber} - {v.model}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Driver</label><select name="driverId" value={formData.driverId} onChange={handleChange} required className={inputClass}><option value="">Select Driver</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Customer</label><select name="customerId" value={formData.customerId} onChange={handleChange} required className={inputClass}><option value="">Select Customer</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Supplier</label><select name="supplierId" value={formData.supplierId} onChange={handleChange} required className={inputClass}><option value="">Select Supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Load Quantity (tons)</label><input type="number" name="loadQuantity" value={formData.loadQuantity} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Amount</label><input type="number" name="amount" value={formData.amount} onChange={handleChange} required className={inputClass} /></div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">Save Sale</button>
            </div>
        </form>
    );
};

// Main Sales Component
const Sales: React.FC = () => {
    const [sales, setSales] = useState<Sale[]>([]);
    const [masters, setMasters] = useState<{vehicles: Vehicle[], drivers: Driver[], customers: Customer[], suppliers: Supplier[]}>({ vehicles: [], drivers: [], customers: [], suppliers: [] });
    const [loading, setLoading] = useState(true);
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [editingSale, setEditingSale] = useState<Partial<Sale> | null>(null);
    const [selectedSaleForInvoice, setSelectedSaleForInvoice] = useState<Sale | null>(null);
    const [isAdding, setIsAdding] = useState(false);


    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [salesData, vehicles, drivers, customers, suppliers] = await Promise.all([
                getCollection<Sale>('sales'),
                getCollection<Vehicle>('vehicles'),
                getCollection<Driver>('drivers'),
                getCollection<Customer>('customers'),
                getCollection<Supplier>('suppliers'),
            ]);
            
            const processedSales = salesData.map(s => {
                let date = s.date;
                if (date && !(date instanceof Timestamp)) {
                    const jsDate = (date as any).toDate ? (date as any).toDate() : new Date(date as any);
                    date = Timestamp.fromDate(jsDate);
                } else if (!date) {
                    date = Timestamp.now();
                }
                return { ...s, date };
            });

            setSales(processedSales.sort((a,b) => (b.date as any).toMillis() - (a.date as any).toMillis()));
            setMasters({ vehicles, drivers, customers, suppliers });
        } catch (error) {
            console.error("Failed to fetch data:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenFormModal = async (sale: Sale | null = null) => {
        if (sale) {
            setEditingSale(sale);
            setIsFormModalOpen(true);
        } else {
            setIsAdding(true);
            try {
                const newInvoiceNumber = await getNextInvoiceNumber('sale');
                setEditingSale({ invoiceNumber: newInvoiceNumber, date: Timestamp.now() });
                setIsFormModalOpen(true);
            } catch (error) {
                console.error("Failed to get next invoice number:", error);
                // Optionally: show an error message to the user
            } finally {
                setIsAdding(false);
            }
        }
    };
    
    const handleOpenInvoiceModal = (sale: Sale) => {
        setSelectedSaleForInvoice(sale);
        setIsInvoiceModalOpen(true);
    };

    const handleCloseModals = () => {
        setIsFormModalOpen(false);
        setIsInvoiceModalOpen(false);
        setEditingSale(null);
        setSelectedSaleForInvoice(null);
    };

    const handleSaveSale = async (saleData: Omit<Sale, 'id'>) => {
        try {
            const vehicle = masters.vehicles.find(v => v.id === saleData.vehicleId);
            const driver = masters.drivers.find(d => d.id === saleData.driverId);
            const customer = masters.customers.find(c => c.id === saleData.customerId);
            const supplier = masters.suppliers.find(s => s.id === saleData.supplierId);

            const enrichedData: Omit<Sale, 'id'> = {
                ...saleData,
                vehicleRegNumber: vehicle?.registrationNumber,
                driverName: driver?.name,
                customerName: customer?.name,
                supplierName: supplier?.name,
            };

            if (editingSale && editingSale.id) {
                await updateDocument('sales', editingSale.id, enrichedData);
            } else {
                await addDocument('sales', enrichedData);
            }
            fetchData();
            handleCloseModals();
        } catch (error) {
            console.error("Failed to save sale:", error);
        }
    };
    
    const handleDeleteSale = async (id: string) => {
        if (window.confirm("Are you sure you want to delete this sale record?")) {
            try {
                await deleteDocument('sales', id);
                fetchData();
            } catch (error) {
                console.error("Failed to delete sale:", error);
            }
        }
    };
    
    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-[--text-primary]">Manage Sales</h1>
                <button onClick={() => handleOpenFormModal()} disabled={isAdding} className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover] disabled:opacity-50 disabled:cursor-wait">
                    <PlusIcon /> {isAdding ? 'Preparing...' : 'Add Sale'}
                </button>
            </div>
            {loading ? <p className="text-[--text-secondary]">Loading sales...</p> : (
                <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-[--card-shadow] overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-[--table-header-bg] border-b border-[--card-border]">
                            <tr>
                                {['Invoice #', 'Date', 'Vehicle', 'Driver', 'Customer', 'Amount', 'Actions'].map(h => <th key={h} className="p-4 text-sm font-semibold text-[--text-secondary]">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {sales.map(s => (
                                <tr key={s.id} className="border-b border-[--card-border] last:border-b-0">
                                    <td className="p-4 font-medium text-[--text-primary]">{s.invoiceNumber}</td>
                                    <td className="p-4 text-[--text-secondary]">{(s.date as any).toDate().toLocaleDateString()}</td>
                                    <td className="p-4 text-[--text-secondary]">{s.vehicleRegNumber || 'N/A'}</td>
                                    <td className="p-4 text-[--text-secondary]">{s.driverName || 'N/A'}</td>
                                    <td className="p-4 text-[--text-secondary]">{s.customerName || 'N/A'}</td>
                                    <td className="p-4 font-medium text-[--text-primary]">₹{(s.amount || 0).toLocaleString('en-IN')}</td>
                                    <td className="p-4 flex gap-4">
                                        <button onClick={() => handleOpenInvoiceModal(s)} className="text-green-600 hover:underline text-sm font-semibold">View Invoice</button>
                                        <button onClick={() => handleOpenFormModal(s)} className="text-blue-600 hover:underline text-sm font-semibold">Edit</button>
                                        <button onClick={() => handleDeleteSale(s.id!)} className="text-red-600 hover:underline text-sm font-semibold">Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Modal isOpen={isFormModalOpen} onClose={handleCloseModals} title={editingSale?.id ? "Edit Sale" : "Add New Sale"}>
                <SaleForm sale={editingSale} onSave={handleSaveSale} onCancel={handleCloseModals} {...masters} />
            </Modal>
             <Modal isOpen={isInvoiceModalOpen} onClose={handleCloseModals} title="Sale Invoice" size="xl">
                {selectedSaleForInvoice && <Invoice sale={selectedSaleForInvoice} />}
            </Modal>
        </div>
    );
};

export default Sales;
