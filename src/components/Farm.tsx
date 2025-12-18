import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Clock, ShoppingBag, Beef, Calendar, Droplets } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Cow = Database['public']['Tables']['cows']['Row'];

const COW_TYPES = [
  {
    type: 'A' as const,
    name: 'Holstein İneği',
    milkMin: 5000,
    milkMax: 10000,
    price: 25000,
    emoji: '🐄',
    color: 'from-gray-600 to-gray-700',
  },
  {
    type: 'B' as const,
    name: 'Jersey İneği',
    milkMin: 10000,
    milkMax: 20000,
    price: 50000,
    emoji: '🐮',
    color: 'from-amber-600 to-amber-700',
  },
  {
    type: 'C' as const,
    name: 'Simmental İneği',
    milkMin: 20000,
    milkMax: 40000,
    price: 100000,
    emoji: '🐂',
    color: 'from-orange-600 to-orange-700',
  },
  {
    type: 'D' as const,
    name: 'Montbeliarde İneği',
    milkMin: 40000,
    milkMax: 80000,
    price: 200000,
    emoji: '🐃',
    color: 'from-red-600 to-red-700',
  },
];

export default function Farm() {
  const [cows, setCows] = useState<Cow[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingCow, setBuyingCow] = useState(false);
  const [message, setMessage] = useState('');
  const { user, profile, refreshProfile } = useAuth();

  useEffect(() => {
    if (user) {
      fetchCows();
    }
  }, [user]);

  const fetchCows = async () => {
    try {
      const { data, error } = await supabase
        .from('cows')
        .select('*')
        .eq('owner_id', user!.id)
        .eq('is_in_marketplace', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCows(data || []);
    } catch (error) {
      console.error('İnekler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const buyCow = async () => {
    if (!profile || buyingCow) return;

    const randomCowType = COW_TYPES[Math.floor(Math.random() * COW_TYPES.length)];

    if (profile.balance < randomCowType.price) {
      setMessage('Yetersiz bakiye! İnek almak için daha fazla paraya ihtiyacınız var.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setBuyingCow(true);
    try {
      const newBalance = profile.balance - randomCowType.price;

      const { error: cowError } = await supabase.from('cows').insert({
        owner_id: user!.id,
        cow_type: randomCowType.type,
        cow_name: randomCowType.name,
        milk_min: randomCowType.milkMin,
        milk_max: randomCowType.milkMax,
      });

      if (cowError) throw cowError;

      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', user!.id);

      if (balanceError) throw balanceError;

      const { error: transactionError } = await supabase.from('transactions').insert({
        to_user_id: user!.id,
        amount: -randomCowType.price,
        transaction_type: 'İnek Satın Alma',
        description: `${randomCowType.name} satın alındı`,
      });

      if (transactionError) throw transactionError;

      await refreshProfile();
      await fetchCows();
      setMessage(`Tebrikler! ${randomCowType.name} satın aldınız!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('İnek alırken hata:', error);
      setMessage('İnek alınırken bir hata oluştu.');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setBuyingCow(false);
    }
  };

  const feedCow = async (cow: Cow) => {
    if (!cow.last_fed) {
      const { error } = await supabase
        .from('cows')
        .update({ last_fed: new Date().toISOString() })
        .eq('id', cow.id);

      if (!error) {
        await fetchCows();
        setMessage('İnek otlatılıyor...');
        setTimeout(() => setMessage(''), 3000);
      }
      return;
    }

    const lastFed = new Date(cow.last_fed);
    const now = new Date();
    const hoursSinceLastFed = (now.getTime() - lastFed.getTime()) / (1000 * 60 * 60);

    if (hoursSinceLastFed < 3) {
      const hoursLeft = 3 - hoursSinceLastFed;
      const minutesLeft = Math.floor(hoursLeft * 60);
      setMessage(`Bu ineği ${minutesLeft} dakika sonra otlatabilirsiniz.`);
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const milkProduced = Math.floor(Math.random() * (cow.milk_max - cow.milk_min + 1)) + cow.milk_min;
      const newBalance = profile!.balance + milkProduced;

      const { error: cowError } = await supabase
        .from('cows')
        .update({ last_fed: now.toISOString() })
        .eq('id', cow.id);

      if (cowError) throw cowError;

      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', user!.id);

      if (balanceError) throw balanceError;

      const { error: transactionError } = await supabase.from('transactions').insert({
        to_user_id: user!.id,
        amount: milkProduced,
        transaction_type: 'Süt Satışı',
        description: `${cow.cow_name} - ${milkProduced.toLocaleString('tr-TR')} TL süt üretildi`,
      });

      if (transactionError) throw transactionError;

      await refreshProfile();
      await fetchCows();
      setMessage(`${milkProduced.toLocaleString('tr-TR')} TL değerinde süt üretildi!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Otlatma hatası:', error);
    }
  };

  const listCowOnMarketplace = async (cow: Cow) => {
    const price = prompt('Satış fiyatını girin (TL):');
    if (!price || isNaN(Number(price)) || Number(price) <= 0) {
      setMessage('Geçerli bir fiyat girin.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const { error: cowError } = await supabase
        .from('cows')
        .update({ is_in_marketplace: true })
        .eq('id', cow.id);

      if (cowError) throw cowError;

      const { error: listingError } = await supabase.from('marketplace_listings').insert({
        cow_id: cow.id,
        seller_id: user!.id,
        price: Number(price),
      });

      if (listingError) throw listingError;

      await fetchCows();
      setMessage('İnek pazara listelendi!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Pazara ekleme hatası:', error);
      setMessage('Pazara eklenirken bir hata oluştu.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const getCowInfo = (cowType: string) => {
    return COW_TYPES.find(ct => ct.type === cowType) || COW_TYPES[0];
  };

  const getDaysRemaining = (birthDate: string) => {
    const birth = new Date(birthDate);
    const now = new Date();
    const daysPassed = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, 90 - daysPassed);
  };

  const getTimeUntilNextFeed = (lastFed: string | null) => {
    if (!lastFed) return 'Otlatılabilir';

    const lastFedDate = new Date(lastFed);
    const now = new Date();
    const nextFeedTime = new Date(lastFedDate.getTime() + 3 * 60 * 60 * 1000);

    if (now >= nextFeedTime) return 'Otlatılabilir';

    const diff = nextFeedTime.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    return `${hours}s ${minutes}d ${seconds}sn`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-white text-xl">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Beef className="text-green-400" />
            Çiftliğim
          </h2>
          <div className="bg-gray-700 px-4 py-2 rounded-lg border border-gray-600">
            <span className="text-gray-300">Toplam İnek: </span>
            <span className="text-white font-bold">{cows.length}</span>
          </div>
        </div>

        {message && (
          <div className="mb-4 bg-blue-600 border border-blue-500 text-white p-4 rounded-lg">
            {message}
          </div>
        )}

        <button
          onClick={buyCow}
          disabled={buyingCow}
          className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white py-4 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 border-2 border-green-800 shadow-lg"
        >
          <Plus size={24} />
          {buyingCow ? 'İnek alınıyor...' : 'Rastgele İnek Satın Al'}
        </button>

        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
          {COW_TYPES.map((cowType) => (
            <div
              key={cowType.type}
              className={`bg-gradient-to-br ${cowType.color} p-3 rounded-lg border-2 border-opacity-50`}
            >
              <div className="text-3xl mb-1">{cowType.emoji}</div>
              <div className="text-white text-xs font-semibold">{cowType.name}</div>
              <div className="text-white text-xs opacity-80">
                {cowType.milkMin.toLocaleString()}-{cowType.milkMax.toLocaleString()} TL
              </div>
              <div className="text-yellow-300 text-xs font-bold mt-1">
                {cowType.price.toLocaleString()} TL
              </div>
            </div>
          ))}
        </div>
      </div>

      {cows.length === 0 ? (
        <div className="bg-gray-800 rounded-2xl p-12 border-2 border-gray-700 text-center">
          <Beef size={64} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">Henüz ineğiniz yok. İlk ineğinizi satın alın!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cows.map((cow) => {
            const cowInfo = getCowInfo(cow.cow_type);
            const daysRemaining = getDaysRemaining(cow.birth_date);
            const feedTime = getTimeUntilNextFeed(cow.last_fed);
            const canFeed = feedTime === 'Otlatılabilir';

            return (
              <div
                key={cow.id}
                className={`bg-gradient-to-br ${cowInfo.color} rounded-xl p-6 border-2 border-opacity-50 shadow-xl`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-5xl mb-2">{cowInfo.emoji}</div>
                    <h3 className="text-xl font-bold text-white">{cow.cow_name}</h3>
                    <p className="text-white text-sm opacity-80">Tip: {cow.cow_type}</p>
                  </div>
                  <div className="bg-black/30 px-3 py-1 rounded-lg">
                    <span className="text-white text-sm font-bold">{daysRemaining} gün</span>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-white text-sm">
                    <Droplets size={16} />
                    <span>Süt: {cow.milk_min.toLocaleString()}-{cow.milk_max.toLocaleString()} TL</span>
                  </div>
                  <div className="flex items-center gap-2 text-white text-sm">
                    <Calendar size={16} />
                    <span>Ömür: {daysRemaining}/90 gün</span>
                  </div>
                  <div className="flex items-center gap-2 text-white text-sm">
                    <Clock size={16} />
                    <span>{feedTime}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => feedCow(cow)}
                    disabled={!canFeed}
                    className={`py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 ${
                      canFeed
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-600 text-gray-300 cursor-not-allowed'
                    }`}
                  >
                    <Beef size={16} />
                    Otlat
                  </button>
                  <button
                    onClick={() => listCowOnMarketplace(cow)}
                    className="bg-yellow-600 hover:bg-yellow-700 text-white py-2 rounded-lg font-semibold transition-all flex items-center justify-center gap-1"
                  >
                    <ShoppingBag size={16} />
                    Pazarda Sat
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
