import { supabase } from '../lib/supabase';

export interface BirthdayGreeting {
  id: string;
  to_user_id: string;
  message: string;
  from_name: string;
  date: string;
  confirmed: boolean;
}

class BirthdayService {
  private STORAGE_KEY_CONFIRMED = 'flexflow-confirmed-birthdays';
  private STORAGE_KEY_GREETINGS = 'flexflow-birthday-greetings';

  // Get list of confirmed celebrations for the current year
  getConfirmedCelebrations(): Record<string, boolean> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY_CONFIRMED);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  // Confirm celebration for a user in the current year
  confirmCelebration(userId: string, year: number = new Date().getFullYear()) {
    try {
      const confirmed = this.getConfirmedCelebrations();
      confirmed[`${userId}-${year}`] = true;
      localStorage.setItem(this.STORAGE_KEY_CONFIRMED, JSON.stringify(confirmed));
      
      // Dispatch event to update UI instantly
      window.dispatchEvent(new CustomEvent('flexflow-birthdays-changed'));
    } catch (e) {
      console.error('Error confirming celebration:', e);
    }
  }

  // Check if a user's celebration is confirmed for the current year
  isCelebrationConfirmed(userId: string, year: number = new Date().getFullYear()): boolean {
    const confirmed = this.getConfirmedCelebrations();
    return !!confirmed[`${userId}-${year}`];
  }

  // Get all sent greetings
  getAllGreetings(): BirthdayGreeting[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY_GREETINGS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  // Send a birthday greeting to a specific user and sync to Supabase
  async sendGreeting(toUserId: string, message: string, fromName: string) {
    try {
      // 1. Keep local storage backup
      const greetings = this.getAllGreetings();
      const newGreeting: BirthdayGreeting = {
        id: crypto.randomUUID(),
        to_user_id: toUserId,
        message,
        from_name: fromName,
        date: new Date().toISOString(),
        confirmed: false
      };
      greetings.push(newGreeting);
      localStorage.setItem(this.STORAGE_KEY_GREETINGS, JSON.stringify(greetings));

      // 2. Persist to Supabase
      const { data, error: fetchErr } = await supabase
        .from('profiles')
        .select('birthday_greeting')
        .eq('id', toUserId)
        .maybeSingle();

      let activeGreetings: BirthdayGreeting[] = [];
      if (!fetchErr && data?.birthday_greeting) {
        try {
          const parsed = JSON.parse(data.birthday_greeting);
          if (Array.isArray(parsed)) {
            activeGreetings = parsed;
          } else if (parsed && typeof parsed === 'object') {
            activeGreetings = [parsed as any];
          }
        } catch {
          // ignore
        }
      }

      activeGreetings.push(newGreeting);

      // Save column updates safely (silently ignoring if column doesn't exist yet, we catch anyway)
      const { error: updateErr } = await supabase
        .from('profiles')
        .update({ 
          birthday_greeting: JSON.stringify(activeGreetings) 
        })
        .eq('id', toUserId);

      if (updateErr) {
        console.error('Error saving greeting to Supabase:', updateErr);
      }
      
      // Dispatch event for instant update
      window.dispatchEvent(new CustomEvent('flexflow-greetings-changed'));
    } catch (e) {
      console.error('Error sending greeting:', e);
    }
  }

  // Get greetings received by a specific user (local only)
  getGreetingsForUser(userId: string): BirthdayGreeting[] {
    const greetings = this.getAllGreetings();
    return greetings.filter(g => g.to_user_id === userId);
  }

  // Fetch greetings from Supabase and sync with local storage for recipient
  async fetchAndSyncGreetingsForUser(userId: string): Promise<BirthdayGreeting[]> {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('birthday_greeting')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        let dbGreetings: BirthdayGreeting[] = [];
        if (data.birthday_greeting) {
          try {
            const parsed = JSON.parse(data.birthday_greeting);
            if (Array.isArray(parsed)) {
              dbGreetings = parsed;
            } else if (parsed && typeof parsed === 'object') {
              dbGreetings = [parsed as any];
            }
          } catch {
            // ignore
          }
        }

        const localGreetings = this.getAllGreetings();
        
        // Merge dbGreetings into localGreetings (avoiding duplicates by id)
        let merged = [...localGreetings];
        dbGreetings.forEach(dbG => {
          if (!merged.some(g => g.id === dbG.id)) {
            merged.push(dbG);
          } else {
            // Update the state from DB if db has it as confirmed or unconfirmed
            merged = merged.map(g => g.id === dbG.id ? { ...g, confirmed: dbG.confirmed } : g);
          }
        });

        localStorage.setItem(this.STORAGE_KEY_GREETINGS, JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent('flexflow-greetings-changed'));
        return merged.filter(g => g.to_user_id === userId);
      }
    } catch (e) {
      console.error('Error syncing greetings:', e);
    }
    return this.getGreetingsForUser(userId);
  }

  // Mark all greetings as confirmed/read for a user
  async acknowledgeGreetingsForUser(userId: string) {
    try {
      const greetings = this.getAllGreetings();
      const updated = greetings.map(g => {
        if (g.to_user_id === userId) {
          return { ...g, confirmed: true };
        }
        return g;
      });
      localStorage.setItem(this.STORAGE_KEY_GREETINGS, JSON.stringify(updated));

      // Update in Supabase
      const { data, error: fetchErr } = await supabase
        .from('profiles')
        .select('birthday_greeting')
        .eq('id', userId)
        .maybeSingle();

      if (!fetchErr && data?.birthday_greeting) {
        let activeGreetings: BirthdayGreeting[] = [];
        try {
          const parsed = JSON.parse(data.birthday_greeting);
          if (Array.isArray(parsed)) {
            activeGreetings = parsed;
          } else if (parsed && typeof parsed === 'object') {
            activeGreetings = [parsed as any];
          }
        } catch {
          // ignore
        }

        const updatedDb = activeGreetings.map(g => ({ ...g, confirmed: true }));

        await supabase
          .from('profiles')
          .update({ 
            birthday_greeting: JSON.stringify(updatedDb) 
          })
          .eq('id', userId);
      }

      window.dispatchEvent(new CustomEvent('flexflow-greetings-changed'));
    } catch (e) {
      console.error('Error acknowledging greetings:', e);
    }
  }

  // Delete a greeting
  deleteGreeting(id: string) {
    try {
      const greetings = this.getAllGreetings();
      const filtered = greetings.filter(g => g.id !== id);
      localStorage.setItem(this.STORAGE_KEY_GREETINGS, JSON.stringify(filtered));
      window.dispatchEvent(new CustomEvent('flexflow-greetings-changed'));
    } catch (e) {
      console.error('Error deleting greeting:', e);
    }
  }
}

export const birthdayService = new BirthdayService();
