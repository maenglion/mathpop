// Extract a draft only for the standard seven-piece square counting task.
// Do not assume that an arbitrary Korean sentence matches this template.
export function extractTangramProblem(text) {
  if (typeof text!=="string") throw new TypeError("문제 본문이 필요합니다.");
  const s = text.normalize("NFKC").replace(/\s+/g,"");
  const given = {}, conflicts = [];
  // A partial text match cannot establish that no further constraints exist.
  const unresolved = ["원문과 그림을 대조해 추출된 조건 및 추가 제한을 확인하세요."];
  if (!/칠교/.test(s) || !s.includes("정사각형") || !/몇가지|가지수|경우의수/.test(s))
    unresolved.push("칠교판으로 만드는 정사각형의 가지 수를 묻는지 확인하세요.");
  const ranges = [...s.matchAll(/(\d+)(개|종류)?(?:에서|부터|이상|~|∼|–|-)(\d+)(개|종류)/g)];
  if (ranges.length===1) {
    const [,min,first,max,last] = ranges[0];
    given.min = Number(min);
    given.max = Number(max);
    if (first && first!==last) conflicts.push("범위 양끝의 단위가 다릅니다.");
    else given.unit = last==="종류" ? "types" : "pieces";
    if (given.min>given.max) conflicts.push("최소 수가 최대 수보다 큽니다.");
  } else unresolved.push("조각 수나 종류 수의 범위를 하나로 정해 주세요.");
  const sizeMatters = /(?:크기|넓이)가다르면(?:서로)?다른|모양과크기가(?:모두)?같(?:은|아야)/.test(s);
  const sizeIgnored = /(?:크기|넓이)가달라도(?:모양이같으면)?(?:같은|한)|크기(?:에)?(?:상관없이|관계없이)/.test(s);
  if (sizeMatters && sizeIgnored) conflicts.push("서로 반대인 크기 구분 규칙이 있습니다.");
  else if (sizeMatters || sizeIgnored) given.distinguishSize = sizeMatters;
  if (!/(?:배치|놓은위치|놓는위치|놓은자리).{0,18}(?:달라도|다르더라도).{0,30}(?:한가지|같은것|같은경우)/.test(s))
    unresolved.push("같은 조합을 다르게 배치하면 한 가지로 세는지 확인하세요.");
  if (/반전|뒤집|회전|돌리|금지|제외|반드시|꼭사용|쓰지|사용하지|아닙|않습/.test(s))
    unresolved.push("배치나 사용 제한 등 표준 규칙 밖의 조건을 확인하세요.");
  return {kind:"tangram-square", given, unresolved, conflicts};
}
