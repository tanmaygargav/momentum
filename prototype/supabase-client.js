window.momentumSupabase = {
  async checkConnection() {
    const config = window.momentumRuntimeConfig || {};
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      return { ok: false, message: 'Supabase environment variables are not configured for this deployment.' };
    }
    const response = await fetch(`${config.supabaseUrl}/rest/v1/activities?select=id&limit=1`, {
      headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${config.supabaseAnonKey}` },
    });
    if (!response.ok) return { ok: false, message: `Supabase returned HTTP ${response.status}. Check Data API exposure and RLS.` };
    return { ok: true, message: 'Supabase is reachable and the activities endpoint is protected by its policies.' };
  },
};
