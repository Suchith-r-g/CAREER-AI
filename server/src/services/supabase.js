import { createClient } from '@supabase/supabase-js';

let client;

function getClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return null;
  }

  if (!client) {
    client = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false }
    });
  }

  return client;
}

export async function recordCoachingSession(entry) {
  const supabase = getClient();
  if (!supabase) {
    return { skipped: true };
  }

  const { error } = await supabase.from('coaching_sessions').insert({
    kind: entry.kind,
    prompt: entry.prompt,
    response: entry.response,
    profile: entry.profile,
    created_at: new Date().toISOString()
  });

  if (error) {
    console.warn('Supabase insert failed:', error.message);
  }

  return { skipped: false };
}
