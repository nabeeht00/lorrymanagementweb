// FIX: Update Timestamp import for Firebase v9+ compatibility.
import { Timestamp } from "firebase/firestore";

export interface VehicleBrand {
    id?: string;
    name: string;
}

export interface Vehicle {
    id?: string;
    registrationNumber: string;
    brandId: string;
    brandName?: string; // Denormalized for display
    model: string;
    capacity: number; // in tons
}

export interface Driver {
    id?: string;
    name: string;
    licenseNumber: string;
    phone: string;
}

export interface Customer {
    id?: string;
    name: string;
    contactPerson: string;
    phone: string;
}

export interface Supplier {
    id?: string;
    name: string;
    location: string;
    materialType: string;
}

export interface Sale {
    id?: string;
    invoiceNumber: string;
    // FIX: Use `Timestamp` type from v9 SDK.
    date: Timestamp;
    vehicleId: string;
    driverId: string;
    customerId: string;
    supplierId: string;
    loadQuantity: number; // in tons
    amount: number;
    
    // Denormalized data for easy reporting
    vehicleRegNumber?: string;
    driverName?: string;
    customerName?: string;
    supplierName?: string;
}

export interface Purchase {
    id?: string;
    purchaseInvoiceNumber: string;
    // FIX: Use `Timestamp` type from v9 SDK.
    date: Timestamp;
    vehicleId: string;
    driverId: string;
    supplierId: string;
    materialType: string;
    loadQuantity: number; // in tons
    amount: number;
    
    // Denormalized data for easy reporting
    vehicleRegNumber?: string;
    driverName?: string;
    supplierName?: string;
}

export interface User {
    id?: string;
    name: string;
    email: string;
    password?: string; // Note: Storing plaintext passwords is not secure. Use Firebase Auth in production.
    role: 'admin' | 'user';
    theme?: 'light' | 'dark';
}
