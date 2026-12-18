// One share contains one sector of each original disk, not all the sectors.
export function shareDisks(disks, people) {
  if (![disks, people].every(Number.isSafeInteger) ||
      disks < 1 || disks > 9 || people < 2 || people > 6) {
    throw new RangeError('원은 1~9개, 사람은 2~6명으로 정해 주세요.');
  }
  const wholes = Math.floor(disks / people);
  const left = disks % people;
  let gcd = people, r = left;
  while (r) [gcd, r] = [r, gcd % r];
  return {
    disks, people, wholes, left,
    reduced: { numerator: left / gcd, denominator: people / gcd },
    pieces: Array.from({length: disks}, (_, i) => ({
      source: i, group: Math.floor(i / people), slot: i % people
    }))
  };
}

// The first sector is on the right, starting at twelve o'clock.
// Reuse its outline for the hole, the travelling piece and the target.
export function sectorPath(people) {
  if (!Number.isInteger(people) || people < 2 || people > 6) throw new RangeError('조각 수');
  const angle = 2 * Math.PI / people;
  const x = (50 + 47 * Math.sin(angle)).toFixed(6);
  const y = (50 - 47 * Math.cos(angle)).toFixed(6);
  return 'M50 50 L50 3 A47 47 0 0 1 ' + x + ' ' + y + ' Z';
}
