const SESSION_KEY = 'momentum-supabase-session';

function config() {
  return window.momentumRuntimeConfig || {};
}

function headers(accessToken, extra = {}) {
  return { apikey: config().supabaseAnonKey, Authorization: `Bearer ${accessToken || config().supabaseAnonKey}`, ...extra };
}

function session() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; }
}

async function request(path, options = {}, accessToken) {
  const response = await fetch(`${config().supabaseUrl}${path}`, { ...options, headers: headers(accessToken, options.headers) });
  const body = await response.text();
  if (!response.ok) throw new Error(body || `Supabase returned HTTP ${response.status}`);
  return body ? JSON.parse(body) : null;
}

window.momentumSupabase = {
  getSession: session,
  async signIn(email, password) {
    const result = await request('/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(result));
    return result;
  },
  signOut() { sessionStorage.removeItem(SESSION_KEY); },
  async checkConnection() {
    const values = config();
    if (!values.supabaseUrl || !values.supabaseAnonKey) {
      return { ok: false, message: 'Supabase environment variables are not configured for this deployment.' };
    }
    const response = await fetch(`${values.supabaseUrl}/rest/v1/activities?select=id&limit=1`, { headers: headers(session()?.access_token) });
    if (!response.ok) return { ok: false, message: `Supabase returned HTTP ${response.status}. Check Data API exposure and RLS.` };
    return { ok: true, message: 'Supabase is reachable and the activities endpoint is protected by its policies.' };
  },
  async getPublicActivities() {
    const values = config();
    if (!values.supabaseUrl || !values.supabaseAnonKey) return [];
    const query = 'select=id,sport,title,started_at,distance_meters,moving_time_seconds,elevation_gain_meters&visibility=eq.public&order=started_at.desc&limit=500';
    const response = await fetch(`${values.supabaseUrl}/rest/v1/activities?${query}`, { headers: headers() });
    if (!response.ok) throw new Error(`Supabase returned HTTP ${response.status}`);
    return response.json();
  },
  async importActivities(activities, filename, summary) {
    const current = session();
    if (!current?.access_token || !current.user?.id) throw new Error('Sign in as admin before importing activities.');
    const payload = activities.map(activity => ({
      owner_id: current.user.id,
      source: activity.source,
      source_activity_id: activity.sourceActivityId,
      sport: activity.sport,
      title: activity.title,
      started_at: activity.startedAt,
      distance_meters: activity.distanceMeters,
      moving_time_seconds: Math.round(activity.movingTimeSeconds),
      elevation_gain_meters: activity.elevationGainMeters,
      visibility: 'private',
    }));
    await request('/rest/v1/activities?on_conflict=owner_id,source,source_activity_id', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(payload) }, current.access_token);
    const safeFilename = filename.replace(/[<>]/g, '').slice(0, 255) || 'activities.csv';
    await request('/rest/v1/import_batches', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ owner_id: current.user.id, source: 'strava-csv', filename: safeFilename, total_rows: summary.totalRows, added_rows: summary.added, updated_rows: summary.updated, rejected_rows: summary.errors.length }) }, current.access_token);
    return { count: payload.length };
  },
  async setOwnedVisibility(visibility) {
    const current = session();
    if (!current?.access_token || !current.user?.id) throw new Error('Sign in as admin before changing visibility.');
    const safeVisibility = visibility === 'public' ? 'public' : 'private';
    await request(`/rest/v1/activities?owner_id=eq.${encodeURIComponent(current.user.id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ visibility: safeVisibility }) }, current.access_token);
    return safeVisibility;
  },
};
