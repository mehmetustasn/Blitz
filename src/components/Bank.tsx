import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Building2, Send, History, DollarSign, ArrowDown, ArrowUp, TrendingUp } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Transaction = Database['public']['Tables']['transactions']['Row'];
type Profile = Database['public']['Tables']['profiles']['Row'];

interface TransactionWithProfiles extends Transaction {
  from_profile?: Profile | null;
  to_profile?: Profile | null;
}

export default function Bank() {
  const [transactions, setTransactions] = useState<TransactionWithProfiles[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'transfer' | 'history'>('transfer');
  const [recipientAccountId, setRecipientAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [recipientProfile, setRecipientProfile] = useState<Profile | null>(null);
  const { user, profile, refreshProfile } = useAuth();

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user]);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          *,
          from_profile:from_user_id(username, account_id),
          to_profile:to_user_id(username, account_id)
        `)
        .or(`from_user_id.eq.${user!.id},to_user_id.eq.${user!.id}`)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setTransactions((data || []) as unknown as TransactionWithProfiles[]);
    } catch (error) {
      console.error('İşlemler yüklenirken hata:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchRecipient = async (accountId: string) => {
    if (accountId.length !== 11) {
      setRecipientProfile(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('account_id', accountId)
        .maybeSingle();

      if (error) throw error;

      if (data && data.id === user!.id) {
        setMessage('Kendi hesabınıza para gönderemezsiniz.');
        setRecipientProfile(null);
        setTimeout(() => setMessage(''), 3000);
        return;
      }

      setRecipientProfile(data);
      if (!data) {
        setMessage('Bu hesap numarası bulunamadı.');
        setTimeout(() => setMessage(''), 3000);
      }
    } catch (error) {
      console.error('Alıcı arama hatası:', error);
    }
  };

  const sendMoney = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientProfile || !profile) return;

    const transferAmount = Number(amount);

    if (isNaN(transferAmount) || transferAmount <= 0) {
      setMessage('Geçerli bir miktar girin.');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    if (profile.balance < transferAmount) {
      setMessage('Yetersiz bakiye!');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    try {
      const senderNewBalance = profile.balance - transferAmount;
      const { error: senderBalanceError } = await supabase
        .from('profiles')
        .update({ balance: senderNewBalance })
        .eq('id', user!.id);

      if (senderBalanceError) throw senderBalanceError;

      const recipientNewBalance = recipientProfile.balance + transferAmount;
      const { error: recipientBalanceError } = await supabase
        .from('profiles')
        .update({ balance: recipientNewBalance })
        .eq('id', recipientProfile.id);

      if (recipientBalanceError) throw recipientBalanceError;

      const { error: senderTransactionError } = await supabase.from('transactions').insert({
        from_user_id: user!.id,
        to_user_id: recipientProfile.id,
        amount: -transferAmount,
        transaction_type: 'Para Transferi (Gönderilen)',
        description: `${recipientProfile.username}'a para gönderildi`,
      });

      if (senderTransactionError) throw senderTransactionError;

      const { error: recipientTransactionError } = await supabase.from('transactions').insert({
        from_user_id: user!.id,
        to_user_id: recipientProfile.id,
        amount: transferAmount,
        transaction_type: 'Para Transferi (Alınan)',
        description: `${profile.username}'dan para alındı`,
      });

      if (recipientTransactionError) throw recipientTransactionError;

      await refreshProfile();
      await fetchTransactions();

      setRecipientAccountId('');
      setAmount('');
      setRecipientProfile(null);
      setMessage(`${transferAmount.toLocaleString('tr-TR')} TL başarıyla gönderildi!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Transfer hatası:', error);
      setMessage('Transfer sırasında bir hata oluştu.');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const addTestMoney = async () => {
    if (!profile) return;

    try {
      const newBalance = profile.balance + 100000;
      const { error: balanceError } = await supabase
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', user!.id);

      if (balanceError) throw balanceError;

      const { error: transactionError } = await supabase.from('transactions').insert({
        to_user_id: user!.id,
        amount: 100000,
        transaction_type: 'Test Bonusu',
        description: 'Test amaçlı 100,000 TL eklendi',
      });

      if (transactionError) throw transactionError;

      await refreshProfile();
      await fetchTransactions();
      setMessage('100,000 TL hesabınıza eklendi!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Para ekleme hatası:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-2xl p-6 border-2 border-gray-700 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Building2 className="text-blue-400" />
              Banka
            </h2>
            <p className="text-gray-400 mt-1">Hesap Numaranız: {profile?.account_id}</p>
          </div>
          <button
            onClick={addTestMoney}
            className="bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white px-6 py-3 rounded-lg font-semibold transition-all flex items-center gap-2 shadow-lg"
          >
            <DollarSign size={20} />
            Test Para Ekle
          </button>
        </div>

        <div className="bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-xl border-2 border-green-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Toplam Bakiye</p>
              <p className="text-4xl font-bold text-white">
                {profile?.balance.toLocaleString('tr-TR')} TL
              </p>
            </div>
            <TrendingUp size={48} className="text-green-200" />
          </div>
        </div>
      </div>

      {message && (
        <div className="bg-blue-600 border border-blue-500 text-white p-4 rounded-lg">
          {message}
        </div>
      )}

      <div className="bg-gray-800 rounded-2xl border-2 border-gray-700 shadow-xl overflow-hidden">
        <div className="flex border-b-2 border-gray-700">
          <button
            onClick={() => setActiveTab('transfer')}
            className={`flex-1 py-4 font-semibold transition-all ${
              activeTab === 'transfer'
                ? 'bg-red-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <Send className="inline mr-2" size={20} />
            Para Transferi
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-4 font-semibold transition-all ${
              activeTab === 'history'
                ? 'bg-red-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:text-white'
            }`}
          >
            <History className="inline mr-2" size={20} />
            İşlem Geçmişi
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'transfer' ? (
            <form onSubmit={sendMoney} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-semibold mb-2">
                  Alıcı Hesap Numarası (11 haneli)
                </label>
                <input
                  type="text"
                  value={recipientAccountId}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 11);
                    setRecipientAccountId(value);
                    searchRecipient(value);
                  }}
                  className="w-full px-4 py-3 bg-gray-700 border-2 border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                  placeholder="Hesap numarasını girin"
                  maxLength={11}
                  required
                />
                {recipientProfile && (
                  <div className="mt-2 bg-green-900/30 border border-green-600 p-3 rounded-lg">
                    <p className="text-green-300">
                      <strong>Alıcı:</strong> @{recipientProfile.username}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-semibold mb-2">
                  Gönderilecek Miktar (TL)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-700 border-2 border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                  placeholder="Miktar girin"
                  min="1"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={!recipientProfile}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-4 rounded-lg font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Send size={20} />
                Para Gönder
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              {loading ? (
                <div className="text-center text-gray-400 py-8">Yükleniyor...</div>
              ) : transactions.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  <History size={48} className="mx-auto mb-3 text-gray-600" />
                  Henüz işlem geçmişiniz bulunmuyor.
                </div>
              ) : (
                transactions.map((transaction) => {
                  const isIncoming = transaction.to_user_id === user!.id && transaction.amount > 0;
                  const isOutgoing = transaction.from_user_id === user!.id && transaction.amount < 0;

                  return (
                    <div
                      key={transaction.id}
                      className={`p-4 rounded-lg border-2 ${
                        isIncoming
                          ? 'bg-green-900/20 border-green-600'
                          : isOutgoing
                          ? 'bg-red-900/20 border-red-600'
                          : 'bg-gray-700 border-gray-600'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-lg ${
                              isIncoming
                                ? 'bg-green-600'
                                : isOutgoing
                                ? 'bg-red-600'
                                : 'bg-gray-600'
                            }`}
                          >
                            {isIncoming ? (
                              <ArrowDown size={20} className="text-white" />
                            ) : (
                              <ArrowUp size={20} className="text-white" />
                            )}
                          </div>
                          <div>
                            <p className="text-white font-semibold">{transaction.transaction_type}</p>
                            <p className="text-gray-400 text-sm">{transaction.description}</p>
                            <p className="text-gray-500 text-xs mt-1">
                              {formatDate(transaction.created_at)}
                            </p>
                          </div>
                        </div>
                        <div
                          className={`text-right ${
                            isIncoming
                              ? 'text-green-400'
                              : isOutgoing
                              ? 'text-red-400'
                              : 'text-white'
                          }`}
                        >
                          <p className="text-xl font-bold">
                            {isIncoming ? '+' : ''}
                            {transaction.amount.toLocaleString('tr-TR')} TL
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
