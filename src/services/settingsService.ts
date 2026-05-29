import { supabase } from '../lib/supabase';

export interface SystemSettings {
  // General Module
  gym_name: string;
  contact_email: string;
  contact_phone: string;
  address: string;
  trial_days: number;
  currency: string;
  tax_id: string;

  // Appearance Module
  logo_url: string;
  banner_url: string;
  accent_color: string; // 'lime' | 'emerald' | 'gold' | 'cyan' | 'slate'
  primary_color: string; // Hex color
  welcome_message: string;
  compact_mode: boolean;
  show_statistics_public: boolean;
  background_style?: string; // 'pure_black' | 'coal_vignette' | 'brand_glow' | 'brand_aurora'

  // Notifications Module
  enable_in_app_notifications: boolean;
  alert_before_expiration_days: number;
  expiration_template: string;

  // Security Module
  min_password_length: number;
  session_timeout_minutes: number;
  allow_self_registration: boolean;
  allow_profile_edit: boolean;
  require_mfa: boolean;

  // Mobile App Module
  enabled_home_widgets: string[]; // ['workout', 'routines', 'progress', 'store', 'metrics']
  allow_offline_sync: boolean;
  show_store_to_athletes: boolean;
  sound_effects_enabled: boolean;
  vibration_enabled: boolean;
  require_active_subscription: boolean;

  // Advanced Module
  maintenance_mode: boolean;
  log_retention_days: number;
  last_backup_at: string;
  auto_backup_enabled: boolean;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  // General Default
  gym_name: '',
  contact_email: '',
  contact_phone: '',
  address: '',
  trial_days: 7,
  currency: 'COP',
  tax_id: '',

  // Appearance Default
  logo_url: '',
  banner_url: '',
  accent_color: 'lime',
  primary_color: '#A3E635',
  welcome_message: '',
  compact_mode: false,
  show_statistics_public: true,
  background_style: 'brand_glow',

  // Notifications Default
  enable_in_app_notifications: true,
  alert_before_expiration_days: 3,
  expiration_template: 'Hola {{nombre}}, tu membresía vence en {{dias}} días. Recuerda renovarla para seguir entrenando.',

  // Security Default
  min_password_length: 6,
  session_timeout_minutes: 30,
  allow_self_registration: true,
  allow_profile_edit: true,
  require_mfa: false,

  // Mobile Default
  enabled_home_widgets: ['workout', 'routines', 'progress', 'store', 'metrics'],
  allow_offline_sync: true,
  show_store_to_athletes: true,
  sound_effects_enabled: true,
  vibration_enabled: true,
  require_active_subscription: true,

  // Advanced Default
  maintenance_mode: false,
  log_retention_days: 90,
  last_backup_at: new Date().toISOString(),
  auto_backup_enabled: true
};

export const settingsService = {
  /**
   * Loads all settings. Combines Supabase db values on key 'global_app_settings' with LocalStorage/Defaults.
   */
  async getSettings(): Promise<SystemSettings> {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .eq('key', 'global_app_settings')
        .maybeSingle();

      if (error) {
        console.warn('⚠️ Supabase error getting system_settings, using fallback:', error.message);
        return this.getLocalSettings();
      }

      if (data && data.value) {
        const merged = { ...DEFAULT_SETTINGS, ...data.value };
        // Sync to localstorage so offline or fallback remains up-to-date
        localStorage.setItem('global_app_settings', JSON.stringify(merged));
        return merged;
      }
    } catch (e) {
      console.warn('⚠️ Exception in settingsService.getSettings, using fallback:', e);
    }

    return this.getLocalSettings();
  },

  /**
   * Saves settings to both Supabase and LocalStorage.
   */
  async saveSettings(settings: SystemSettings): Promise<SystemSettings> {
    const updatedWithBackup = {
      ...settings,
      last_backup_at: new Date().toISOString()
    };

    // 1. Save locally first (immediate responsiveness)
    localStorage.setItem('global_app_settings', JSON.stringify(updatedWithBackup));

    // 2. Save to Supabase (persistent database)
    try {
      const { error } = await supabase
        .from('system_settings')
        .upsert({
          key: 'global_app_settings',
          value: updatedWithBackup,
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.warn('⚠️ Could not save settings in Supabase, stored in localStorage only:', error.message);
        throw new Error(`Permisos denegados (RLS): ${error.message}. Por favor configura las políticas de Supabase.`);
      } else {
        console.log('✅ Settings saved and synchronized successfully in Supabase');
      }
    } catch (e) {
      console.warn('⚠️ Exception saving settings in Supabase system_settings:', e);
    }

    // Fire generic event so components can update live
    window.dispatchEvent(new CustomEvent('app-settings-changed', { detail: updatedWithBackup }));

    return updatedWithBackup;
  },

  /**
   * Offline/Local cache loader
   */
  getLocalSettings(): SystemSettings {
    const local = localStorage.getItem('global_app_settings');
    if (local) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(local) };
      } catch (e) {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  },

  /**
   * Reset stats helper (simulated cleanup or real database cleanup options)
   */
  async resetStatistics(): Promise<boolean> {
    // This is called when the admin presses "Restablecer estadísticas de entrenamiento"
    // We can clear some logs or metadata, or simulate it gracefully with true DB cleanup.
    try {
      // Direct query on workouts
      const { error } = await supabase
        .from('workouts')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // delete all
      
      if (error) {
        console.warn('⚠️ Could not clear workouts:', error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.warn('⚠️ Exception clearing workout stats:', e);
      return false;
    }
  }
};
