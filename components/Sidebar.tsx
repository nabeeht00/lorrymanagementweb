import React from 'react';
import { NavLink } from 'react-router-dom';
import { DashboardIcon, TruckIcon, UsersIcon, DocumentChartBarIcon, CogIcon, LogoutIcon, LogoIcon, ShoppingBagIcon, BookOpenIcon, UserGroupIcon } from './Icons';
import { useAuth } from '../App';

interface SidebarProps {
    isOpen: boolean;
    setOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, setOpen }) => {
    const { currentUser, logout } = useAuth();

    const navigationItems = [
        { name: 'Dashboard', href: '/', icon: DashboardIcon },
        { name: 'Sales', href: '/sales', icon: DocumentChartBarIcon },
        { name: 'Purchases', href: '/purchases', icon: ShoppingBagIcon },
        { name: 'Daybook', href: '/daybook', icon: BookOpenIcon },
        { name: 'Masters', href: '/masters', icon: UsersIcon },
        { name: 'Reports', href: '/reports', icon: DocumentChartBarIcon },
        ...(currentUser?.role === 'admin' ? [{ name: 'User Management', href: '/users', icon: UserGroupIcon }] : []),
    ];

    const generalItems = [
        { name: 'Settings', href: '/settings', icon: CogIcon },
    ];
    
    const linkClasses = "flex items-center px-4 py-2.5 text-[--text-secondary] sidebar-link-hover dark:hover:bg-green-900/50 dark:hover:text-green-300 rounded-lg transition-colors duration-200";
    const activeLinkClasses = "bg-[--primary-color] text-[--primary-text] hover:bg-[--primary-color-hover] hover:text-[--primary-text] dark:text-[--primary-text]";

    return (
        <>
            {/* Overlay for mobile */}
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-10 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setOpen(false)}
                aria-hidden="true"
            ></div>

            <aside className={`w-64 bg-[--sidebar-background] flex flex-col h-screen border-r border-[--sidebar-border] p-4 fixed lg:relative transition-transform duration-300 z-20 ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
                <div className="flex items-center justify-between px-4 mb-8">
                     <div className="flex items-center gap-3">
                        <LogoIcon />
                        <span className="text-2xl font-bold text-[--text-primary]">LorryMS</span>
                    </div>
                    <button onClick={() => setOpen(false)} className="lg:hidden text-[--text-secondary] hover:text-[--text-primary]">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <nav className="flex-1 flex flex-col">
                    <div>
                        <h3 className="px-4 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">Menu</h3>
                        {navigationItems.map(item => (
                            <NavLink
                                key={item.name}
                                to={item.href}
                                end={item.href === '/'}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => `${linkClasses} ${isActive ? activeLinkClasses : ''}`}
                            >
                                <item.icon />
                                <span className="ml-3">{item.name}</span>
                            </NavLink>
                        ))}
                    </div>
                    <div className="mt-8">
                         <h3 className="px-4 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">General</h3>
                         {generalItems.map(item => (
                            <NavLink
                                key={item.name}
                                to={item.href}
                                onClick={() => setOpen(false)}
                                className={({ isActive }) => `${linkClasses} ${isActive ? activeLinkClasses : ''}`}
                            >
                                <item.icon />
                                <span className="ml-3">{item.name}</span>
                            </NavLink>
                        ))}
                         <button
                            onClick={logout}
                            className={`${linkClasses} w-full`}
                        >
                            <LogoutIcon />
                            <span className="ml-3">Logout</span>
                        </button>
                    </div>
                    <div className="mt-auto">
                        <div className="p-4 bg-gray-800 dark:bg-gray-900 rounded-lg text-white text-center">
                            <h4 className="font-semibold text-lg">Download our Mobile App</h4>
                            <p className="text-sm text-gray-300 mt-1">Get easy access on the go.</p>
                            <button className="mt-4 w-full bg-[--primary-color] hover:bg-[--primary-color-hover] text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200">
                                Download
                            </button>
                        </div>
                    </div>
                </nav>
            </aside>
        </>
    );
};

export default Sidebar;