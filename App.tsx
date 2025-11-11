import React, { useState, useEffect, createContext, useContext } from 'react';
import { HashRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Vehicles from './components/Vehicles';
import Sales from './components/Sales';
import Purchases from './components/Purchases';
import Masters from './components/Masters';
import Daybook from './components/Daybook';
import Reports from './components/Reports';
import ComingSoon from './components/ComingSoon';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import { User } from './types';
import { updateDocument } from './services/firebase';

// Auth Context
interface AuthContextType {
    currentUser: User | null;
    login: (user: User) => void;
    logout: () => void;
    loading: boolean;
    updateCurrentUser: (updates: Partial<User>) => void;
}
const AuthContext = createContext<AuthContextType>({
    currentUser: null,
    login: () => {},
    logout: () => {},
    loading: true,
    updateCurrentUser: () => {},
});
export const useAuth = () => useContext(AuthContext);

const AuthProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const storedUser = localStorage.getItem('lorryms-user');
            if (storedUser) {
                setCurrentUser(JSON.parse(storedUser));
            }
        } catch (error) {
            console.error("Failed to parse user from localStorage", error);
            localStorage.removeItem('lorryms-user');
        } finally {
            setLoading(false);
        }
    }, []);

    const login = (user: User) => {
        localStorage.setItem('lorryms-user', JSON.stringify(user));
        setCurrentUser(user);
    };
    
    const logout = () => {
        localStorage.removeItem('lorryms-user');
        setCurrentUser(null);
    };

    const updateCurrentUser = (updates: Partial<User>) => {
        setCurrentUser(prevUser => {
            if (!prevUser) return null;
            const updatedUser = { ...prevUser, ...updates };
            localStorage.setItem('lorryms-user', JSON.stringify(updatedUser));
            return updatedUser;
        });
    };

    const value = { currentUser, login, logout, loading, updateCurrentUser };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    )
};

// Theme Context for light/dark mode
type Theme = 'light' | 'dark';
interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
}
const ThemeContext = createContext<ThemeContextType>({
    theme: 'light',
    toggleTheme: () => {},
});
export const useTheme = () => useContext(ThemeContext);

const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { currentUser, updateCurrentUser } = useAuth();
    const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('theme') as Theme) || 'light');

    // Sync theme from user profile when auth state changes
    useEffect(() => {
        if (currentUser?.theme && theme !== currentUser.theme) {
            setTheme(currentUser.theme);
        }
    }, [currentUser, theme]);

    // Apply theme to DOM and update localStorage when theme state changes
    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        if (currentUser?.id) {
            // Persist to DB for the current user
            updateDocument('users', currentUser.id, { theme: newTheme });
            // Update the user object in our auth context state
            updateCurrentUser({ theme: newTheme });
        }
    };

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

const pageTitles = {
    '/': { title: 'Dashboard', subtitle: 'Real-time overview of your business operations.' },
    '/sales': { title: 'Sales', subtitle: 'Track all sales and load transactions.' },
    '/purchases': { title: 'Purchases', subtitle: 'Track all purchases and incoming loads.' },
    '/daybook': { title: 'Daybook', subtitle: 'View daily sales and purchase entries.' },
    '/masters': { title: 'Masters', subtitle: 'Manage Vehicles, Brands, Drivers, Customers, and Suppliers.' },
    '/reports': { title: 'Reports', subtitle: 'View detailed business financial summary.' },
    '/users': { title: 'User Management', subtitle: 'Add, remove, and manage application users.'},
    '/settings': { title: 'Settings', subtitle: 'Configure application settings.' },
};

const ProtectedRoute: React.FC<{children: React.ReactNode}> = ({ children }) => {
    const { currentUser } = useAuth();
    const location = useLocation();

    if (!currentUser) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <>{children}</>;
};

const AppLayout: React.FC = () => {
    const location = useLocation();
    const { currentUser } = useAuth();
    const { title, subtitle } = pageTitles[location.pathname as keyof typeof pageTitles] || { title: 'Page Not Found', subtitle: '' };
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    
    if (!currentUser) return null; // Should be handled by ProtectedRoute, but as a safeguard.

    return (
         <div className="flex bg-[--background] text-[--foreground] min-h-screen">
            <Sidebar isOpen={isSidebarOpen} setOpen={setSidebarOpen} />
            <div className="flex-1 flex flex-col h-screen overflow-y-auto bg-[--background]">
                <Header title={title} subtitle={subtitle} onMenuClick={() => setSidebarOpen(true)} />
                <main className="flex-1 bg-[--background]">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/sales" element={<Sales />} />
                        <Route path="/purchases" element={<Purchases />} />
                        <Route path="/daybook" element={<Daybook />} />
                        <Route path="/masters" element={<Masters />} />
                        <Route path="/reports" element={<Reports />} />
                        {currentUser.role === 'admin' && <Route path="/users" element={<UserManagement />} />}
                        <Route path="/settings" element={<ComingSoon pageName="Settings" />} />
                        <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                </main>
            </div>
        </div>
    )
};

const App: React.FC = () => {
    return (
        <AuthProvider>
            <ThemeProvider>
                <HashRouter>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route
                            path="/*"
                            element={
                                <ProtectedRoute>
                                    <AppLayout />
                                </ProtectedRoute>
                            }
                        />
                    </Routes>
                </HashRouter>
            </ThemeProvider>
        </AuthProvider>
    );
};

export default App;