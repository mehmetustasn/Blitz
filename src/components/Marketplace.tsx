import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ShoppingCart, User, Coins, Calendar, Droplets, X } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Cow = Database['public']['Tables']['cows']['Row'];
type MarketplaceListing = Database['public']['Tables']['marketplace_listings']['Row'];
type Profile = Database['public']['Tables']['profiles']['Row'];

interface ListingWithDetails extends MarketplaceListing {
  cow: Cow;
  seller: Profile;
}

const COW_EMOJIS: Record<string, string> = {
  A: '🐄',
  B: '🐮',
  C: '🐂',
  D: '🐃',
};

export default function Marketplace() {
  const [listings, setListings] = useState<ListingWithDetails[]>([]);
  const [myListings, setMyListings] = useState<ListingWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const { user, profile, refreshProfile } = useAuth();

  useEffect(() => {
    if (user) {
      fetchListings();
    }
  }, [user]);

  const fetchListings = async () => {
    try {
      const { data: allListingsData, error: listingsError } = await supabase
        .from('marketplace_listings')
        .select(`
          *,
          cow:cows(*),
          seller:profiles(*)
        `)
        .order('listed_at', { ascending: false });

      if (listingsError) throw listingsError;

      const typedListings = (allListingsData || []) as unknown as ListingWithDetails[];

      const myListingsData = typedListings.filter(l => l.seller_id === user!.id);
      const otherListings = typedListings.filter(l => l.seller_id !== user!.id);

      setMyListings(myListingsData);
      setListings(otherListings);
    } catch (error) {
      console.error('İlanlar yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const buyCow = async (listing: ListingWithDetails) => {
    if (!profile) return;

    if (profile.balance < listing.price) {
      setMessage('Yetersiz bakiye!');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const { error: cowError } = await supabase
        .from('cows')
        .update({
          owner_id: user!.id,
          is_in_marketplace: false,
        })
        .eq('id', listing.cow_id);

      if (cowError) throw cowError;

      const buyerNewBalance = profile.balance - listing.price;
      const { error: buyerBalanceError } = await supabase
        .from('profiles')
        .update({ balance: buyerNewBalance })
        .eq('id', user!.id);

      if (buyerBalanceError) throw buyerBalanceError;

      const sellerNewBalance = listing.seller.balance + listing.price;
      const { error: sellerBalanceError } = await supabase
        .from('profiles')
        .update({ balance: sellerNewBalance })
        .eq('id', listing.seller_id);

      if (sellerBalanceError) throw sellerBalanceError;

      const { error: buyerTransactionError } = await supabase.from('transactions').insert({
        from_user_id: user!.id,
        to_user_id: listing.seller_id,
        amount: listing.price,
        transaction_type: 'İnek Satın Alma',
        description: `${listing.cow.cow_name} satın alındı (Satıcı: ${listing.seller.username})`,
      });

      if (buyerTransactionError) throw buyerTransactionError;

      const { error: sellerTransactionError } = await supabase.from('transactions').insert({
        from_user_id: listing.seller_id,
        to_user_id: listing.seller_id,
        amount: listing.price,
        transaction_type: 'İnek Satışı',
        description: `${listing.cow.cow_name} satıldı (Alıcı: ${profile.username})`,
      });

      if (sellerTransactionError) throw sellerTransactionError;

      const { error: deleteListingError } = await supabase
        .from('marketplace_listings')
        .delete()
        .eq('id', listing.id);

      if (deleteListingError) throw deleteListingError;

      await refreshProfile();
      await fetchListings();
      setMessage(`${listing.cow.cow_name} başarıyla satın alındı!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Satın alma hatası:', error);
      setMessage('Satın alınırken bir hata oluştu.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const cancelListing = async (listing: ListingWithDetails) => {
    try {
      const { error: cowError } = await supabase
        .from('cows')
        .update({ is_in_marketplace: false })
        .eq('id', listing.cow_id);

      if (cowError) throw cowError;

      const { error: deleteError } = await supabase
        .from('marketplace_listings')
        .delete()
        .eq('id', listing.id);

      if (deleteError) throw deleteError;

      await fetchListings();
      setMessage('İlan kaldırıldı.');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('İlan kaldırma hatası:', error);
      setMessage('İlan kaldırılırken bir hata oluştu.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const getDaysRemaining = (birthDate: string) => {
    const birth = new Date(birthDate);
    const now = new Date();
    const daysPassed = Math.floor((now.getTime() - birth.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, 90 - daysPassed);
  };

  const renderListingCard = (listing: ListingWithDetails, isMine: boolean) => {
    const daysRemaining = getDaysRemaining(listing.cow.birth_date);

    return (
      <div
        key={listing.id}
        className="bg-gray-800 rounded-xl p-6 border-2 border-gray-700 shadow-xl hover:border-red-600 transition-all"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-5xl">{COW_EMOJIS[listing.cow.cow_type]}</div>
            <div>
              <h3 className="text-xl font-bold text-white">{listing.cow.cow_name}</h3>
              <p className="text-gray-400 text-sm flex items-center gap-1">
                <User size={14} />
                {listing.seller.username}
              </p>
            </div>
          </div>
          <div className="bg-yellow-600 px-4 py-2 rounded-lg">
            <div className="flex items-center gap-1">
              <Coins size={16} className="text-white" />
              <span className="text-white font-bold">{listing.price.toLocaleString('tr-TR')} TL</span>
            </div>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-gray-300 text-sm">
            <Droplets size={16} className="text-blue-400" />
            <span>
              Süt: {listing.cow.milk_min.toLocaleString()}-{listing.cow.milk_max.toLocaleString()} TL
            </span>
          </div>
          <div className="flex items-center gap-2 text-gray-300 text-sm">
            <Calendar size={16} className="text-green-400" />
            <span>Kalan Ömür: {daysRemaining}/90 gün</span>
          </div>
        </div>

        {isMine ? (
          <button
            onClick={() => cancelListing(listing)}
            className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
          >
            <X size={20} />
            İlanı Kaldır
          </button>
        ) : (
          <button
            onClick={() => buyCow(listing)}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
          >
            <ShoppingCart size={20} />
            Satın Al
          </button>
        )}
      </div>
    );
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
        <h2 className="text-2xl font-bold text-white flex items-center gap-2 mb-2">
          <ShoppingCart className="text-purple-400" />
          Pazar Yeri
        </h2>
        <p className="text-gray-400">İnek alın, satın ve ticaret yapın</p>
      </div>

      {message && (
        <div className="bg-blue-600 border border-blue-500 text-white p-4 rounded-lg">
          {message}
        </div>
      )}

      {myListings.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-white mb-4">Kendi İlanlarım</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myListings.map(listing => renderListingCard(listing, true))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-xl font-bold text-white mb-4">
          Satılık İnekler ({listings.length})
        </h3>
        {listings.length === 0 ? (
          <div className="bg-gray-800 rounded-2xl p-12 border-2 border-gray-700 text-center">
            <ShoppingCart size={64} className="text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Şu anda satılık inek bulunmuyor.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map(listing => renderListingCard(listing, false))}
          </div>
        )}
      </div>
    </div>
  );
}
