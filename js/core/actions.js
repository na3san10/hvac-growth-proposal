/* Buttons say data-do="name"; the function with that name lives here. Sections add their own with act({...}). */
export const ACTS = {};
export const act = map => Object.assign(ACTS, map);

/* Reads and writes a path like "quote.lines.#google.once". A part starting with # finds an item by its id. */
const step = (o, k) => (k[0] === '#' ? o?.find(x => x.id === k.slice(1)) : o?.[k]);
export const at = (root, path) => path.split('.').reduce(step, root);
export function put(root, path, value) { const keys = path.split('.'), last = keys.pop(), o = keys.reduce(step, root); if (o) o[last] = value; }
