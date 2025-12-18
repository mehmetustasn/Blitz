/*
  # Mafya Ticaret Oyunu - Database Şeması

  ## Yeni Tablolar
  
  ### `profiles`
  - `id` (uuid, auth.users referansı)
  - `username` (text, benzersiz)
  - `account_id` (text, 11 haneli benzersiz ID)
  - `balance` (bigint, para bakiyesi)
  - `level` (integer, oyuncu seviyesi)
  - `xp` (integer, deneyim puanı)
  - `avatar_url` (text, profil resmi)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `cows`
  - `id` (uuid, primary key)
  - `owner_id` (uuid, profiles referansı)
  - `cow_type` (text, inek tipi: A, B, C, D)
  - `cow_name` (text, ineğin ismi)
  - `milk_min` (integer, minimum süt üretimi)
  - `milk_max` (integer, maksimum süt üretimi)
  - `birth_date` (timestamptz, doğum tarihi)
  - `last_fed` (timestamptz, son otlatma zamanı)
  - `is_in_marketplace` (boolean, pazarda mı)
  - `created_at` (timestamptz)

  ### `marketplace_listings`
  - `id` (uuid, primary key)
  - `cow_id` (uuid, cows referansı)
  - `seller_id` (uuid, profiles referansı)
  - `price` (bigint, satış fiyatı)
  - `listed_at` (timestamptz)

  ### `transactions`
  - `id` (uuid, primary key)
  - `from_user_id` (uuid, profiles referansı - opsiyonel)
  - `to_user_id` (uuid, profiles referansı)
  - `amount` (bigint, işlem tutarı)
  - `transaction_type` (text, işlem tipi)
  - `description` (text, açıklama)
  - `created_at` (timestamptz)

  ## Güvenlik
  - RLS tüm tablolarda etkin
  - Kullanıcılar sadece kendi verilerine erişebilir
  - Marketplace ve transaction verileri herkese görünür ama sadece sahibi değiştirebilir
*/

-- Profiles tablosu
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  account_id text UNIQUE NOT NULL,
  balance bigint DEFAULT 50000,
  level integer DEFAULT 1,
  xp integer DEFAULT 0,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Cows tablosu
CREATE TABLE IF NOT EXISTS cows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  cow_type text NOT NULL CHECK (cow_type IN ('A', 'B', 'C', 'D')),
  cow_name text NOT NULL,
  milk_min integer NOT NULL,
  milk_max integer NOT NULL,
  birth_date timestamptz DEFAULT now(),
  last_fed timestamptz,
  is_in_marketplace boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cows"
  ON cows FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid() OR is_in_marketplace = true);

CREATE POLICY "Users can insert own cows"
  ON cows FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can update own cows"
  ON cows FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can delete own cows"
  ON cows FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- Marketplace listings tablosu
CREATE TABLE IF NOT EXISTS marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id uuid REFERENCES cows(id) ON DELETE CASCADE UNIQUE NOT NULL,
  seller_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  price bigint NOT NULL CHECK (price > 0),
  listed_at timestamptz DEFAULT now()
);

ALTER TABLE marketplace_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view marketplace listings"
  ON marketplace_listings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create own listings"
  ON marketplace_listings FOR INSERT
  TO authenticated
  WITH CHECK (seller_id = auth.uid());

CREATE POLICY "Users can delete own listings"
  ON marketplace_listings FOR DELETE
  TO authenticated
  USING (seller_id = auth.uid());

-- Transactions tablosu
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  to_user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  amount bigint NOT NULL,
  transaction_type text NOT NULL,
  description text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (from_user_id = auth.uid() OR to_user_id = auth.uid());

CREATE POLICY "Users can create transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (from_user_id = auth.uid() OR from_user_id IS NULL);

-- Function: Yeni kullanıcı için profil oluştur
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
DECLARE
  random_account_id text;
BEGIN
  -- 11 haneli benzersiz account_id oluştur
  LOOP
    random_account_id := LPAD(FLOOR(RANDOM() * 100000000000)::text, 11, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM profiles WHERE account_id = random_account_id);
  END LOOP;
  
  INSERT INTO profiles (id, username, account_id, balance)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    random_account_id,
    50000
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Yeni kullanıcı kaydında profil oluştur
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_profile_for_user();

-- Function: Updated_at timestamp güncelle
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Profiles updated_at güncelle
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_cows_owner_id ON cows(owner_id);
CREATE INDEX IF NOT EXISTS idx_cows_marketplace ON cows(is_in_marketplace) WHERE is_in_marketplace = true;
CREATE INDEX IF NOT EXISTS idx_marketplace_listings_cow_id ON marketplace_listings(cow_id);
CREATE INDEX IF NOT EXISTS idx_transactions_users ON transactions(from_user_id, to_user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_account_id ON profiles(account_id);