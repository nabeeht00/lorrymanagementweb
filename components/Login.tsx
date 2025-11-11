import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';
import { getUserByEmail } from '../services/firebase';
import { LogoIcon } from './Icons';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    
    const from = location.state?.from?.pathname || "/";

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Primary Admin User Check
            if (email === 'admin@atnassociates.com' && password === 'ATN@admin123!') {
                login({
                    name: 'Primary Admin',
                    email: 'admin@atnassociates.com',
                    role: 'admin',
                });
                navigate(from, { replace: true });
                return;
            }
            
            // Check other users in Firebase
            const user = await getUserByEmail(email);

            if (user && user.password === password) {
                 login(user);
                 navigate(from, { replace: true });
            } else {
                 setError("Invalid email or password.");
            }

        } catch (err) {
            console.error(err);
            setError("Failed to log in. Please try again.");
        } finally {
            setLoading(false);
        }
    };
    
    const inputClass = "appearance-none relative block w-full px-4 py-3 border border-[--input-border] placeholder-gray-500 text-[--text-primary] bg-[--input-bg] rounded-md focus:outline-none focus:ring-[--primary-color] focus:border-[--primary-color] focus:z-10 sm:text-sm";

    return (
        <div className="min-h-screen flex bg-[--background]">
            <div className="w-full lg:w-2/5 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24">
                <div className="mx-auto w-full max-w-sm lg:w-96">
                    <div>
                        <div className="flex items-center gap-3 mb-8">
                           <LogoIcon />
                           <span className="text-3xl font-bold text-[--text-primary]">LorryMS</span>
                        </div>
                        <h2 className="mt-6 text-3xl font-extrabold text-[--text-primary]">Welcome Back</h2>
                        <p className="mt-2 text-sm text-[--text-secondary]">Enter your email and password to access your account.</p>
                    </div>

                    <div className="mt-8">
                        <form onSubmit={handleLogin} className="space-y-6">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-[--text-secondary]">
                                    Email address
                                </label>
                                <div className="mt-1">
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className={inputClass}
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-[--text-secondary]">
                                    Password
                                </label>
                                <div className="mt-1">
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="current-password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className={inputClass}
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>
                            
                            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                            <div>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[--primary-text] bg-[--primary-color] hover:bg-[--primary-color-hover] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                                >
                                    {loading ? 'Signing In...' : 'Log In'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
            <div className="hidden lg:block relative lg:w-3/5 login-gradient">
                <div className="relative h-full flex items-center justify-center p-12 text-white">
                    <div className="max-w-md text-center">
                        <h2 className="text-4xl font-bold leading-tight">Next-Generation Load Management</h2>
                        <p className="mt-4 text-lg opacity-90">Log in to access real-time tracking, optimized routes, and powerful analytics for your entire fleet.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;