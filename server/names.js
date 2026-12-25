const substitutions = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' };
const blocked = /puta|puto|mierda|pendej|hijuep|malparid|carepich|picha|cabron|maricon|verga|culero|cono|joder|fuck|shit|bitch|asshole|dickhead|cunt|nigg[ae]|nigger|faggot|whore|slut|www|https?|puntocom/;

// Ordinary words and surnames that contain a blocked one.
const harmless = /vergara|pichardo|computa|disputa|diputa|reputa|icono|reconoc|economi/g;

export function cleanName(input) {
  if (typeof input !== 'string') return null;
  const name = input.normalize('NFC').trim().replace(/ +/g, ' ');
  if (!/^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ0-9 ._-]{2,16}$/.test(name) || name.replace(/[ ._-]/g, '').length < 2) return null;
  // A period is for initials and abbreviations ("L. Diego"), not for addresses ("foo.es").
  if (/[^ .]{2,}\.[^ .]|\.[^ .]{2,3}(?![^ .])/.test(name)) return null;
  // Whole words, so "Marco Noguera" passes; pieces of one or two letters are joined to their neighbors, so "p u t a" does not.
  const plain = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ._-]/g, '')
    .replace(/[0134578]/g, digit => substitutions[digit])
    .replace(/(?<=(?:^|[ ._-])[a-z0-9]{1,2})[ ._-]+|[ ._-]+(?=[a-z0-9]{1,2}(?:[ ._-]|$))/g, '').replace(harmless, ' ');
  return blocked.test(plain) || blocked.test(plain.replace(/(.)\1+/g, '$1')) ? null : name;
}
