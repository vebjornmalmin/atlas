// Norwegian number words. Years are said the way people say them («atten fjorten»), and written with a space:
// the Norwegian voice reads that exactly like the number itself. Checked by comparing the sound files.
const ONES = ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten'];
const TENS = ['', '', 'tjue', 'tretti', 'førti', 'femti', 'seksti', 'sytti', 'åtti', 'nitti'];
const ORDINALS = ['nullte', 'første', 'andre', 'tredje', 'fjerde', 'femte', 'sjette', 'sjuende', 'åttende', 'niende', 'tiende', 'ellevte', 'tolvte', 'trettende', 'fjortende', 'femtende', 'sekstende', 'syttende', 'attende', 'nittende'];
const LARGE = [[1e12, 'billion', 'billioner'], [1e9, 'milliard', 'milliarder'], [1e6, 'million', 'millioner']];

const under100 = (n, neuter) => n < 20 ? n === 1 && neuter ? 'ett' : ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? n % 10 === 1 && neuter ? 'ett' : ONES[n % 10] : ''}`;
function under1000(n, neuter) {
  const hundreds = Math.floor(n / 100), rest = n % 100;
  if (!hundreds) return under100(rest, neuter);
  return `${hundreds === 1 ? '' : `${ONES[hundreds]} `}hundre${rest ? ` og ${under100(rest, neuter)}` : ''}`;
}
/** A whole number in words. `neuter` is for «ett land», «tjueett år». */
export function cardinal(value, {neuter = false} = {}) {
  let n = Math.abs(Math.trunc(Number(value)));
  if (!Number.isSafeInteger(n)) return String(value);
  const minus = Number(value) < 0 ? 'minus ' : '';
  if (n < 1000) return minus + under1000(n, neuter);
  const parts = [];
  for (const [size, one, many] of LARGE) { const count = Math.floor(n / size); if (count) parts.push(`${under1000(count, false)} ${count === 1 ? one : many}`); n %= size; }
  const thousands = Math.floor(n / 1000), rest = n % 1000;
  // «ett» is only said in the middle: «tusen kroner», but «en million ett tusen».
  if (thousands) parts.push(`${thousands === 1 ? parts.length ? 'ett ' : '' : `${under1000(thousands, true)} `}tusen`);
  if (rest) parts.push(rest < 100 ? `og ${under100(rest, neuter)}` : under1000(rest, neuter));
  return minus + parts.join(' ');
}

/** «14.» as «fjortende». */
export function ordinal(value) {
  const n = Math.trunc(Number(value));
  if (!(n >= 0 && n < 1000)) return cardinal(value);
  if (n >= 100) { const rest = n % 100; return rest ? `${under1000(n - rest)} og ${ordinal(rest)}` : `${under1000(n)}de`; }
  if (n < 20) return ORDINALS[n];
  if (n === 20) return 'tjuende';
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ORDINALS[n % 10] : 'ende'}`;
}

/** A year. From 1100 to 1999 it is said in two halves; 1000–1099 as «ti sekstiseks»; everything else as a plain number. */
export function yearWords(value) {
  const n = Math.trunc(Number(value));
  if (n < 1001 || n > 1999) return cardinal(n);
  const century = Math.floor(n / 100), rest = n % 100;
  if (century === 10) return rest < 10 ? cardinal(n) : `ti ${under100(rest)}`;
  return `${ONES[century]} ${rest === 0 ? 'hundre' : rest < 10 ? `hundre og ${ONES[rest]}` : under100(rest)}`;
}

/** «53,5» as «femtitre komma fem», «0,04» as «null komma null fire». */
export function decimal(whole, fraction) {
  const digits = String(fraction);
  const tail = digits.length <= 2 && digits[0] !== '0' ? under100(Number(digits)) : [...digits].map(digit => ONES[Number(digit)]).join(' ');
  return `${cardinal(whole)} komma ${tail}`;
}

/** «1840-tallet» as «atten førtitallet», «1960-årene» as «nitten sekstiårene», «400-tallet» as «fire hundretallet». */
export function periodWords(value, ending) {
  const n = Number(value), hundreds = n % 100 === 0;
  if (!hundreds && n < 100) return `${under100(n)}${ending}`;
  const words = n >= 1001 && n <= 1999 ? yearWords(n) : cardinal(n);
  return `${words}${ending}`;
}

const ROMAN = {I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000};
/** The value of a Roman numeral, or 0 when the letters are not one. */
export function roman(text) {
  if (!/^(?=[IVXLCDM])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(text)) return 0;
  return [...text].reduce((sum, letter, at) => sum + (ROMAN[letter] < (ROMAN[text[at + 1]] || 0) ? -ROMAN[letter] : ROMAN[letter]), 0);
}
