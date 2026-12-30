// The photos of the catches. They stay on this phone, in IndexedDB: smaller than the original and without its hidden data, such as the position.
const SIDE = 1600, DAY = 864e5;
let base;
const open = () => base = base || new Promise((ok, no) => {
  const r = indexedDB.open("beliscou", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("photos");
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
}).catch(e => { base = null; throw e; });
async function run(mode, act) {
  const t = (await open()).transaction("photos", mode), r = act(t.objectStore("photos"));
  return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error || new Error("photo store")); });
}
export const MAX = 4;   // photos in one catch
export const isId = x => typeof x === "string" && /^[a-z0-9]{10,24}$/.test(x);

export async function picture(blob) {
  const url = URL.createObjectURL(blob), img = new Image();
  try { img.src = url; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 6e4); }
}
/** Drawing it again makes it small and drops the camera's data. */
async function shrink(file) {
  const img = await picture(file), k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("no picture")), "image/jpeg", .82));
}
// Kept as bytes: some iPhones lose a Blob kept in IndexedDB.
const put = async (id, blob) => { const bytes = await blob.arrayBuffer(); await run("readwrite", s => s.put(bytes, id)); return id; };
export const add = async file => put(Date.now().toString(36) + Math.random().toString(36).slice(2, 8).padEnd(6, "0"), await shrink(file));
export const get = async id => { const bytes = await run("readonly", s => s.get(id)); return bytes ? new Blob([bytes], {type: "image/jpeg"}) : null; };

/** Removes photos no catch uses. One day of grace: a catch may still be open. */
export async function tidy(used) {
  for (const id of await run("readonly", s => s.getAllKeys())) if (!used.has(id) && Date.now() - parseInt(id.slice(0, -6), 36) > DAY) await run("readwrite", s => s.delete(id));
}

// For the backup file
export async function pack(ids) {
  const out = {};
  for (const id of ids) { const b = await get(id).catch(() => null); if (b) out[id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); }
  return out;
}
export async function unpack(photos, used) {
  let n = 0;
  for (const [id, url] of Object.entries(photos || {})) {
    if (!isId(id) || !used.has(id) || typeof url !== "string" || !url.startsWith("data:image/jpeg;base64,") || await get(id)) continue;
    await put(id, new Blob([Uint8Array.from(atob(url.slice(23)), c => c.charCodeAt(0))])); n++;
  }
  return n;
}
