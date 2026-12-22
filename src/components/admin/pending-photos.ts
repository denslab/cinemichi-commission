/**
 * Photos picked on the New work page, held in memory until the work exists.
 * Creating a work is a soft navigation to its edit page, so this module keeps
 * its state across it; a reload drops it, which is fine.
 *
 * Guarded so photos only land on the work that was just created: the form
 * must have been submitted (armed), and they are taken within two minutes.
 */
let files: File[] = [];
let armedAt = 0;

export function setPending(next: File[]) {
  files = next;
}

export function armPending() {
  if (files.length) armedAt = Date.now();
}

export function isArmed() {
  return armedAt > 0;
}

export function clearPending() {
  files = [];
  armedAt = 0;
}

export function takePending(): File[] {
  const ok = armedAt > 0 && Date.now() - armedAt < 2 * 60 * 1000;
  const out = ok ? files : [];
  clearPending();
  return out;
}
