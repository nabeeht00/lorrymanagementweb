import React, { useState, useEffect, useCallback } from 'react';
import type { Driver, Customer, Supplier, VehicleBrand } from '../types';
import { getCollection, addDocument, updateDocument, deleteDocument } from '../services/firebase';
import { PlusIcon } from './Icons';
import Vehicles from './Vehicles';

// Reusable Modal Component
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title: string;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, title }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-[--card-background] rounded-lg shadow-xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-[--text-primary]">{title}</h2>
                    <button onClick={onClose} className="text-[--text-secondary] hover:text-[--text-primary] text-3xl leading-none">&times;</button>
                </div>
                {children}
            </div>
        </div>
    );
};

// --- Generic Master Data Management Component ---
interface MasterDataProps<T extends { id?: string }> {
    collectionName: string;
    columns: { key: keyof T; header: string }[];
    itemSingular: string;
    itemPlural: string;
    FormComponent: React.FC<{ item: T | null; onSave: (item: Omit<T, 'id'>) => void; onCancel: () => void; }>;
}

function MasterData<T extends { id?: string }>({ collectionName, columns, itemSingular, itemPlural, FormComponent }: MasterDataProps<T>) {
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<T | null>(null);

    const fetchItems = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getCollection<T>(collectionName);
            setItems(data);
        } catch (error) {
            console.error(`Failed to fetch ${itemPlural}:`, error);
        } finally {
            setLoading(false);
        }
    }, [collectionName, itemPlural]);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const handleOpenModal = (item: T | null = null) => {
        setEditingItem(item);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingItem(null);
    };

    const handleSaveItem = async (itemData: Omit<T, 'id'>) => {
        try {
            if (editingItem && editingItem.id) {
                // FIX: Cast `itemData` to `Partial<T>` to resolve TypeScript error.
                // TypeScript can have difficulty proving that `Omit<T, 'id'>` is assignable to `Partial<T>` for a generic `T`.
                await updateDocument(collectionName, editingItem.id, itemData as Partial<T>);
            } else {
                await addDocument(collectionName, itemData);
            }
            fetchItems();
            handleCloseModal();
        } catch (error) {
            console.error(`Failed to save ${itemSingular}:`, error);
        }
    };

    const handleDeleteItem = async (id: string) => {
        if (window.confirm(`Are you sure you want to delete this ${itemSingular}?`)) {
            try {
                await deleteDocument(collectionName, id);
                fetchItems();
            } catch (error) {
                console.error(`Failed to delete ${itemSingular}:`, error);
            }
        }
    };

    return (
        <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-[--card-shadow] overflow-hidden">
             <div className="flex justify-between items-center p-4 border-b border-[--card-border]">
                <h2 className="text-xl font-bold text-[--text-primary]">{itemPlural}</h2>
                <button onClick={() => handleOpenModal()} className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">
                    <PlusIcon />
                    Add {itemSingular}
                </button>
            </div>
            {loading ? <p className="p-4 text-[--text-secondary]">Loading {itemPlural.toLowerCase()}...</p> : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-[--table-header-bg]">
                            <tr>
                                {columns.map(col => <th key={String(col.key)} className="p-4 text-sm font-semibold text-[--text-secondary]">{col.header}</th>)}
                                <th className="p-4 text-sm font-semibold text-[--text-secondary]">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {items.map(item => (
                                <tr key={item.id} className="border-t border-[--card-border]">
                                    {columns.map(col => <td key={String(col.key)} className="p-4 text-[--text-secondary]"><span className={columns.indexOf(col) === 0 ? 'font-medium text-[--text-primary]' : ''}>{String(item[col.key])}</span></td>)}
                                    <td className="p-4 flex gap-2">
                                        <button onClick={() => handleOpenModal(item)} className="text-blue-600 hover:underline text-sm font-semibold">Edit</button>
                                        <button onClick={() => handleDeleteItem(item.id!)} className="text-red-600 hover:underline text-sm font-semibold">Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingItem ? `Edit ${itemSingular}` : `Add New ${itemSingular}`}>
                <FormComponent item={editingItem} onSave={handleSaveItem} onCancel={handleCloseModal} />
            </Modal>
        </div>
    );
}

// --- Form Components ---
const inputClass = "mt-1 block w-full px-3 py-2 border border-[--input-border] bg-[--input-bg] rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 text-[--text-primary]";
const FormButtons: React.FC<{ onCancel: () => void; submitText: string }> = ({ onCancel, submitText }) => (
    <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
        <button type="submit" className="px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">{submitText}</button>
    </div>
);

const DriverForm: React.FC<{ item: Driver | null; onSave: (item: Omit<Driver, 'id'>) => void; onCancel: () => void; }> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState({ name: item?.name || '', licenseNumber: item?.licenseNumber || '', phone: item?.phone || '' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave(formData); };
    return <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium text-[--text-secondary]">Name</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">License Number</label><input type="text" name="licenseNumber" value={formData.licenseNumber} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">Phone</label><input type="text" name="phone" value={formData.phone} onChange={handleChange} required className={inputClass}/></div>
        <FormButtons onCancel={onCancel} submitText="Save Driver" />
    </form>;
};

const CustomerForm: React.FC<{ item: Customer | null; onSave: (item: Omit<Customer, 'id'>) => void; onCancel: () => void; }> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState({ name: item?.name || '', contactPerson: item?.contactPerson || '', phone: item?.phone || '' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave(formData); };
    return <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium text-[--text-secondary]">Name</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">Contact Person</label><input type="text" name="contactPerson" value={formData.contactPerson} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">Phone</label><input type="text" name="phone" value={formData.phone} onChange={handleChange} required className={inputClass}/></div>
        <FormButtons onCancel={onCancel} submitText="Save Customer" />
    </form>;
};

const SupplierForm: React.FC<{ item: Supplier | null; onSave: (item: Omit<Supplier, 'id'>) => void; onCancel: () => void; }> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState({ name: item?.name || '', location: item?.location || '', materialType: item?.materialType || '' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave(formData); };
    return <form onSubmit={handleSubmit} className="space-y-4">
        <div><label className="block text-sm font-medium text-[--text-secondary]">Name</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">Location</label><input type="text" name="location" value={formData.location} onChange={handleChange} required className={inputClass}/></div>
        <div><label className="block text-sm font-medium text-[--text-secondary]">Material Type</label><input type="text" name="materialType" value={formData.materialType} onChange={handleChange} required className={inputClass}/></div>
        <FormButtons onCancel={onCancel} submitText="Save Supplier" />
    </form>;
};

const BrandForm: React.FC<{ item: VehicleBrand | null; onSave: (item: Omit<VehicleBrand, 'id'>) => void; onCancel: () => void; }> = ({ item, onSave, onCancel }) => {
    const [formData, setFormData] = useState({ name: item?.name || '' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); onSave(formData); };
    return <form onSubmit={handleSubmit} className="space-y-4">
        <div>
            <label className="block text-sm font-medium text-[--text-secondary]">Brand Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass}/>
        </div>
        <FormButtons onCancel={onCancel} submitText="Save Brand" />
    </form>;
};


// --- Main Masters Component (Refactored with Tabs) ---
const Masters: React.FC = () => {
    const [activeTab, setActiveTab] = useState('Vehicles');

    const tabs = ['Vehicles', 'Vehicle Brands', 'Drivers', 'Customers', 'Suppliers'];
    
    const activeTabClass = 'border-b-2 border-[--primary-color] text-[--primary-color]';
    const inactiveTabClass = 'border-b-2 border-transparent text-[--text-secondary] hover:text-[--text-primary]';

    return (
        <div className="p-8">
            <div className="mb-6">
                <div className="border-b border-[--card-border]">
                    <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                        {tabs.map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`whitespace-nowrap py-4 px-1 text-sm font-medium ${activeTab === tab ? activeTabClass : inactiveTabClass}`}
                                aria-current={activeTab === tab ? 'page' : undefined}
                            >
                                {tab}
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

            <div className="space-y-8">
                {activeTab === 'Vehicles' && <Vehicles />}
                
                {activeTab === 'Vehicle Brands' && (
                    <MasterData<VehicleBrand>
                        collectionName="vehicleBrands"
                        columns={[{ key: 'name', header: 'Brand Name' }]}
                        itemSingular="Brand"
                        itemPlural="Vehicle Brands"
                        FormComponent={BrandForm}
                    />
                )}

                {activeTab === 'Drivers' && (
                    <MasterData<Driver>
                        collectionName="drivers"
                        columns={[{ key: 'name', header: 'Name' }, { key: 'licenseNumber', header: 'License #' }, { key: 'phone', header: 'Phone' }]}
                        itemSingular="Driver"
                        itemPlural="Drivers"
                        FormComponent={DriverForm}
                    />
                )}

                {activeTab === 'Customers' && (
                     <MasterData<Customer>
                        collectionName="customers"
                        columns={[{ key: 'name', header: 'Name' }, { key: 'contactPerson', header: 'Contact Person' }, { key: 'phone', header: 'Phone' }]}
                        itemSingular="Customer"
                        itemPlural="Customers"
                        FormComponent={CustomerForm}
                    />
                )}

                {activeTab === 'Suppliers' && (
                    <MasterData<Supplier>
                        collectionName="suppliers"
                        columns={[{ key: 'name', header: 'Name' }, { key: 'location', header: 'Location' }, { key: 'materialType', header: 'Material' }]}
                        itemSingular="Supplier"
                        itemPlural="Suppliers"
                        FormComponent={SupplierForm}
                    />
                )}
            </div>
        </div>
    );
};

export default Masters;