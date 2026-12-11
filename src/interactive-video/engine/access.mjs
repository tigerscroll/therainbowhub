/** A bare utm flag or any standard utm_* parameter enables the player. @param {string} search */
export function hasUtmParameter(search) {
  return [...new URLSearchParams(search).keys()].some(key => /^utm(?:_|$)/i.test(key));
}
