import {integer} from './grid.js';

// Coin numbers start at 1. For one known-light coin, the remaining group
// is the unweighed group. Never present an impossible outcome as a branch.
export function lighterCoin(n) {
  integer(n,1,729);
  function search(coins) {
    if (coins.length===1) return {coin:coins[0],worst:0};
    const k=Math.round(coins.length/3);
    const left=coins.slice(0,k),right=coins.slice(k,2*k),rest=coins.slice(2*k);
    const cases={leftLight:search(left),rightLight:search(right)};
    if (rest.length) cases.balance=search(rest);
    return {left,right,cases,worst:1+Math.max(...Object.values(cases).map(b=>b.worst))};
  }
  return search(Array.from({length:n},(_,i)=>i+1));
}

// One unknown coin may be heavier OR lighter. +1 places a coin on the
// left, -1 on the right. The three comparisons are fixed in advance.
export function twelveCoins() {
  const plan=[
    [0,0,0,0, 1, 1, 1,-1,-1,-1, 1,-1],
    [0,1,1,1,-1,-1,-1, 0, 0, 0, 1,-1],
    [1,-1,0,1,-1,0, 1, 1, 0,-1,-1, 0]
  ];
  const weighings=plan.map(row=>{
    const side=sign=>row.flatMap((v,i)=>v===sign?[i+1]:[]);
    return {left:side(1),right:side(-1)};
  });
  const candidates=plan[0].flatMap((_,i)=>[1,-1].map(sign=>({
    coin:i+1,kind:sign===1?'heavy':'light',
    outcomes:plan.map(row=>['rightHeavy','balance','leftHeavy'][1+sign*row[i]])
  })));
  return {weighings,candidates};
}
