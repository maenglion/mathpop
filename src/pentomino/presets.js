import { PIECE_IDS } from "./shapes.js";
const entries = [
  ["5x5-A",5,5,["L","N","P","U","I"],[],["LLNPP","LNNPP","LNUPU","LNUUU","IIIII"]],
  ["5x5-B",5,5,["F","L","V","W","P"],[],["FLLLL","FFFWL","VFWWP","VWWPP","VVVPP"]],
  ["5x4-A",5,4,["F","L","T","Y"],[],["FYYYY","FFFYT","LFTTT","LLLLT"]],
  ["5x3-A",5,3,["L","V","N"],[],["VLLLL","VNNNL","VVVNN"]],
  ["6x5-A",6,5,["F","I","V","W","N","L"],[],["FIIIII","FFFWNL","VFWWNL","VWWNNL","VVVNLL"]],
  ["10x6-A",10,6,PIECE_IDS,[],["FLLLLWWTTT","FFFNLXWWTI","YFNNXXXWTI","YYNZZXVVVI","YUNUZPPPVI","YUUUZZPPVI"]],
  ["6x6-hole-A",6,6,["F","I","L","P","N","Z","V"],[[2,2]],["FIIIII","FFFVVV","LF#ZZV","LLLLZV","PPNNZZ","PPPNNN"]],
  ["8x8-hole-A",8,8,PIECE_IDS,[[3,3],[3,4],[4,3],[4,4]],["LLWWXVVV","LWWXXXPV","LWFFXPPV","LFF##PPZ","NNF##ZZZ","TNNNYZUU","TTTYYYYU","TIIIIIUU"]]
];
export const PRESETS = Object.freeze(entries.map(([id,width,height,pieceIds,blocked,solution]) =>
  Object.freeze({id,width,height,pieceIds:Object.freeze([...pieceIds]),
    blocked:Object.freeze(blocked.map(c => Object.freeze([...c]))),
    solution:Object.freeze([...solution])})));
export function rotateGrid(grid) {
  return Array.from({length:grid[0].length},(_,c) =>
    grid.map(row=>row[c]).reverse().join(""));
}
export function gridToPlacements(grid) {
  const byId = new Map();
  grid.forEach((row,r)=>Array.from(row).forEach((id,c)=>{
    if(id === "#") return;
    if(!byId.has(id)) byId.set(id,[]);
    byId.get(id).push([r,c]);
  }));
  return [...byId].map(([id,cells])=>({id,cells}));
}
