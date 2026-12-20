// Saves progress (rooms done, wishes, scores, settings) in localStorage. Never crashes if blocked.
const KEY = 'praveenaa_birthday_v1';
const fresh = () => ({ introSeen: false, rooms: {}, wishes: [], scores: {}, settings: {} });

export function createStore() {
  let state = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...fresh(), ...JSON.parse(raw) };
  } catch (e) { console.warn('localStorage unavailable, progress will not be saved.', e); }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } };
  return {
    get state() { return state; },
    set(key, value) { state[key] = value; save(); },
    setting(key, value) { state.settings[key] = value; save(); },
    save,
    reset() { state = fresh(); save(); }
  };
}
