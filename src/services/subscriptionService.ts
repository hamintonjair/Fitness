import { supabase } from '../lib/supabase';

export const subscriptionService = {
  async getStatusByEmail(email: string) {
    const { data, error } = await supabase
      .rpc('get_subscription_status_by_email', { target_email: email });

    if (error) throw error;
    
    if (!data || data.length === 0) {
      return { status: 'no_subscription', daysLeft: 0 };
    }

    const sub = data[0];
    const isCurrentActive = sub.status === 'active' || sub.status === 'trialing';
    const endDate = sub.current_period_end ? new Date(sub.current_period_end) : new Date(0);
    const now = new Date();
    const diffMs = endDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const hoursLeft = Math.ceil(diffMs / (1000 * 60 * 60));
    
    return {
      status: isCurrentActive && hoursLeft > 0 ? 'active' : 'inactive',
      daysLeft: daysLeft > 0 ? daysLeft : 0,
      hoursLeft: hoursLeft > 0 ? hoursLeft : 0,
      preciseStatus: hoursLeft <= 48 ? `${hoursLeft} hs` : `${daysLeft} días`
    };
  }
};
