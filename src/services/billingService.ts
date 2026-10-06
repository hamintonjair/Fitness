import { supabase } from '../lib/supabase';

export interface Payment {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  plan_name?: string;
  payment_method?: string;
}

export interface Subscription {
  id: string;
  status: 'active' | 'expired' | 'cancelled';
  plan_type: 'monthly' | 'biweekly' | 'daily' | 'yearly' | 'hourly';
  current_period_start: string;
  current_period_end: string;
  amount_paid: number;
}

export const billingService = {
  async getUserSubscription(): Promise<Subscription | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching subscription:', error);
      return null;
    }
    return data;
  },

  async getUserPayments(): Promise<Payment[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching payments:', error);
      return [];
    }
    return data || [];
  }
};
