import React, { useState, useEffect, useCallback } from 'react';
import type { Vehicle, VehicleBrand } from '../types';
import { getCollection, addDocument, updateDocument, deleteDocument } from '../services/firebase';
import { PlusIcon } from './Icons';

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

// Vehicle Form Component
interface VehicleFormProps {
    vehicle?: Vehicle | null;
    onSave: (vehicle: Omit<Vehicle, 'id' | 'brandName'>) => void;
    onCancel: () => void;
    brands: VehicleBrand[];
}

const VehicleForm: React.FC<VehicleFormProps> = ({ vehicle, onSave, onCancel, brands }) => {
    const [formData, setFormData] = useState({
        registrationNumber: vehicle?.registrationNumber || '',
        brandId: vehicle?.brandId || '',
        model: vehicle?.model || '',
        capacity: vehicle?.capacity || 0,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'capacity' ? Number(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const inputClass = "mt-1 block w-full px-3 py-2 border border-[--input-border] bg-[--input-bg] rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 text-[--text-primary]";

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Registration Number</label>
                <input type="text" name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} required className={inputClass}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Brand</label>
                <select name="brandId" value={formData.brandId} onChange={handleChange} required className={inputClass}>
                    <option value="">Select a brand</option>
                    {brands.map(brand => (
                        <option key={brand.id} value={brand.id!}>{brand.name}</option>
                    ))}
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Model</label>
                <input type="text" name="model" value={formData.model} onChange={handleChange} required className={inputClass}/>
            </div>
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Capacity (tons)</label>
                <input type="number" name="capacity" value={formData.capacity} onChange={handleChange} required className={inputClass}/>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">Save Vehicle</button>
            </div>
        </form>
    );
};

const Vehicles: React.FC = () => {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [brands, setBrands] = useState<VehicleBrand[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [vehicleData, brandData] = await Promise.all([
                getCollection<Vehicle>('vehicles'),
                getCollection<VehicleBrand>('vehicleBrands')
            ]);
            setVehicles(vehicleData);
            setBrands(brandData);
        } catch (e) {
            console.error("Failed to fetch vehicles and brands:", e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (vehicle: Vehicle | null = null) => {
        setEditingVehicle(vehicle);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingVehicle(null);
    };

    const handleSaveVehicle = async (vehicleData: Omit<Vehicle, 'id' | 'brandName'>) => {
        try {
            const brand = brands.find(b => b.id === vehicleData.brandId);
            const dataToSave = {
                ...vehicleData,
                brandName: brand?.name || 'Unknown'
            };

            if (editingVehicle && editingVehicle.id) {
                await updateDocument('vehicles', editingVehicle.id, dataToSave);
            } else {
                await addDocument('vehicles', dataToSave);
            }
            fetchData();
            handleCloseModal();
        } catch (e) {
            console.error("Failed to save vehicle:", e);
        }
    };

    const handleDeleteVehicle = async (id: string) => {
        if (window.confirm("Are you sure you want to delete this vehicle?")) {
            try {
                await deleteDocument('vehicles', id);
                fetchData();
            } catch (e) {
                console.error("Failed to delete vehicle:", e);
            }
        }
    };

    return (
        <>
            <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-[--card-shadow] overflow-hidden">
                 <div className="flex justify-between items-center p-4 border-b border-[--card-border]">
                    <h2 className="text-xl font-bold text-[--text-primary]">Vehicles</h2>
                    <button onClick={() => handleOpenModal()} className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">
                        <PlusIcon />
                        Add Vehicle
                    </button>
                </div>

                {loading ? <p className="p-4 text-[--text-secondary]">Loading vehicles...</p> : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[--table-header-bg] border-b border-[--card-border]">
                                <tr>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Reg. Number</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Brand</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Model</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Capacity</th>
                                    <th className="p-4 text-sm font-semibold text-[--text-secondary]">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {vehicles.map(vehicle => (
                                    <tr key={vehicle.id} className="border-b border-[--card-border] last:border-b-0">
                                        <td className="p-4 font-medium text-[--text-primary]">{vehicle.registrationNumber}</td>
                                        <td className="p-4 text-[--text-secondary]">{brands.find(b => b.id === vehicle.brandId)?.name || vehicle.brandName}</td>
                                        <td className="p-4 text-[--text-secondary]">{vehicle.model}</td>
                                        <td className="p-4 text-[--text-secondary]">{vehicle.capacity} tons</td>
                                        <td className="p-4 flex gap-2">
                                            <button onClick={() => handleOpenModal(vehicle)} className="text-blue-600 hover:underline text-sm font-semibold">Edit</button>
                                            <button onClick={() => handleDeleteVehicle(vehicle.id!)} className="text-red-600 hover:underline text-sm font-semibold">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}>
                <VehicleForm vehicle={editingVehicle} onSave={handleSaveVehicle} onCancel={handleCloseModal} brands={brands} />
            </Modal>
        </>
    );
};

export default Vehicles;