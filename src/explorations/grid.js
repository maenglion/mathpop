// Shared zero-based [row,col] convention. A cell and a peg never share an address.
export function integer(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError('정수 범위를 확인하세요 (' + min + '~' + max + ').');
  return n;
}

export function board(kind, rows, cols = rows) {
  if (!['cell', 'peg'].includes(kind)) throw new TypeError('칸과 못을 구분해 주세요.');
  integer(rows, 1, 100);
  integer(cols, 1, 100);
  return {
    kind, rows, cols,
    spans: kind === 'peg' ? [rows - 1, cols - 1] : [rows, cols],
    coords: Array.from({length: rows * cols}, (_, i) => [Math.floor(i / cols), i % cols]),
    index(pair) {
      if (!Array.isArray(pair) || pair.length !== 2) throw new TypeError('행과 열이 필요합니다.');
      return integer(pair[0], 0, rows - 1) * cols + integer(pair[1], 0, cols - 1);
    }
  };
}

export function uniqueIndices(grid, coords) {
  if (!Array.isArray(coords)) throw new TypeError('좌표 목록이 필요합니다.');
  const ids = coords.map(grid.index);
  if (new Set(ids).size !== ids.length) throw new RangeError('좌표가 중복됩니다.');
  return ids.sort((a,b) => a-b);
}

function weightedGrid(size, rule) {
  integer(size, 1, 30);
  if (!['product', 'sum'].includes(rule)) throw new RangeError('안쪽 칸의 규칙을 정해 주세요.');
  const grid = board('cell', size);
  const weights = grid.coords.map(([r,c]) =>
    rule === 'sum' && r > 0 && c > 0 ? r + c + 2 : (r + 1) * (c + 1));
  return {grid, weights};
}

export function scoreDots({size, rule, dots}) {
  const {grid, weights} = weightedGrid(size, rule);
  return uniqueIndices(grid, dots).reduce((sum,i) => sum + weights[i], 0);
}

export function dotPatterns({size, rule, target}) {
  integer(target, 1, 12);
  const {grid, weights} = weightedGrid(size, rule);
  // Descending sums: use every physical cell at most once, regardless of entry order.
  const bySum = Array.from({length: target + 1}, () => []);
  bySum[0].push([]);
  weights.forEach((w,i) => {
    for (let s = target; s >= w; --s) {
      for (const prior of bySum[s-w]) bySum[s].push([...prior, i]);
    }
  });
  return bySum[target].map(ids => ids.map(i => [...grid.coords[i]]));
}

export function compareDotRules({size, target}) {
  const product = dotPatterns({size, target, rule:'product'});
  const sum = dotPatterns({size, target, rule:'sum'});
  const common = product.filter(dots => scoreDots({size, dots, rule:'sum'}) === target);
  const shared = new Set(common.map(v => JSON.stringify(v)));
  const only = patterns => patterns.filter(v => !shared.has(JSON.stringify(v)));
  const {grid, weights} = weightedGrid(size, 'product');
  const alt = weightedGrid(size, 'sum').weights;
  const witnesses = grid.coords.flatMap((cell,i) =>
    weights[i] === alt[i] ? [] : [{cell, product:weights[i], sum:alt[i]}]);
  return {common, productOnly:only(product), sumOnly:only(sum), witnesses};
}
