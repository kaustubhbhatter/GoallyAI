import React from 'react';
import { useAuth } from '../context/AuthContext';
import { logout } from '../services/authService';
import Button from './Button';
import { USE_MOCK_AUTH } from '../constants';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    if (USE_MOCK_AUTH) {
      localStorage.removeItem('mock_user');
      window.location.reload();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="backdrop-blur-xl bg-black/60 border border-white/10 shadow-2xl rounded-2xl p-10 max-w-2xl w-full">
        
        <div className="w-20 h-20 bg-gradient-to-br from-gray-700 to-black rounded-full mx-auto mb-6 flex items-center justify-center border-2 border-white/20 shadow-lg">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="User" className="w-full h-full rounded-full object-cover" />
          ) : (
             <span className="text-3xl font-bold text-white">{user?.displayName?.[0] || user?.email?.[0]?.toUpperCase()}</span>
          )}
        </div>

        <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">
          Welcome, {user?.displayName || 'Traveler'}
        </h2>
        
        <p className="text-gray-400 mb-8 text-lg">
          {user?.email}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                <h3 className="text-white font-semibold mb-1">Status</h3>
                <p className="text-green-400 text-sm">Active Resident</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                <h3 className="text-white font-semibold mb-1">Sector</h3>
                <p className="text-gray-300 text-sm">Downtown District 9</p>
            </div>
        </div>

        <div className="max-w-xs mx-auto">
          <Button variant="secondary" onClick={handleLogout} isLoading={isLoggingOut}>
            Disconnect Session
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;