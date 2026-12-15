// Standard tangram. A small triangle has area 1 and leg length 1 in grid units.
const pieces = {
  a: [[0,0], [1,0], [0,1]],
  b: [[0,0], [2,0], [0,2]],
  c: [[0,0], [2,0], [1,1]],
  d: [[0,0], [1,0], [1,1], [0,1]],
  e: [[0,0], [1,0], [2,1], [1,1]]
};
const area = { a:1, b:4, c:2, d:2, e:2 };
const inventory = "aabbcde";

// Each boundary is a sum of integral and √2 units. Its squared length
// is rational, so only one of those two terms can be nonzero.
// With the √2 basis, rotate 45° and scale by √2 for integer vertices.
function gridFor(total) {
  const side = Math.sqrt(total / 2);
  if (Number.isInteger(side)) return { side, diagonal:false };
  const pairs = Math.sqrt(total / 4);
  if (Number.isInteger(pairs)) return { side:2 * pairs, diagonal:true };
  return null;
}

// Both diagonals cut each cell into four triangles. A legal edge never
// crosses their interiors. Test one interior point per triangle using
// quarter units to avoid floating point comparisons (up to 64 bits).
function maskOf(vertices, side) {
  let mask = 0n, bit = 1n;
  const edges = vertices.map(([x,y], i) => {
    const [u,v] = vertices[(i+1) % vertices.length];
    return [4*x, 4*y, u-x, v-y];
  });
  for (let y=0; y<side; y++) for (let x=0; x<side; x++) {
    for (const [dx,dy] of [[2,1],[3,2],[2,3],[1,2]]) {
      const signs = edges.map(([u,v,a,b]) => a*(4*y+dy-v) - b*(4*x+dx-u));
      if (signs.every(s => s>0) || signs.every(s => s<0)) mask |= bit;
      bit <<= 1n;
    }
  }
  return mask;
}

function placements(id, {side, diagonal}) {
  let points = pieces[id].map(([x,y]) => diagonal ? [x-y,x+y] : [x,y]);
  const unique = new Map();
  for (let flip=0; flip<2; flip++) {
    for (let turn=0; turn<4; turn++) {
      const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
      for (let dx=-Math.min(...xs); dx<=side-Math.max(...xs); dx++) {
        for (let dy=-Math.min(...ys); dy<=side-Math.max(...ys); dy++) {
          const vertices = points.map(([x,y]) => [x+dx,y+dy]);
          unique.set(maskOf(vertices,side), vertices);
        }
      }
      points = points.map(([x,y]) => [-y,x]);
    }
    points = points.map(([x,y]) => [-x,y]);
  }
  return unique;
}

// Find a witness, not the number of layouts. See docs/problem-review.md
// for why the integer grids suffice for all subsets of this inventory.
function tile(ids, free, options) {
  if (!ids.length) return free === 0n ? [] : null;
  const first = free & -free;
  for (const id of new Set(ids)) {
    for (const [mask, vertices] of options[id]) {
      if (!(mask & first) || (mask & free) !== mask) continue;
      const rest = tile(ids.replace(id,""), free ^ mask, options);
      if (rest) return [{id, vertices}, ...rest];
    }
  }
  return null;
}

export function enumerateSquareSets() {
  const subsets = new Set();
  for (let mask=1; mask < 2**inventory.length; mask++) {
    subsets.add([...inventory].filter((_,i) => mask & (1<<i)).join(""));
  }
  const grids = new Map(), squares = [];
  for (const ids of subsets) {
    const total = [...ids].reduce((sum,id) => sum + area[id], 0);
    const grid = gridFor(total);
    if (!grid) continue;
    if (!grids.has(total)) {
      grids.set(total, Object.fromEntries(Object.keys(pieces).map(id => [id, placements(id,grid)])));
    }
    const full = (1n << BigInt(4*grid.side**2)) - 1n;
    const witness = tile(ids, full, grids.get(total));
    if (witness) squares.push({ids, area:total, side:grid.side, placements:witness});
  }
  return squares;
}

// Keep the actual piece IDs even when different sizes of triangles are
// counted together: equal totals can come from different sets of answers.
export function groupSquares(squares, {min, max, unit, distinguishSize}) {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min<1 || max<min)
    throw new RangeError("invalid range");
  if (!["pieces","types"].includes(unit) || typeof distinguishSize !== "boolean")
    throw new RangeError("count unit and size rule are required");
  const groups = new Map();
  for (const {ids} of squares) {
    const key = distinguishSize ? ids : ids.replace(/[abc]/g, "t");
    const count = unit === "pieces" ? ids.length : new Set(key).size;
    if (count<min || count>max) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(ids);
  }
  return [...groups.values()].map(group => group.sort()).sort((a,b) => a[0].localeCompare(b[0]));
}
