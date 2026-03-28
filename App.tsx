import React from 'react';
import Layout from './components/Layout';
import GoalTracker from './components/GoalTracker';
import { AuthProvider, useAuth } from './context/AuthContext';
import { loginWithGoogle, logout } from './services/authService';

const Header: React.FC = () => {
  const { user } = useAuth();
  
  return (
    <header className="absolute top-0 left-0 w-full px-6 py-4 z-50 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-white/10 backdrop-blur-sm border border-white/30 rounded flex items-center justify-center shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                <div className="w-4 h-4 bg-white rotate-45"></div>
            </div>
            <span className="text-xl font-bold tracking-widest text-white uppercase">Goally<span className="font-light text-gray-400">AI</span></span>
        </div>

        <div>
            {user ? (
                <div className="flex items-center gap-4">
                    <div className="hidden md:block text-right">
                        <div className="text-sm font-bold text-white">{user.displayName}</div>
                        <div className="text-xs text-gray-400">{user.email}</div>
                    </div>
                    <div className="relative group">
                        <button className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/20 hover:border-white transition-colors">
                            {user.photoURL ? (
                                <img src={user.photoURL} alt="User" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-gray-700 flex items-center justify-center text-white font-bold">
                                    {user.displayName?.[0] || 'U'}
                                </div>
                            )}
                        </button>
                        {/* Improved Dropdown: Uses top-full and pt-2 to create a continuous hover area */}
                        <div className="absolute right-0 top-full pt-2 w-48 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                            <div className="bg-gray-900 border border-white/10 rounded-lg shadow-xl py-1">
                                <button 
                                    onClick={() => logout()}
                                    className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/5"
                                >
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <button 
                    onClick={() => loginWithGoogle()}
                    className="flex items-center gap-2 px-4 py-2 bg-white text-black text-sm font-bold rounded-lg hover:bg-gray-200 transition-colors"
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Sign In
                </button>
            )}
        </div>
    </header>
  );
};

const AppContent: React.FC = () => {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
            <p className="text-sm font-light tracking-widest uppercase">Syncing...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      
      <main className="flex-grow pt-24 pb-10 px-4 overflow-y-auto custom-scrollbar">
        <GoalTracker />
      </main>

      <footer className="w-full p-6 text-center z-30 opacity-40 hover:opacity-100 transition-opacity">
        <p className="text-xs text-gray-400 uppercase tracking-wider">
          © {new Date().getFullYear()} Goally Systems. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Layout>
        <AppContent />
      </Layout>
    </AuthProvider>
  );
};

export default App;