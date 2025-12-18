export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          account_id: string
          balance: number
          level: number
          xp: number
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          account_id: string
          balance?: number
          level?: number
          xp?: number
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          account_id?: string
          balance?: number
          level?: number
          xp?: number
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      cows: {
        Row: {
          id: string
          owner_id: string
          cow_type: 'A' | 'B' | 'C' | 'D'
          cow_name: string
          milk_min: number
          milk_max: number
          birth_date: string
          last_fed: string | null
          is_in_marketplace: boolean
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cow_type: 'A' | 'B' | 'C' | 'D'
          cow_name: string
          milk_min: number
          milk_max: number
          birth_date?: string
          last_fed?: string | null
          is_in_marketplace?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cow_type?: 'A' | 'B' | 'C' | 'D'
          cow_name?: string
          milk_min?: number
          milk_max?: number
          birth_date?: string
          last_fed?: string | null
          is_in_marketplace?: boolean
          created_at?: string
        }
      }
      marketplace_listings: {
        Row: {
          id: string
          cow_id: string
          seller_id: string
          price: number
          listed_at: string
        }
        Insert: {
          id?: string
          cow_id: string
          seller_id: string
          price: number
          listed_at?: string
        }
        Update: {
          id?: string
          cow_id?: string
          seller_id?: string
          price?: number
          listed_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          from_user_id: string | null
          to_user_id: string
          amount: number
          transaction_type: string
          description: string
          created_at: string
        }
        Insert: {
          id?: string
          from_user_id?: string | null
          to_user_id: string
          amount: number
          transaction_type: string
          description: string
          created_at?: string
        }
        Update: {
          id?: string
          from_user_id?: string | null
          to_user_id?: string
          amount?: number
          transaction_type?: string
          description?: string
          created_at?: string
        }
      }
    }
  }
}
