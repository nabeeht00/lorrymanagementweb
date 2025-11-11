// FIX: Updated imports and functions to use Firebase v9+ modular API.
import { initializeApp } from "firebase/app";
import {
    getFirestore,
    collection,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    where,
    Timestamp,
    getCountFromServer,
    runTransaction,
} from "firebase/firestore";

import { Sale, Purchase, User } from "../types";

const firebaseConfig = {
  apiKey: "AIzaSyDsa0SQn24F7HkZmtOUwriWpSl_hb7xT3A",
  authDomain: "lorry-management-937b4.firebaseapp.com",
  projectId: "lorry-management-937b4",
  storageBucket: "lorry-management-937b4.firebasestorage.app",
  messagingSenderId: "877702502616",
  appId: "1:877702502616:web:423e9ce90af69577289fad",
  measurementId: "G-3DE3HG31GD"
};

// FIX: Updated initialization for Firebase v9+.
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
// FIX: Export Timestamp from the v9 SDK for use in other files.
export { Timestamp };

// Generic CRUD operations

// FIX: Replaced v8 `.collection(...).get()` with v9 `getDocs(collection(...))`.
export const getCollection = async <T,>(collectionName: string): Promise<T[]> => {
    const querySnapshot = await getDocs(collection(db, collectionName));
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T));
};

// FIX: Replaced v8 `.collection(...).doc(...).get()` with v9 `getDoc(doc(...))`.
export const getDocument = async <T,>(collectionName: string, id: string): Promise<T | null> => {
    const docRef = doc(db, collectionName, id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as T;
    } else {
        return null;
    }
}

// FIX: Replaced v8 `.collection(...).add(...)` with v9 `addDoc(collection(...))`.
export const addDocument = async <T extends object>(collectionName: string, data: T) => {
    // Firestore's add method works with object types.
    return await addDoc(collection(db, collectionName), data);
};

// FIX: Replaced v8 `.collection(...).doc(...).update(...)` with v9 `updateDoc(doc(...))`.
export const updateDocument = async <T extends object>(collectionName: string, id: string, data: Partial<T>) => {
    const docRef = doc(db, collectionName, id);
    // Firestore's update method works with object types.
    // FIX: Cast `data` to `any` to resolve a complex TypeScript error with generics
    // where `Partial<T>` is not considered assignable to `UpdateData<DocumentData>`.
    return await updateDoc(docRef, data as any);
};

// FIX: Replaced v8 `.collection(...).doc(...).delete()` with v9 `deleteDoc(doc(...))`.
export const deleteDocument = async (collectionName: string, id: string) => {
    const docRef = doc(db, collectionName, id);
    return await deleteDoc(docRef);
};

// FIX: Replaced v8 `snapshot.size` with v9 `getCountFromServer`.
export const getCollectionCount = async (collectionName: string): Promise<number> => {
    const snapshot = await getCountFromServer(collection(db, collectionName));
    return snapshot.data().count;
};

// FIX: Replaced v8 chainable `.collection(...).where(...)` with v9 `query(collection(...), where(...))`.
export const getTransactionsForDate = async (date: Date): Promise<{sales: Sale[], purchases: Purchase[]}> => {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const startTimestamp = Timestamp.fromDate(startOfDay);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    const endTimestamp = Timestamp.fromDate(endOfDay);
    
    const salesColl = collection(db, "sales");
    const salesQuery = query(salesColl, where("date", ">=", startTimestamp), where("date", "<=", endTimestamp));
    
    const purchasesColl = collection(db, "purchases");
    const purchasesQuery = query(purchasesColl, where("date", ">=", startTimestamp), where("date", "<=", endTimestamp));

    const [salesSnapshot, purchasesSnapshot] = await Promise.all([
        getDocs(salesQuery),
        getDocs(purchasesQuery)
    ]);
    
    const sales = salesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sale));
    const purchases = purchasesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Purchase));

    return { sales, purchases };
}

// FIX: Replaced v8 chainable `.collection(...).where(...)` with v9 `query(collection(...), where(...))`.
export const getUserByEmail = async (email: string): Promise<User | null> => {
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("email", "==", email));
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) {
        return null;
    }
    const userDoc = querySnapshot.docs[0];
    return { id: userDoc.id, ...userDoc.data() } as User;
};

// FIX: Replaced v8 `db.runTransaction(...)` with v9 `runTransaction(db, ...)` and `.doc(...)` with `doc(...)`.
export const getNextInvoiceNumber = async (type: 'sale' | 'purchase'): Promise<string> => {
    const counterRef = doc(db, 'counters', `${type}_invoice`);
    const prefix = type === 'sale' ? 'INV' : 'PI';

    try {
        const newInvoiceNumber = await runTransaction(db, async (transaction) => {
            const counterDoc = await transaction.get(counterRef);
            const currentYear = new Date().getFullYear();

            if (!counterDoc.exists()) {
                transaction.set(counterRef, { count: 1, lastResetYear: currentYear });
                return `${prefix}-${currentYear}-0001`;
            }

            const data = counterDoc.data()!;
            let newCount = data.count;

            if (data.lastResetYear < currentYear) {
                newCount = 1;
                transaction.update(counterRef, { count: newCount, lastResetYear: currentYear });
            } else {
                newCount++;
                transaction.update(counterRef, { count: newCount });
            }

            return `${prefix}-${currentYear}-${String(newCount).padStart(4, '0')}`;
        });
        return newInvoiceNumber;
    } catch (e) {
        console.error("Invoice number generation failed: ", e);
        throw new Error(`Could not generate new ${type} invoice number.`);
    }
};