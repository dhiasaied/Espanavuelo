// The pictures of the Passport, one for each visit, in the browser's own database: there is room there for hundreds, while localStorage is nearly full of the album. Nothing leaves the computer.
const NAME = 'barcelona-by-bike-carnet', ROOM = 'photos', here = new Map(); // here: what was taken since the page opened, also where the browser keeps nothing
let opening = null;
const open = () => opening ??= new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(ROOM); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
const ask = async (way, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction(ROOM, way), q = fn(t.objectStore(ROOM)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
const key = (id, visit) => `${id} ${visit.at}`;
/** Keeps a picture; false if it lasts only as long as the page. */
export async function keep(id, visit, url) { here.set(key(id, visit), url); try { await ask('readwrite', s => s.put(url, key(id, visit))); return true; } catch (e) { console.warn('carnet: the picture is not kept', e); return false; } }
export async function find(id, visit) { const k = key(id, visit); if (here.has(k)) return here.get(k); try { return await ask('readonly', s => s.get(k)) || null; } catch { return null; } }
