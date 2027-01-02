export const preferenceKey = 'alderpath.measurement.v2';
export type Choice = 'granted' | 'denied';
const lifetime = 30 * 86400000;
const fields = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'gclid', 'gbraid', 'wbraid', 'fbclid', 'li_fat_id'
] as const;

function firstTouch(url: URL, referrer: string, now: number) {
  const params: Partial<Record<typeof fields[number], string>> = {};
  for (const key of fields) {
    const value = url.searchParams.get(key)?.trim();
    if (value && /^[a-zA-Z0-9._~+ -]{1,256}$/.test(value)) params[key] = value;
  }
  let source = '';
  try {
    const ref = new URL(referrer);
    if (['https:', 'http:'].includes(ref.protocol)) source = ref.origin;
  } catch { /* Direct visits have no referrer. */ }

  return { ...params, landing_page: url.origin + url.pathname, referrer: source,
    captured_at: new Date(now).toISOString(), consent: 'granted' };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

// Keep consent and attribution together so a denial replaces the whole record.
export function readChoice(store: Store, now = Date.now()): Choice | '' {
  const raw = store.getItem(preferenceKey);
  if (!raw) return '';
  try {
    const record = JSON.parse(raw);
    if (Number.isFinite(record.expires) && record.expires > now && record.expires <= now + lifetime) {
      if (record.choice === 'denied' && !record.first_touch) return 'denied';
      if (record.choice === 'granted' && record.first_touch?.consent === 'granted') return 'granted';
    }
  } catch { /* Discard malformed records and prompt again. */ }
  store.removeItem(preferenceKey);
  return '';
}

export function metaAllowed(store: Store, now = Date.now()) {
  return !!readChoice(store, now) && JSON.parse(store.getItem(preferenceKey) || '{}')?.meta === true;
}

export function saveChoice(store: Store, choice: Choice, page: () => [URL, string], now = Date.now(), meta = false) {
  if (choice === 'granted' && readChoice(store, now) === 'granted') {
    const previous = JSON.parse(store.getItem(preferenceKey)!);
    store.setItem(preferenceKey, JSON.stringify({...previous, meta}));
    return;
  }
  if (choice === 'denied') store.removeItem(preferenceKey);
  store.setItem(preferenceKey, JSON.stringify({
    choice, meta, expires: now + lifetime,
    first_touch: choice === 'granted' ? firstTouch(...page(), now) : undefined
  }));
}
