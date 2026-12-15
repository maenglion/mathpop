// 좌표는 [row, col], 0부터 시작한다. UI와 솔버는 동일한 마스터를 사용한다.
export const MASTER = Object.freeze(Object.fromEntries(Object.entries({
  F: [".##", "##.", ".#."],
  I: ["#", "#", "#", "#", "#"],
  L: ["##", "#.", "#.", "#."],
  P: ["##.", "###"],
  N: ["##..", ".###"],
  T: ["###", ".#.", ".#."],
  U: ["#.#", "###"],
  V: ["#..", "#..", "###"],
  W: ["#..", "##.", ".##"],
  X: [".#.", "###", ".#."],
  Y: ["#.", "##", "#.", "#."],
  Z: ["##.", ".#.", ".##"]
}).map(([id, rows]) => [id, Object.freeze(rows)])));
export const PIECE_IDS = Object.freeze(Object.keys(MASTER));
export const MODES = Object.freeze(["free", "one-sided", "fixed"]);

export function checkMode(mode) {
  if (!MODES.includes(mode)) throw new RangeError("unknown mode: " + mode);
  return mode;
}
export function normalize(cells) {
  if (!Array.isArray(cells) || !cells.length || !cells.every(
    c => Array.isArray(c) && c.length === 2 && c.every(Number.isInteger)
  )) throw new TypeError("cells must be nonempty integer [row,col] pairs");
  const minR = Math.min(...cells.map(c => c[0]));
  const minC = Math.min(...cells.map(c => c[1]));
  return cells.map(([r,c]) => [r-minR,c-minC]).sort((a,b) => a[0]-b[0] || a[1]-b[1]);
}
export const shapeKey = cells => JSON.stringify(normalize(cells));
export function matrixToCells(matrix) {
  return matrix.flatMap((row,r) => Array.from(row,(v,c) => v === "#" ? [r,c] : null).filter(Boolean));
}
export function masterCells(id) {
  if (!Object.hasOwn(MASTER,id)) throw new RangeError("unknown piece: " + id);
  return matrixToCells(MASTER[id]);
}
export function transform(cells, turns = 0, reflected = false) {
  if (!Number.isInteger(turns)) throw new TypeError("turns must be an integer");
  return normalize(cells.map(([r,c]) => {
    if (reflected) c = -c;
    for (let i=0; i<((turns%4)+4)%4; i++) [r,c] = [c,-r];
    return [r,c];
  }));
}
export function orientations(cells, mode = "free") {
  checkMode(mode);
  const out = new Map();
  const mirrors = mode === "free" ? [false,true] : [false];
  const rotations = mode === "fixed" ? [0] : [0,1,2,3];
  for (const reflected of mirrors) for (const turns of rotations) {
    const oriented = transform(cells,turns,reflected);
    const key = shapeKey(oriented);
    if (!out.has(key)) out.set(key,{cells:oriented,turns,reflected});
  }
  return [...out.values()];
}
// 분류용 카탈로그: 자유형 12, 단면형 18, 고정형 63종.
// 기본 교구의 물리적 인벤토리(12종)와 구분한다.
export function catalog(mode = "free") {
  checkMode(mode);
  const unique = new Map();
  for (const pieceId of PIECE_IDS) {
    for (const {cells} of orientations(masterCells(pieceId),"free")) {
      const key = orientations(cells,mode).map(o => shapeKey(o.cells)).sort()[0];
      if (!unique.has(key)) unique.set(key,{pieceId,cells:JSON.parse(key)});
    }
  }
  const counts = {};
  return [...unique.values()].map(v => {
    const index = (counts[v.pieceId] || 0) + 1;
    counts[v.pieceId] = index;
    return {...v,id:mode === "free" ? v.pieceId : `${v.pieceId}:${index}`};
  });
}
