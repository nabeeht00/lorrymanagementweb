import React, { useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { getCollection, addDocument, updateDocument, deleteDocument } from '../services/firebase';
import { PlusIcon } from './Icons';

// Modal Component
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

// User Form
interface UserFormProps {
    user: User | null;
    onSave: (user: Omit<User, 'id'>) => void;
    onCancel: () => void;
}
const UserForm: React.FC<UserFormProps> = ({ user, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        password: '', // Always require password entry for new/edit
        role: user?.role || 'user',
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.password && !user) {
            alert('Password is required for new users.');
            return;
        }
        
        const dataToSave: any = {
            name: formData.name,
            email: formData.email,
            role: formData.role as 'admin' | 'user',
        };

        if (formData.password) {
            dataToSave.password = formData.password;
        }

        onSave(dataToSave);
    };
    
    const inputClass = "mt-1 block w-full px-3 py-2 border border-[--input-border] bg-[--input-bg] rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 text-[--text-primary]";

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Full Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputClass} />
            </div>
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} required className={inputClass} disabled={!!user} />
            </div>
            <div>
                <label className="block text-sm font-medium text-[--text-secondary]">Password</label>
                <input type="password" name="password" value={formData.password} onChange={handleChange} required={!user} className={inputClass} placeholder={user ? "Leave blank to keep unchanged" : ""} />
            </div>
            <div>
                 <label className="block text-sm font-medium text-[--text-secondary]">Role</label>
                 <select name="role" value={formData.role} onChange={handleChange} className={inputClass}>
                     <option value="user">User</option>
                     <option value="admin">Admin</option>
                 </select>
            </div>
            <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onCancel} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">Save User</button>
            </div>
        </form>
    );
};


const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getCollection<User>('users');
            setUsers(data);
        } catch (error) {
            console.error("Failed to fetch users:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handleOpenModal = (user: User | null = null) => {
        setEditingUser(user);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
    };

    const handleSaveUser = async (userData: Omit<User, 'id'>) => {
        try {
            if (editingUser && editingUser.id) {
                await updateDocument('users', editingUser.id, userData);
            } else {
                await addDocument('users', userData);
            }
            fetchUsers();
            handleCloseModal();
        } catch (error) {
            console.error("Failed to save user:", error);
        }
    };

    const handleDeleteUser = async (id: string) => {
        if (window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
            try {
                await deleteDocument('users', id);
                fetchUsers();
            } catch (error) {
                console.error("Failed to delete user:", error);
            }
        }
    };

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                 <h1 className="text-2xl font-bold text-[--text-primary]">User Management</h1>
                <button onClick={() => handleOpenModal()} className="flex items-center gap-2 px-4 py-2 bg-[--primary-color] text-[--primary-text] rounded-lg text-sm font-semibold hover:bg-[--primary-color-hover]">
                    <PlusIcon />
                    Add User
                </button>
            </div>
            {loading ? <p className="text-[--text-secondary]">Loading users...</p> : (
                <div className="bg-[--card-background] rounded-lg border border-[--card-border] shadow-[--card-shadow] overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-[--table-header-bg] border-b border-[--card-border]">
                            <tr>
                                <th className="p-4 text-sm font-semibold text-[--text-secondary]">Name</th>
                                <th className="p-4 text-sm font-semibold text-[--text-secondary]">Email</th>
                                <th className="p-4 text-sm font-semibold text-[--text-secondary]">Role</th>
                                <th className="p-4 text-sm font-semibold text-[--text-secondary]">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} className="border-b border-[--card-border] last:border-b-0">
                                    <td className="p-4 font-medium text-[--text-primary]">{user.name}</td>
                                    <td className="p-4 text-[--text-secondary]">{user.email}</td>
                                    <td className="p-4 text-[--text-secondary]">
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${user.role === 'admin' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="p-4 flex gap-2">
                                        <button onClick={() => handleOpenModal(user)} className="text-blue-600 hover:underline text-sm font-semibold">Edit</button>
                                        <button onClick={() => handleDeleteUser(user.id!)} className="text-red-600 hover:underline text-sm font-semibold">Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingUser ? "Edit User" : "Add New User"}>
                <UserForm user={editingUser} onSave={handleSaveUser} onCancel={handleCloseModal} />
            </Modal>
        </div>
    );
};

export default UserManagement;