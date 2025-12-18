import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Home, Beef, ShoppingCart, Building2, User, LogOut, Coins } from 'lucide-react';
import HomeScreen from './HomeScreen';
import Farm from './Farm';
import Marketplace from './Marketplace';
import Bank from './Bank';
import Profile from './Profile';

type Screen = 'home' | 'farm' | 'marketplace' | 'bank' | 'profile';

export default function Dashboard() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Çıkış hatası:', error);
    }
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return <HomeScreen onNavigate={setCurrentScreen} />;
      case 'farm':
        return <Farm />;
      case 'marketplace':
        return <Marketplace />;
      case 'bank':
        return <Bank />;
      case 'profile':
        return <Profile />;
      default:
        return <HomeScreen onNavigate={setCurrentScreen} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 pb-20">
      <header className="bg-gradient-to-r from-red-600 to-red-700 border-b-4 border-red-900 shadow-xl sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Mafya İmparatorluğu</h1>
              <p className="text-red-100 text-sm">@{profile?.username}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-gray-900/50 px-4 py-2 rounded-lg border-2 border-yellow-500 flex items-center gap-2">
                <Coins className="text-yellow-400" size={20} />
                <span className="text-yellow-400 font-bold">
                  {profile?.balance.toLocaleString('tr-TR')} TL
                </span>
              </div>
              <button
                onClick={handleSignOut}
                className="bg-red-800 hover:bg-red-900 text-white p-2 rounded-lg transition-colors"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm">
            <div className="bg-gray-900/50 px-3 py-1 rounded-full border border-purple-500">
              <span className="text-purple-300">Seviye {profile?.level}</span>
            </div>
            <div className="bg-gray-900/50 px-3 py-1 rounded-full border border-blue-500">
              <span className="text-blue-300">{profile?.xp} XP</span>
            </div>
            <div className="bg-gray-900/50 px-3 py-1 rounded-full border border-green-500">
              <span className="text-green-300">ID: {profile?.account_id}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {renderScreen()}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-gray-800 border-t-4 border-red-600 shadow-2xl z-50">
        <div className="max-w-7xl mx-auto px-2 py-3">
          <div className="flex justify-around items-center">
            <button
              onClick={() => setCurrentScreen('home')}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                currentScreen === 'home'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Home size={24} />
              <span className="text-xs font-semibold">Ana Sayfa</span>
            </button>
            <button
              onClick={() => setCurrentScreen('farm')}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                currentScreen === 'farm'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Beef size={24} />
              <span className="text-xs font-semibold">Çiftliğim</span>
            </button>
            <button
              onClick={() => setCurrentScreen('marketplace')}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                currentScreen === 'marketplace'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <ShoppingCart size={24} />
              <span className="text-xs font-semibold">Pazar</span>
            </button>
            <button
              onClick={() => setCurrentScreen('bank')}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                currentScreen === 'bank'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Building2 size={24} />
              <span className="text-xs font-semibold">Banka</span>
            </button>
            <button
              onClick={() => setCurrentScreen('profile')}
              className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${
                currentScreen === 'profile'
                  ? 'bg-red-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <User size={24} />
              <span className="text-xs font-semibold">Profil</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}
