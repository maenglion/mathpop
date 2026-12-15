import {integer} from './grid.js';

export function doublingTable(unit, bundles) {
  integer(unit,1,1000000);
  integer(bundles,1,1000000);
  const rows = [];
  for (let n=1; n<=bundles; n*=2) {
    rows.push({bundles:n, items:unit*n, selected:Math.floor(bundles/n)%2===1});
  }
  return rows;
}

export function placeDigits(value, base) {
  integer(value,0,Number.MAX_SAFE_INTEGER);
  integer(base,2,1000);
  const digits = [];
  do {
    digits.unshift(value % base);
    value = Math.floor(value/base);
  } while (value);
  return digits;
}

// Separate tokens avoid ambiguous concatenation when a glyph takes several characters.
function checkAlphabet(tokens) {
  if (!Array.isArray(tokens) || tokens.length<2 || tokens.length>1000 ||
      !tokens.every(t=>typeof t==='string' && t.trim()) || new Set(tokens).size!==tokens.length)
    throw new RangeError('서로 다른 기호가 두 개 이상 필요합니다.');
}
export function encodeNumber(value, alphabet) {
  checkAlphabet(alphabet);
  return placeDigits(value,alphabet.length).map(i=>alphabet[i]);
}
export function decodeNumber(tokens, alphabet) {
  checkAlphabet(alphabet);
  if (!Array.isArray(tokens)||!tokens.length) throw new TypeError('기호가 필요합니다.');
  return tokens.reduce((n,t)=>integer(n*alphabet.length+integer(alphabet.indexOf(t),0,alphabet.length-1),
    0,Number.MAX_SAFE_INTEGER),0);
}

export function ancientNumber(value, system) {
  if (system==='babylon') return placeDigits(value,60);
  if (system==='maya') return placeDigits(value,20).map(v=>({bars:Math.floor(v/5),dots:v%5,zero:v===0}));
  if (system==='egypt') {
    integer(value,1,9999999);
    const digits=placeDigits(value,10);
    return digits.flatMap((count,i)=>count?[{unit:10**(digits.length-i-1),count}]:[]);
  }
  if (system!=='roman') throw new RangeError('알 수 없는 수 표기입니다.');
  integer(value,1,3999);
  let result='';
  for (const [v,t] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
    [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]) {
    while (value>=v) {result+=t; value-=v;}
  }
  return result;
}

// 1/a + 1/b = p/q with a < b implies q/p < a < 2q/p.
export function twoUnitFractions(p,q) {
  integer(q,2,100000); integer(p,1,q-1);
  const pairs=[];
  for (let a=Math.floor(q/p)+1;a*p<2*q;a++) {
    const b=q*a/(p*a-q);
    if (Number.isInteger(b) && b>a) pairs.push([a,b]);
  }
  return pairs;
}

export function shiftCipher(word, offset) {
  if (typeof word!=='string'||!/^[A-Z]+$/.test(word)) throw new TypeError('A~Z로 입력하세요.');
  integer(offset,-25,25);
  return [...word].map(c=>String.fromCharCode(65+(c.charCodeAt(0)-65+offset+26)%26)).join('');
}
