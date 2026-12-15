import {explorationDomains} from "../explorations/review.js";
import {countPaths, nextMoves} from "../catalan-path/index.js";
import {enumerateSquareSets, groupSquares} from "../tangram/squares.js";

// A question contains only the given conditions. Never read a supplied
// solution or a learner's guess while constructing an interpretation.
const countUnit = {
  values: ["pieces", "types"],
  question: "실제로 놓은 조각 수를 셀까요, 사용한 조각의 종류 수를 셀까요?",
  revisions: ["같은 종류의 조각도 한 개씩 셉니다.", "같은 종류의 조각은 몇 개를 써도 한 종류로 셉니다."]
};
const sizeRule = {
  values: [true, false],
  question: "모양이 같고 크기가 다른 조각은 서로 다른 종류인가요?",
  revisions: [
    "모양과 크기가 모두 같은 조각끼리 한 종류로 봅니다.",
    "크기가 달라도 모양이 같으면 한 종류로 봅니다."
  ]
};
const pathSide = {
  values: ["row<=col", "row>=col"],
  question: "왼쪽 위에서 오른쪽 아래로 가는 대각선의 어느 쪽으로 이동하나요?",
  revisions: ["대각선 위쪽과 선 위로만 갑니다.", "대각선 아래쪽과 선 위로만 갑니다."]
};

function range({min,max}) {
  if (![min,max].every(Number.isSafeInteger) || min<1 || min>max)
    throw new RangeError("범위의 양 끝은 작은 수부터 쓴 양의 정수여야 합니다.");
}

function tangram({min,max}) {
  range({min,max});
  const squares = enumerateSquareSets();
  return ({unit,distinguishSize}) => {
    const groups = groupSquares(squares, {min,max,unit,distinguishSize});
    return {
      answers: [groups.length], groups,
      wording: [countUnit.revisions[countUnit.values.indexOf(unit)],
        sizeRule.revisions[sizeRule.values.indexOf(distinguishSize)],
        "종류별로 쓴 개수가 같으면 놓은 위치가 달라도 한 가지로 셉니다."].join(" ")
    };
  };
}

function catalan({n,blocked=[]}) {
  return ({side}) => {
    const options = {n,blocked,side};
    return {
      answers: [countPaths(options).toString()],
      firstMoves: nextMoves(options,"").map(({move}) => move),
      wording: pathSide.revisions[pathSide.values.indexOf(side)]
    };
  };
}

// The bounded search distinguishes a missing unique solution from a
// valid request for all solutions. Do not truncate a list and grade it.
function remainders({min,max,conditions}) {
  range({min,max});
  if (max-min >= 10000) throw new RangeError("검토 가능한 범위는 1만 개 이하입니다.");
  if (!Array.isArray(conditions) || !conditions.length || !conditions.every(c =>
    Number.isSafeInteger(c?.divisor) && c.divisor>0 &&
    Number.isSafeInteger(c.remainder) && c.remainder>=0 && c.remainder<c.divisor))
    throw new RangeError("각 나머지는 0 이상이고 나누는 수보다 작아야 합니다.");
  return () => {
    const answers = [];
    for (let n=min; n<=max; n++) {
      if (conditions.every(c => n % c.divisor === c.remainder)) answers.push(n);
    }
    return {answers};
  };
}

export const domains = {
  ...explorationDomains,
  "tangram-square": {
    required: ["min","max"], choices: {unit:countUnit, distinguishSize:sizeRule},
    skills: ["조각 세기","모양과 크기 비교"], prepare:tangram
  },
  "catalan-path": {
    required: ["n"], choices: {side:pathSide}, optional: ["blocked"],
    skills: ["격자 경로 세기"], prepare:catalan
  },
  "remainders": {
    required: ["min","max","conditions"], choices: {},
    skills: ["나눗셈의 나머지","범위 안의 수 찾기"], prepare:remainders
  }
};
