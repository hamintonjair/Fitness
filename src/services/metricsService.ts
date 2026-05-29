import { supabase } from '../lib/supabase';

export interface BodyMetric {
  id: string;
  user_id: string;
  weight_kg: number | null;
  body_fat_percentage: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  biceps_cm: number | null;
  thighs_cm: number | null;
  recorded_at: string;
}

export const metricsService = {
  async getMetrics() {
    const { data, error } = await supabase
      .from('body_metrics')
      .select('*')
      .order('recorded_at', { ascending: false });

    if (error) throw error;
    return data as BodyMetric[];
  },

  async addMetric(metric: Partial<BodyMetric>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not found');

    const { data, error } = await supabase
      .from('body_metrics')
      .insert([{ ...metric, user_id: user.id }])
      .select()
      .single();

    if (error) throw error;
    return data as BodyMetric;
  },

  async deleteMetric(id: string) {
    const { error } = await supabase
      .from('body_metrics')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};
