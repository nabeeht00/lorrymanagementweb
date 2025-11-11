import React, { useState, useEffect, useCallback } from 'react';
import { Purchase, Vehicle, Driver, Supplier } from '../types';
// FIX: Update Timestamp import for Firebase v8 compatibility.
import { getCollection, addDocument, updateDocument, deleteDocument, getNextInvoiceNumber, Timestamp } from '../services/firebase';
import { PlusIcon } from './Icons';
import PurchaseInvoice from './PurchaseInvoice';

// Reusable Modal Component
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title: string;
    size?: 'md' | 'lg' | 'xl';
}
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, title, size='lg' }) => {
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

// Purchase Form
interface PurchaseFormProps {
    purchase: Partial<Purchase> | null;
    onSave: (purchase: Omit<Purchase, 'id'>) => void;
    onCancel: () => void;
    vehicles: Vehicle[];
    drivers: Driver[];
    suppliers: Supplier[];
}
const PurchaseForm: React.FC<PurchaseFormProps> = ({ purchase, onSave, onCancel, vehicles, drivers, suppliers }) => {
    const [formData, setFormData] = useState({
        date: purchase?.date ? toLocalDateString((purchase.date as any).toDate()) : toLocalDateString(new Date()),
        purchaseInvoiceNumber: purchase?.purchaseInvoiceNumber || '',
        vehicleId: purchase?.vehicleId || '',
        driverId: purchase?.driverId || '',
        supplierId: purchase?.supplierId || '',
        materialType: purchase?.materialType || '',
        loadQuantity: purchase?.loadQuantity || 0,
        amount: purchase?.amount || 0,
    });
    
     useEffect(() => {
        setFormData({
            date: purchase?.date ? toLocalDateString((purchase.date as any).toDate()) : toLocalDateString(new Date()),
            purchaseInvoiceNumber: purchase?.purchaseInvoiceNumber || '',
            vehicleId: purchase?.vehicleId || '',
            driverId: purchase?.driverId || '',
            supplierId: purchase?.supplierId || '',
            materialType: purchase?.materialType || '',
            loadQuantity: purchase?.loadQuantity || 0,
            amount: purchase?.amount || 0,
        });
    }, [purchase]);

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
                <div><label className="text-sm font-medium text-[--text-secondary]">Purchase Invoice #</label><input type="text" name="purchaseInvoiceNumber" value={formData.purchaseInvoiceNumber} readOnly className={`${inputClass} bg-gray-100 dark:bg-gray-600 cursor-not-allowed`} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Vehicle</label><select name="vehicleId" value={formData.vehicleId} onChange={handleChange} required className={inputClass}><option value="">Select Vehicle</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.registrationNumber}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Driver</label><select name="driverId" value={formData.driverId} onChange={handleChange} required className={inputClass}><option value="">Select Driver</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Supplier</label><select name="supplierId" value={formData.supplierId} onChange={handleChange} required className={inputClass}><option value="">Select Supplier</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Material Type</label><input type="text" name="materialType" value={formData.materialType} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Load Quantity (tons)</label><input type="number" name="loadQuantity" value={formData.loadQuantity} onChange={handleChange} required className={inputClass} /></div>
                <div><label className="text-sm font-medium text-[--text-secondary]">Amount</label><input type="number" name="amount" value={formData.amount} onChange={handleChange} required className={inputClass} /></div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">Save Purchase</button>
            </div>
        </form>
    );
};

// Main Purchases Component
const Purchases: React.FC = () => {
    const [purchases, setPurchases] = useState<Purchase[]>([]);
    const [masters, setMasters] = useState<{vehicles: Vehicle[], drivers: Driver[], suppliers: Supplier[]}>({ vehicles: [], drivers: [], suppliers: [] });
    const [loading, setLoading] = useState(true);
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [editingPurchase, setEditingPurchase] = useState<Partial<Purchase> | null>(null);
    const [selectedPurchaseForInvoice, setSelectedPurchaseForInvoice] = useState<Purchase | null>(null);
    const [isAdding, setIsAdding] = useState(false);


    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [purchasesData, vehicles, drivers, suppliers] = await Promise.all([
                getCollection<Purchase>('purchases'),
                getCollection<Vehicle>('vehicles'),
                getCollection<Driver>('drivers'),
                getCollection<Supplier>('suppliers'),
            ]);
            
            const processedPurchases = purchasesData.map(p => {
                let date = p.date;
                if (date && !(date instanceof Timestamp)) {
                    const jsDate = (date as any).toDate ? (date as any).toDate() : new Date(date as any);
                    date = Timestamp.fromDate(jsDate);
                } else if (!date) {
                    date = Timestamp.now();
                }
                return { ...p, date };
            });

            setPurchases(processedPurchases.sort((a,b) => (b.date as any).toMillis() - (a.date as any).toMillis()));
            setMasters({ vehicles, drivers, suppliers });
        } catch (error) {
            console.error("Failed to fetch data:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenFormModal = async (purchase: Purchase | null = null) => {
        if (purchase) {
            setEditingPurchase(purchase);
            setIsFormModalOpen(true);
        } else {
            setIsAdding(true);
            try {
                const newInvoiceNumber = await getNextInvoiceNumber('purchase');
                setEditingPurchase({ purchaseInvoiceNumber: newInvoiceNumber, date: Timestamp.now() });
                setIsFormModalOpen(true);
            } catch (error) {
                console.error("Failed to get next purchase invoice number:", error);
            } finally {
                setIsAdding(false);
            }
        }
    };
    
    const handleOpenInvoiceModal = (purchase: Purchase) => {
        setSelectedPurchaseForInvoice(purchase);
        setIsInvoiceModalOpen(true);
    };

    const handleCloseModals = () => {
        setIsFormModalOpen(false);
        setIsInvoiceModalOpen(false);
        setEditingPurchase(null);
        setSelectedPurchaseForInvoice(null);
    };

    const handleSavePurchase = async (purchaseData: Omit<Purchase, 'id'>) => {
        try {
            const vehicle = masters.vehicles.find(v => v.id === purchaseData.vehicleId);
            const driver = masters.drivers.find(d => d.id === purchaseData.driverId);
            const supplier = masters.suppliers.find(s => s.id === purchaseData.supplierId);

            const enrichedData: Omit<Purchase, 'id'> = {
                ...purchaseData,
                vehicleRegNumber: vehicle?.registrationNumber,
                driverName: driver?.name,
                supplierName: supplier?.name,
            };

            if (editingPurchase && editingPurchase.id) {
                await updateDocument('purchases', editingPurchase.id, enrichedData);
            } else {
                await addDocument('purchases', enrichedData);
            }
            fetchData();
            handleCloseModals();
        } catch (error) {
            console.error("Failed to save purchase:", error);
        }
    };
    
    const handleDeletePurchase = async (id: string) => {
        if (window.confirm("Are you sure you want to delete this purchase record?")) {
            try {
                await deleteDocument('purchases', id);
                fetchData();
            } catch (error) {
                console.error("Failed to delete purchase:", error);
            }
        }
    };
    
    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-[--text-primary]">Manage Purchases</h1>
                <button onClick={() => handleOpenFormModal()} disabled={isAdding} className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover] disabled:opacity-50 disabled:cursor-wait">
                    <PlusIcon /> {isAdding ? 'Preparing...' : 'Add Purchase'}
                </button>
            </div>
            {loading ? <p className="text-[--text-secondary]">Loading purchases...</p> : (
                <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-[--card-shadow] overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-[--table-header-bg] border-b border-[--card-border]">
                            <tr>
                                {['Invoice #', 'Date', 'Vehicle', 'Supplier', 'Amount', 'Actions'].map(h => <th key={h} className="p-4 text-sm font-semibold text-[--text-secondary]">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {purchases.map(p => (
                                <tr key={p.id} className="border-b border-[--card-border] last:border-b-0">
                                    <td className="p-4 font-medium text-[--text-primary]">{p.purchaseInvoiceNumber}</td>
                                    <td className="p-4 text-[--text-secondary]">{(p.date as any).toDate().toLocaleDateString()}</td>
                                    <td className="p-4 text-[--text-secondary]">{p.vehicleRegNumber || 'N/A'}</td>
                                    <td className="p-4 text-[--text-secondary]">{p.supplierName || 'N/A'}</td>
                                    <td className="p-4 font-medium text-[--text-primary]">₹{(p.amount || 0).toLocaleString('en-IN')}</td>
                                    <td className="p-4 flex gap-4">
                                        <button onClick={() => handleOpenInvoiceModal(p)} className="text-green-600 hover:underline text-sm font-semibold">View Invoice</button>
                                        <button onClick={() => handleOpenFormModal(p)} className="text-blue-600 hover:underline text-sm font-semibold">Edit</button>
                                        <button onClick={() => handleDeletePurchase(p.id!)} className="text-red-600 hover:underline text-sm font-semibold">Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Modal isOpen={isFormModalOpen} onClose={handleCloseModals} title={editingPurchase?.id ? "Edit Purchase" : "Add New Purchase"}>
                <PurchaseForm purchase={editingPurchase} onSave={handleSavePurchase} onCancel={handleCloseModals} {...masters} />
            </Modal>
            <Modal isOpen={isInvoiceModalOpen} onClose={handleCloseModals} title="Purchase Invoice" size="xl">
                {selectedPurchaseForInvoice && <PurchaseInvoice purchase={selectedPurchaseForInvoice} />}
            </Modal>
        </div>
    );
};

export default Purchases;
