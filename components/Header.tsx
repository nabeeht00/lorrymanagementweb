import React from 'react';
import { EnvelopeIcon, BellIcon, SunIcon, MoonIcon } from './Icons';
import { useTheme } from '../App';

const Header: React.FC<{ title: string; subtitle: string; onMenuClick: () => void; }> = ({ title, subtitle, onMenuClick }) => {
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="bg-[--card-background]/70 backdrop-blur-sm sticky top-0 z-10 p-6 border-b border-[--card-border]">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button onClick={onMenuClick} className="lg:hidden text-[--text-secondary] hover:text-[--text-primary]" aria-label="Open sidebar">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                           <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-[--text-primary]">{title}</h1>
                        <p className="text-[--text-secondary] mt-1">{subtitle}</p>
                    </div>
                </div>
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4 text-[--text-secondary]">
                        <button onClick={toggleTheme} className="hover:text-[--text-primary]" aria-label="Toggle theme">
                            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                        </button>
                         <button className="hover:text-[--text-primary]" aria-label="Messages">
                            <EnvelopeIcon />
                        </button>
                        <button className="hover:text-[--text-primary]" aria-label="Notifications">
                            <BellIcon />
                        </button>
                    </div>
                    <div className="flex items-center gap-3">
                        <img src="https://i.pravatar.cc/40?u=admin" alt="User" className="w-10 h-10 rounded-full" />
                        <div>
                            <p className="font-semibold text-[--text-primary]">Admin User</p>
                            <p className="text-sm text-[--text-secondary]">admin@lorryms.com</p>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;