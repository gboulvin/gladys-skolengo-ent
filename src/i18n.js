// Multi-language texts shown by the code (messages, widget content). Gladys
// picks the user's language and falls back to `en`.

/**
 * Build a multi-language object.
 * @param {string} en
 * @param {string} fr
 * @param {string} de
 * @param {string} es
 */
export function msg(en, fr, de, es) {
  return { en, fr, de, es };
}
