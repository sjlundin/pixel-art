// Local saves remain usable in memory when browser storage is blocked or full.
// Pending values belong to keys, never to the currently selected META object.
const persistence = { cache:new Map(), pending:new Map(), errors:new Set(), conflicts:new Set(), failedDeletes:new Set(), nextRetry:0 };
const store = {
  get(k) {
    if(persistence.pending.has(k))return persistence.pending.get(k).value;
    try {
      const value=localStorage.getItem(k);
      persistence.cache.set(k,value);if(!persistence.failedDeletes.has(k))persistence.errors.delete(k);return value;
    } catch (_) { persistence.errors.add(k);return persistence.cache.get(k)??null; }
  },
  known(k) { return persistence.cache.has(k); },
  saved(k) { return !persistence.pending.has(k)&&!persistence.errors.has(k); },
  set(k,value) {
    if(!store.known(k))store.get(k);
    const previous=persistence.pending.get(k);
    const hiddenLegacy=k==='meadow_file_1'&&persistence.cache.get(k)==null&&persistence.errors.has('meadow_meta_v2');
    persistence.pending.set(k,{value:String(value),unknown:previous?.unknown??(!store.known(k)||hiddenLegacy)});
    return flushStorageKey(k);
  },
  del(k) {
    // A failed deletion stays visibly present and must be explicitly requested again.
    if(persistence.conflicts.has(k)||persistence.pending.get(k)?.unknown){persistence.errors.add(k);return false;}
    try { localStorage.removeItem(k); }
    catch (_) { persistence.errors.add(k);persistence.failedDeletes.add(k);return false; }
    persistence.pending.delete(k);persistence.cache.set(k,null);
    persistence.errors.delete(k);persistence.failedDeletes.delete(k);persistence.conflicts.delete(k);return true;
  },
};
function flushStorageKey(k) {
  const entry=persistence.pending.get(k);if(!entry)return store.saved(k);
  if(persistence.conflicts.has(k))return false;
  try {
    if(entry.unknown&&/^meadow_file_[123]$/.test(k)){
      // An unreadable slot is not an empty slot. Never overwrite a hidden garden,
      // including a legacy garden that has not yet been copied into file 1.
      const existing=localStorage.getItem(k);
      const legacy=k==='meadow_file_1'?localStorage.getItem('meadow_meta_v2'):null;
      if(existing!==null||legacy!==null){persistence.conflicts.add(k);return false;}
      entry.unknown=false;
    }
    localStorage.setItem(k,entry.value);
    persistence.cache.set(k,entry.value);persistence.pending.delete(k);persistence.errors.delete(k);
    return true;
  } catch (_) { persistence.errors.add(k);return false; }
}
function progressUnsaved() { return !!FILE&&!store.saved(fileKey(FILE)); }
function storageTrouble() { return persistence.pending.size>0||persistence.errors.size>0||persistence.failedDeletes.size>0; }
function retryStorage() {
  if(persistence.failedDeletes.size){
    // Check removal availability using a reserved, unused key. Never retry deleting
    // a garden behind the player's back after a failed confirmation.
    try {
      localStorage.removeItem('meadow_storage_probe');
      for(const k of persistence.failedDeletes)persistence.errors.delete(k);
      persistence.failedDeletes.clear();
    } catch (_) { /* the persistent warning remains */ }
  }
  for(const k of [...persistence.errors])if(!persistence.pending.has(k))store.get(k);
  for(const k of [...persistence.pending.keys()])flushStorageKey(k);
  migrateSaves();
  return !storageTrouble();
}
// These are presentation substitutions, not changes to reward lifetimes or saved data.
// Apply before paragraph wrapping so failure copy obeys the same layout rules.
function progressText(value) {
  const s=String(value);if(!progressUnsaved())return s;
  return s.replace(/RELOAD: KEEP UNLOCKS; LOSE THIS UNBANKED EXPEDITION\./g,'RELOAD LOSES UNSAVED PROGRESS. KEEP THIS PAGE OPEN.')
    .replace(/BANKED PROGRESS/g,'PROGRESS IN MEMORY')
    .replace(/DISCOVERIES SECURED/g,'DISCOVERIES IN MEMORY')
    .replace(/UNLOCKED PERMANENTLY/g,'UNLOCKED IN MEMORY')
    .replace(/PERMANENTLY/g,'IN THIS SESSION').replace(/PERMANENT/g,'SESSION ONLY')
    .replace(/permanently/g,'for this session').replace(/permanent/g,'session-only')
    .replace(/\bsaved\b/g,'kept in memory').replace(/safely recorded at home/g,'kept in memory at home')
    .replace(/BOOK SECURED/g,'BOOK IN MEMORY')
    .replace(/is secured/g,'is held in memory').replace(/is safe\./g,'is held in memory.')
    .replace(/Secured starting point/g,'Starting point in memory');
}
