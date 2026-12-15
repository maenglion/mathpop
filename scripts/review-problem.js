// Example: npm run --silent review < question.json
import {readFileSync} from "node:fs";
import {extractTangramProblem, gradeAnswer, reviewProblem} from "../src/problem-review/index.js";

try {
  const input = JSON.parse(readFileSync(0,"utf8"));
  if ((input.problem != null) === (input.tangramText != null))
    throw new TypeError("problem 또는 tangramText 중 하나를 입력하세요.");
  const problem = input.problem ?? extractTangramProblem(input.tangramText);
  const options = {learned:input.learned,answerKey:input.answerKey};
  const result = Object.hasOwn(input,"studentAnswer")
    ? gradeAnswer(problem,input.studentAnswer,options) : reviewProblem(problem,options);
  console.log(JSON.stringify(result,null,2));
} catch (error) {
  console.error(JSON.stringify({verdict:"hold",error:error.message}));
  process.exitCode = 1;
}
