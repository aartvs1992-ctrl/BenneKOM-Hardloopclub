// Server-only opslaglaag. Met SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY praat hij met Supabase,
// zonder die variabelen gebruikt hij een tijdelijke opslag in het geheugen met voorbeelddata
// (handig om lokaal te testen; verdwijnt bij een herstart).
import { createClient } from '@supabase/supabase-js';
import { SEED_EVENTS, SEED_NEWS, SEED_MEDIA, SEED_PARTNERS } from './seed';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const usingSupabase = Boolean(url && key);

const sb = usingSupabase ? createClient(url, key, { auth: { persistSession: false } }) : null;

const mem = globalThis.__bkMem || (globalThis.__bkMem = {
  events: SEED_EVENTS.map((e) => ({ ...e })),
  participants: [],
  rides: [],
  ride_passengers: [],
  challenge_results: [],
  news: SEED_NEWS.map((n, i) => ({ id: 'n' + i, ...n })),
  suggestions: [],
  push_subscriptions: [],
  photos: [],
  photo_likes: [],
  files: {}, // alleen zonder Supabase: foto's als data-URL in het geheugen
});
if (!mem.photos) Object.assign(mem, { photos: [], photo_likes: [], files: {} });
if (!mem.strava_links) Object.assign(mem, { strava_links: [], strava_efforts: [] });
if (!mem.profiles) mem.profiles = [];
if (!mem.badge_log) mem.badge_log = [];
if (!mem.cooper_results) mem.cooper_results = [];
if (!mem.cs_results) mem.cs_results = [];
if (!mem.photo_tags) mem.photo_tags = [];
if (!mem.race_results) mem.race_results = [];
if (!mem.personal_records) mem.personal_records = [];
if (!mem.feed_claps) mem.feed_claps = [];
if (!mem.shirt_interest) mem.shirt_interest = [];
if (!mem.singlet_claims) mem.singlet_claims = [];
if (!mem.messages) Object.assign(mem, { messages: [], dm_settings: [] });
if (!mem.partners) mem.partners = SEED_PARTNERS.map((m, i) => ({ id: 'p' + i, ...m }));
if (!mem.media) mem.media = SEED_MEDIA.map((m, i) => ({ id: 'm' + i, ...m }));

// ---- foto-opslag (bucket 'photos') ----
export async function putFile(path, buffer, contentType) {
  if (sb) {
    const { error } = await sb.storage.from('photos').upload(path, buffer, { contentType, upsert: false, cacheControl: '31536000' });
    if (error) throw new Error(error.message);
    return;
  }
  mem.files[path] = `data:${contentType};base64,${Buffer.from(buffer).toString('base64')}`;
}

export function fileUrl(path) {
  if (sb) return sb.storage.from('photos').getPublicUrl(path).data.publicUrl;
  return mem.files[path] || '';
}

// Eenmalige upload-link, zodat de browser een (groot) bestand rechtstreeks naar de opslag stuurt.
export async function signedUpload(path) {
  if (!sb) return null;
  const { data, error } = await sb.storage.from('photos').createSignedUploadUrl(path);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export async function deleteFile(path) {
  if (sb) { await sb.storage.from('photos').remove([path]); return; }
  delete mem.files[path];
}

const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));
const matches = (row, match) => Object.entries(match).every(([k, v]) => row[k] === v);

export async function all(table) {
  if (sb) {
    const { data, error } = await sb.from(table).select('*');
    if (error) throw new Error(error.message);
    return data;
  }
  return mem[table].map((r) => ({ ...r }));
}

// Hele tabel, ook als hij groter is dan de 1000 rijen die Supabase per keer teruggeeft
export async function allPaged(table) {
  if (!sb) return all(table);
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select('*').range(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

// Alleen de rijen die overeenkomen (filtert in de database, niet de hele tabel ophalen)
export async function find(table, match) {
  if (sb) {
    let q = sb.from(table).select('*');
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }
  return mem[table].filter((r) => matches(r, match)).map((r) => ({ ...r }));
}

// Meerdere rijen in één keer opslaan
export async function upsertMany(table, rows, conflictKeys) {
  if (!rows.length) return;
  if (sb) {
    const { error } = await sb.from(table).upsert(rows, { onConflict: conflictKeys.join(',') });
    if (error) throw new Error(error.message);
    return;
  }
  for (const r of rows) await upsert(table, r, conflictKeys);
}

export async function insert(table, row) {
  if (sb) {
    const { data, error } = await sb.from(table).insert(row).select().single();
    if (error) throw new Error(error.message);
    return data;
  }
  const r = { id: row.id || uid(), created_at: new Date().toISOString(), ...row };
  mem[table].push(r);
  return r;
}

export async function upsert(table, row, conflictKeys) {
  if (sb) {
    const { error } = await sb.from(table).upsert(row, { onConflict: conflictKeys.join(',') });
    if (error) throw new Error(error.message);
    return row;
  }
  const match = Object.fromEntries(conflictKeys.map((k) => [k, row[k]]));
  const i = mem[table].findIndex((r) => matches(r, match));
  if (i >= 0) mem[table][i] = { ...mem[table][i], ...row };
  else mem[table].push({ created_at: new Date().toISOString(), ...row });
  return row;
}

// Alleen de opgegeven velden aanpassen bij de rij(en) die overeenkomen
export async function update(table, match, patch) {
  if (sb) {
    let q = sb.from(table).update(patch);
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return;
  }
  mem[table] = mem[table].map((r) => (matches(r, match) ? { ...r, ...patch } : r));
}

export async function remove(table, match) {
  if (sb) {
    let q = sb.from(table).delete();
    for (const [k, v] of Object.entries(match)) q = q.eq(k, v);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return;
  }
  mem[table] = mem[table].filter((r) => !matches(r, match));
  if (table === 'rides' && match.id) mem.ride_passengers = mem.ride_passengers.filter((p) => p.ride_id !== match.id);
}

// Singlet claimen zonder dat er meer geclaimd wordt dan de voorraad: 'ok', 'al' (heeft er al één) of 'op' (maat uitverkocht)
export async function claimSinglet(batch, device, name, size, stock) {
  if (sb) {
    const { data, error } = await sb.rpc('claim_singlet', { p_batch: batch, p_device: device, p_name: name, p_size: size, p_stock: stock });
    if (error) throw new Error('singlet_claims: ' + error.message);
    return data;
  }
  const rows = mem.singlet_claims.filter((r) => r.batch === batch);
  if (rows.some((r) => r.device_id === device)) return 'al';
  if (rows.filter((r) => r.size === size).length >= stock) return 'op';
  mem.singlet_claims.push({ id: uid(), batch, device_id: device, name, size, status: 'geclaimd', created_at: new Date().toISOString() });
  return 'ok';
}
