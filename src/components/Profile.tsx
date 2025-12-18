import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { User, Award, TrendingUp, Beef, Building2, ShoppingCart, Calendar, Target } from 'lucide-react';

export default function Profile() {
  const { profile } = useAuth();
  const [stats, setStats] = useState({
    totalCows: 0,
    totalTransactions: 0,
    totalEarnings: 0,
    daysActive: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      fetchStats();
    }
  }, [profile]);

  const fetchStats = async () => {
    try {
      const { data: cowsData } = await supabase
        .from('cows')
        .select('*', { count: 'exact', head: true })
        .eq('owner_id', profile!.id);

      const { data: transactionsData } = await supabase
        .from('transactions')
        .select('amount')
        .eq('to_user_id', profile!.id)
        .gt('amount', 0);

      const totalEarnings = transactionsData?.reduce((sum, t) => sum + t.amount, 0) || 0;

      const createdAt = new Date(profile!.created_at);
      const now = new Date();
      const daysActive = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));

      const { count: cowsCount } = await supabase
        .from('cows')
        .select('*', { count: 'exact', head: true })
        .eq('owner_id', profile!.id);

      const { count: transactionsCount } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .or(`from_user_id.eq.${profile!.id},to_user_id.eq.${profile!.id}`);

      setStats({
        totalCows: cowsCount || 0,
        totalTransactions: transactionsCount || 0,
        totalEarnings,
        daysActive: daysActive > 0 ? daysActive : 1,
      });
    } catch (error) {
      console.error('İstatistikler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const getLevelProgress = () => {
    const xpNeeded = profile!.level * 1000;
    return (profile!.xp / xpNeeded) * 100;
  };

  const getNextLevelXp = () => {
    return profile!.level * 1000;
  };

  const achievements = [
    {
      id: 1,
      name: 'İlk Adım',
      description: 'İlk ineğini satın al',
      icon: Beef,
      completed: stats.totalCows > 0,
      color: 'from-green-600 to-green-700',
    },
    {
      id: 2,
      name: 'Tüccar',
      description: '10 işlem gerçekleştir',
      icon: ShoppingCart,
      completed: stats.totalTransactions >= 10,
      color: 'from-blue-600 to-blue-700',
    },
    {
      id: 3,
      name: 'Zengin',
      description: '100,000 TL kazan',
      icon: Building2,
      completed: stats.totalEarnings >= 100000,
      color: 'from-yellow-600 to-yellow-700',
    },
    {
      id: 4,
      name: 'Veteriner',
      description: '5 inek sahibi ol',
      icon: Target,
      completed: stats.totalCows >= 5,
      color: 'from-purple-600 to-purple-700',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-white text-xl">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-red-600 to-red-700 rounded-2xl p-6 border-2 border-red-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="bg-gray-900 p-6 rounded-2xl border-2 border-gray-800">
            <User size={64} className="text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-white mb-1">@{profile?.username}</h2>
            <p className="text-red-100 mb-2">Hesap ID: {profile?.account_id}</p>
            <div className="flex items-center gap-3">
              <div className="bg-red-800 px-4 py-2 rounded-lg">
                <span className="text-white font-bold">Seviye {profile?.level}</span>
              </div>
              <div className="bg-red-800 px-4 py-2 rounded-lg">
                <span className="text-white">{profile?.xp} / {getNextLevelXp()} XP</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="bg-gray-900 rounded-full h-4 overflow-hidden border-2 border-gray-800">
            <div
              className="bg-gradient-to-r from-yellow-400 to-yellow-500 h-full transition-all duration-500"
              style={{ width: `${getLevelProgress()}%` }}
            ></div>
          </div>
          <p className="text-red-100 text-sm mt-2 text-center">
            Bir sonraki seviyeye {getNextLevelXp() - profile!.xp} XP kaldı
          </p>
        </div>
      </div>

      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <h3 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
          <TrendingUp className="text-blue-400" />
          İstatistikler
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-700 p-4 rounded-xl border-2 border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <Beef className="text-green-400" size={24} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.totalCows}</p>
            <p className="text-gray-400 text-sm">Toplam İnek</p>
          </div>

          <div className="bg-gray-700 p-4 rounded-xl border-2 border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <ShoppingCart className="text-blue-400" size={24} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.totalTransactions}</p>
            <p className="text-gray-400 text-sm">Toplam İşlem</p>
          </div>

          <div className="bg-gray-700 p-4 rounded-xl border-2 border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <Building2 className="text-yellow-400" size={24} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">
              {stats.totalEarnings.toLocaleString('tr-TR', { maximumFractionDigits: 0 })}
            </p>
            <p className="text-gray-400 text-sm">Toplam Kazanç</p>
          </div>

          <div className="bg-gray-700 p-4 rounded-xl border-2 border-gray-600">
            <div className="flex items-center justify-between mb-2">
              <Calendar className="text-purple-400" size={24} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stats.daysActive}</p>
            <p className="text-gray-400 text-sm">Aktif Gün</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <h3 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
          <Award className="text-yellow-400" />
          Başarımlar
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((achievement) => {
            const Icon = achievement.icon;
            return (
              <div
                key={achievement.id}
                className={`p-6 rounded-xl border-2 transition-all ${
                  achievement.completed
                    ? `bg-gradient-to-br ${achievement.color} border-opacity-50`
                    : 'bg-gray-700 border-gray-600 opacity-50'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`p-3 rounded-lg ${
                      achievement.completed ? 'bg-white/20' : 'bg-gray-600'
                    }`}
                  >
                    <Icon size={32} className="text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-white mb-1">{achievement.name}</h4>
                    <p
                      className={`text-sm ${
                        achievement.completed ? 'text-white/80' : 'text-gray-400'
                      }`}
                    >
                      {achievement.description}
                    </p>
                    {achievement.completed && (
                      <div className="mt-2 inline-block bg-green-600 px-3 py-1 rounded-full text-white text-xs font-bold">
                        Tamamlandı
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <h3 className="text-xl font-bold text-white mb-4">Hesap Bilgileri</h3>
        <div className="space-y-3">
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <p className="text-gray-400 text-sm mb-1">Kullanıcı Adı</p>
            <p className="text-white font-semibold">@{profile?.username}</p>
          </div>
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <p className="text-gray-400 text-sm mb-1">Hesap Numarası</p>
            <p className="text-white font-semibold font-mono">{profile?.account_id}</p>
          </div>
          <div className="bg-gray-700 p-4 rounded-lg border border-gray-600">
            <p className="text-gray-400 text-sm mb-1">Kayıt Tarihi</p>
            <p className="text-white font-semibold">
              {new Date(profile!.created_at).toLocaleDateString('tr-TR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
