import {compareDrawings} from "../explorations/review.js";
import {domains} from "./problems.js";
export {extractTangramProblem} from "./tangram-text.js";

// Integer answers are compared without converting large counts to Number.
function canonical(value, mode) {
  const list = mode === "all" ? value : [value];
  if (!Array.isArray(list) || list.length===0) return null;
  const result = [];
  for (const item of list) {
    const numeric = Number.isSafeInteger(item) || typeof item==="bigint";
    const digits = typeof item==="string" && /^\d+$/.test(item.trim());
    if ((!numeric && !digits) || BigInt(item)<0n) return null;
    result.push(BigInt(item).toString());
  }
  return JSON.stringify(result.sort());
}

function matches(report, value) {
  const input = canonical(value, report.mode);
  if (input===null) return [];
  return report.interpretations.flatMap(({answers},i) => {
    const expected = report.mode==="all" ? answers : answers.length===1 ? answers[0] : null;
    return canonical(expected,report.mode)===input ? [i] : [];
  });
}

// Unknown fields are never silently dropped: a missed constraint can
// change the answer even when a solver returns a perfectly valid number.
function inspect(problem, report) {
  if (!problem || typeof problem!=="object" || Array.isArray(problem)) throw new TypeError("문항 정보를 확인해 주세요.");
  const {kind, given, mode="single", unresolved=[], conflicts=[]} = problem;
  const unknown = Object.keys(problem).filter(k => !["kind","given","mode","unresolved","conflicts"].includes(k));
  if (unknown.length) throw new TypeError("알 수 없는 문항 필드: "+unknown.join(", "));
  if (!Object.hasOwn(domains,kind)) throw new TypeError("지원하지 않는 문항 유형입니다.");
  if (!given || typeof given!=="object" || Array.isArray(given))
    throw new TypeError("명시 조건을 given에 넣어 주세요.");
  if (!["single","all","open"].includes(mode) || (mode==="all" && kind!=="remainders")) throw new TypeError("응답 형식을 확인해 주세요.");
  report.mode = mode;
  const domain = domains[kind];
  const {required,choices,optional=[]} = domain;
  const fields = [...required,...Object.keys(choices),...optional];
  const extra = Object.keys(given).filter(k => !fields.includes(k));
  if (extra.length) throw new TypeError("검토하지 못한 조건: "+extra.join(", "));
  report.explicit = structuredClone(given);
  for (const items of [unresolved,conflicts]) {
    if (!Array.isArray(items) || items.some(s => typeof s!=="string" || !s.trim()))
      throw new TypeError("추가 검토 사항은 문장 배열로 입력해 주세요.");
  }
  for (const message of unresolved) report.issues.push({code:"unresolved",message});
  for (const message of conflicts) report.issues.push({code:"conflict",message});
  const missing = required.filter(k => given[k]==null);
  if (missing.length) report.issues.push({code:"missing",fields:missing,message:"필수 조건을 보충해 주세요."});
  if (missing.length || conflicts.length) return;

  let cases = [{}];
  for (const [field,rule] of Object.entries(choices)) {
    if (given[field] != null) {
      if (!rule.values.includes(given[field])) throw new RangeError("잘못된 조건: "+field);
      continue;
    }
    report.issues.push({code:"missing",field,message:rule.question,suggestions:[...rule.revisions]});
    cases = cases.flatMap(prior => rule.values.map(v => ({...prior,[field]:v})));
  }
  const solve = domain.prepare(given);
  report.interpretations = cases.map(assumptions => ({
    assumptions, ...solve({...given,...assumptions})
  }));
  const variants = report.interpretations;
  if (new Set(variants.map(v => JSON.stringify(v.answers))).size>1)
    report.issues.push({code:"different-answers",message:"해석에 따라 답이 달라집니다."});
  const seen = new Map();
  for (const {answers, groups} of variants) {
    if (!answers.length) report.issues.push({code:"no-solution",message:"조건을 모두 만족하는 해가 없습니다."});
    if (mode==="single" && answers.length>1)
      report.issues.push({code:"non-unique",examples:answers.slice(0,2),
        message:"답이 하나로 정해지지 않습니다. 조건을 보충하거나 모든 답을 구하도록 수정하세요."});
    if (!groups) continue;
    const key = JSON.stringify(answers), evidence = JSON.stringify(groups);
    if (seen.has(key) && seen.get(key)!==evidence)
      report.issues.push({code:"same-count-different-groups",message:"답의 수는 같아도 포함한 조합이 다릅니다."});
    seen.set(key,evidence);
  }
}

// Teacher-facing report. A key can flag a mismatch, never choose a rule.
// learned is the actual class's covered skills, not an inferred age limit.
export function reviewProblem(problem, {learned,answerKey}={}) {
  const report = {status:"review",canGrade:false,issues:[],interpretations:[],
    scope:{status:"unchecked"}, key:{status:"not-provided"}};
  try {
    inspect(problem,report);
    const skills = [...domains[problem.kind].skills];
    if (learned!==undefined) {
      if (!Array.isArray(learned) || learned.some(s=>typeof s!=="string"))
        throw new TypeError("학습한 개념 목록을 확인해 주세요.");
      const missing = skills.filter(s => !learned.includes(s));
      report.scope = {status:missing.length ? "review":"covered", skills, missing};
      if (missing.length) report.issues.push({code:"prerequisite",message:"배운 개념으로 풀 수 있는지 확인하세요.",missing});
    } else {
      report.scope.skills = skills;
    }
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
    report.issues.push({code:"invalid-input",message:error.message});
  }
  if (answerKey!==undefined) {
    const indices = matches(report,answerKey);
    const status = !report.interpretations.length ? "unchecked" : !indices.length ? "mismatch"
      : indices.length===report.interpretations.length ? "match":"partial";
    report.key = {status,indices};
    if (status==="mismatch") report.issues.push({code:"key-mismatch",message:"독립 풀이와 해답지를 대조해 주세요."});
  }
  if (report.issues.some(v=>["no-solution","conflict"].includes(v.code))) report.status = "invalid";
  else if (report.mode==="open") report.status = "open";
  else if (!report.issues.length && report.interpretations.length) {
    report.status = "ready";
    report.canGrade = true;
  }
  return report;
}

// A drawing may represent either member of a merged group. Require
// exactly one representative per group, allowing any order of pieces.
function compareCombinations(groups, combinations) {
  const remaining = new Set(groups);
  const duplicate = [], unexpected = [];
  for (const word of combinations) {
    const ids = [...word].sort().join("");
    const group = groups.find(g => g.includes(ids));
    if (!group) unexpected.push(ids);
    else if (!remaining.delete(group)) duplicate.push(ids);
  }
  return {missing:[...remaining], duplicate, unexpected};
}

export function gradeAnswer(problem, studentAnswer, options) {
  const review = reviewProblem(problem,options);
  let matching = matches(review,studentAnswer);
  let readable = canonical(studentAnswer,review.mode)!==null;
  let comparisons;
  if (problem?.kind==="tangram-square" && studentAnswer && typeof studentAnswer==="object") {
    const {count, combinations} = studentAnswer;
    readable = review.mode==="single" && canonical(count,"single")!==null &&
      Array.isArray(combinations) && (combinations.length>0 || BigInt(count)===0n) &&
      combinations.every(s => typeof s==="string" && /^[abcde]+$/.test(s));
    if (readable) {
      comparisons = review.interpretations.map(v => compareCombinations(v.groups,combinations));
      matching = matches(review,count).filter(i => Object.values(comparisons[i]).every(a => !a.length));
    }
  }
  if (problem?.kind==="grid-dots" && (problem.given?.requireDrawings ||
      (studentAnswer && typeof studentAnswer==="object"))) {
    comparisons = compareDrawings(problem,studentAnswer,review);
    readable = comparisons!==null;
    matching = readable ? comparisons.flatMap((result,i)=>
      Object.values(result).every(items=>items.length===0) ? [i]:[]) : [];
  }
  const verdict = !review.canGrade || !readable ? "hold" : matching.length ? "correct":"incorrect";
  return {verdict,matching,comparisons,review};
}
