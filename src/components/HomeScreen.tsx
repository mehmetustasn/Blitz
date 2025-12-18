import { Beef, Building2, Factory, TrendingUp, Users, Award } from 'lucide-react';

interface HomeScreenProps {
  onNavigate: (screen: 'home' | 'farm' | 'marketplace' | 'bank' | 'profile') => void;
}

export default function HomeScreen({ onNavigate }: HomeScreenProps) {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-red-600 to-red-700 rounded-2xl p-6 border-2 border-red-800 shadow-2xl">
        <h2 className="text-2xl font-bold text-white mb-2">Hoş Geldiniz!</h2>
        <p className="text-red-100">İmparatorluğunuzu büyütmeye hazır mısınız?</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => onNavigate('farm')}
          className="bg-gradient-to-br from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 p-8 rounded-2xl border-2 border-green-800 shadow-xl transition-all hover:scale-105 active:scale-95"
        >
          <div className="flex items-center justify-between mb-4">
            <Beef size={48} className="text-white" />
            <div className="bg-green-900/50 px-4 py-2 rounded-lg">
              <span className="text-white font-bold">Yönet</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Çiftliğim</h3>
          <p className="text-green-100">İneklerinizi yönetin ve süt üretin</p>
        </button>

        <button
          onClick={() => onNavigate('bank')}
          className="bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 p-8 rounded-2xl border-2 border-blue-800 shadow-xl transition-all hover:scale-105 active:scale-95"
        >
          <div className="flex items-center justify-between mb-4">
            <Building2 size={48} className="text-white" />
            <div className="bg-blue-900/50 px-4 py-2 rounded-lg">
              <span className="text-white font-bold">İşlemler</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Banka</h3>
          <p className="text-blue-100">Para transferi ve hesap yönetimi</p>
        </button>

        <button
          onClick={() => onNavigate('marketplace')}
          className="bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 p-8 rounded-2xl border-2 border-purple-800 shadow-xl transition-all hover:scale-105 active:scale-95"
        >
          <div className="flex items-center justify-between mb-4">
            <Factory size={48} className="text-white" />
            <div className="bg-purple-900/50 px-4 py-2 rounded-lg">
              <span className="text-white font-bold">Ticaret</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">Pazar Yeri</h3>
          <p className="text-purple-100">İnek alın, satın ve ticaret yapın</p>
        </button>

        <button
          onClick={() => onNavigate('profile')}
          className="bg-gradient-to-br from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 p-8 rounded-2xl border-2 border-yellow-800 shadow-xl transition-all hover:scale-105 active:scale-95"
        >
          <div className="flex items-center justify-between mb-4">
            <Award size={48} className="text-white" />
            <div className="bg-yellow-900/50 px-4 py-2 rounded-lg">
              <span className="text-white font-bold">Profilim</span>
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">İstatistikler</h3>
          <p className="text-yellow-100">Seviye, başarımlar ve ayarlar</p>
        </button>
      </div>

      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="text-green-400" />
          Güncel Bilgiler
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Toplam Oyuncu</span>
              <Users size={20} className="text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-white">1,234</p>
          </div>
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Aktif İnek</span>
              <Beef size={20} className="text-green-400" />
            </div>
            <p className="text-2xl font-bold text-white">5,678</p>
          </div>
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Günlük İşlem</span>
              <TrendingUp size={20} className="text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-white">234M TL</p>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-orange-600 to-orange-700 rounded-2xl p-6 border-2 border-orange-800 shadow-xl">
        <h3 className="text-xl font-bold text-white mb-2">Günlük İpucu</h3>
        <p className="text-orange-100">
          İneklerinizi düzenli olarak otlatmayı unutmayın! Her 3 saatte bir otlatarak maksimum verim alabilirsiniz.
        </p>
      </div>
    </div>
  );
}
