/* A tiny event bus so buttons anywhere can talk to the pile without prop drilling. */
const target = new EventTarget();
export const emit = (type, detail) => target.dispatchEvent(new CustomEvent(type, { detail }));
export function on(type, fn) {
  const handler = (ev) => fn(ev.detail);
  target.addEventListener(type, handler);
  return () => target.removeEventListener(type, handler);
}
