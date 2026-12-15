# 문항 검증과 채점

[에이전트 지침](../agents/problem-review.md) · [칠교 입력 예시](../examples/tangram-review.json)

문항만 먼저 풀고, 해석별 답과 근거를 대조한 뒤 채점한다. 외부 모델 호출이나 학생 데이터 저장 없이 실행한다.

```sh
npm run --silent review < examples/tangram-review.json
```

예시는 2~5종류의 조각을 사용한 여섯 조합으로, 판정은 `correct`다.
`given`에서 `unit`과 `distinguishSize`를 모두 빼면 여러 해석이 남아 `hold`가 된다.
`studentAnswer`를 빼면 문항 보고서만 출력한다.

## 호출

```js
import {reviewProblem, gradeAnswer} from "./src/problem-review/index.js";

const problem = {kind:"tangram-square", given:{min:2, max:5, unit:"pieces"}};
const review = reviewProblem(problem);
console.log(review.interpretations.map(v => v.answers)); // [[7], [6]]
console.log(gradeAnswer(problem, 6, {answerKey:6}).verdict); // hold

const clarified = {...problem, given:{...problem.given, distinguishSize:true}};
console.log(gradeAnswer(clarified, 7).verdict); // correct
```

CLI의 입력은 `{problem, learned?, answerKey?, studentAnswer?}` 형태다. 각 항목의 의미는 다음과 같다.

| 항목 | 동작 |
| --- | --- |
| `problem.kind`, `problem.given` | 문항 유형과 확인된 명시 조건. 아래 표에 없는 조건은 임의로 버리지 않는다. |
| `problem.unresolved`, `problem.conflicts` | 추가로 확인할 문장과 모순을 각각 문자열 배열로 전달한다. 둘 다 자동 채점을 막는다. |
| `problem.mode` | 기본은 `single`. 나머지 문제의 전체 해 목록은 `all`. 근거 평가가 필요한 `open`은 자동 채점을 보류한다. |
| `learned` | 해당 반에서 배운 개념 이름 배열. 유형별 풀이에 필요한 개념과 비교한다. 생략 시 `scope.status=unchecked`로 남긴다. 학년별 공식 교육과정 판정은 제공하지 않는다. |
| `answerKey` | 선택 사항. 독립 풀이 후에만 비교한다. 불일치하면 보류하고 일부 해석과만 맞으면 해석을 임의로 선택하지 않는다. |
| `studentAnswer` | 음이 아닌 정수 또는 십진 문자열. 모든 해를 묻는 문제는 순서 없는 배열. 칠교는 개수와 조합을 함께 보낼 수 있다. |

`tangramText`를 `problem` 대신 입력하면 한국어 칠교 문장의 범위, 단위, 크기 구분, 배치 관련 표현을 추출한다.
`extractTangramProblem(text)`는 제한된 표현을 읽는 초안 도구다. 자유 문장의 누락 가능성이 있어 채점은 보류한다.
원문과 그림을 대조한 뒤 확인한 조건으로 구조화된 `problem`을 작성한다. 사진 OCR 기능은 포함하지 않는다.

### 판정값

- `reviewProblem`은 `explicit`과 해석별 `assumptions`, `answers`, 근거, 수정 문구를 구분한다. `issues`에는 누락, 모순, 반례, 해석 차이, 학습 범위 문제 등이 기록된다.
- `ready`만 `canGrade=true`다. `review`는 조건 또는 근거 확인, `invalid`는 모순이나 해 없음, `open`은 서술 근거 검토 대상이다.
- `gradeAnswer`는 매번 문항을 다시 검토한다. 결과는 `correct`, `incorrect`, `hold` 중 하나다. 판독 불가 답안도 `hold`다. `matching`은 일치하는 해석의 0부터 시작하는 인덱스다.
- 교사용 `review`와 `comparisons`에는 해답이 들어 있다. 학생 화면에는 필요한 안내만 전달한다.

## 자동 검증 범위

새로운 모눈칸, 지오보드, 주사위 경로, 원 나누기의 입력은 [추가 활동 규격](expansion-review.md)을 따른다.

| kind | given | 범위와 기준 |
| --- | --- | --- |
| `tangram-square` | `min,max,unit?,distinguishSize?` | 표준 칠교판 한 벌, 회전·뒤집기 허용. 조합별 실제 정사각형 구성 여부를 계산한다. |
| `catalan-path` | `n,side?,blocked?` | [카탈란 경로](catalan-path.md)의 이동 규칙. 방향을 빼면 대각선 양쪽 조건을 각각 계산한다. 막힌 점이 없으면 빈 배열이다. 큰 수는 문자열로 반환한다. |
| `remainders` | `min,max,conditions:[{divisor,remainder}]` | 양 끝 포함 최대 1만 개의 자연수 범위를 전수 검사한다. 단답형의 해가 여럿이면 반례 두 개를 표시한다. |

예를 들어 100~150에서 6으로 나눈 나머지가 4, 8로 나눈 나머지가 6, 12로 나눈 나머지가 10이면
118과 142가 모두 성립한다. `single`이면 문항을 검토하고 `all`이면 두 답을 모두 썼는지 확인한다.

## 칠교에서 같은 6을 구별하는 방법

조각 ID는 a 작은 삼각형 2개, b 큰 삼각형 2개, c 중간 삼각형, d 정사각형, e 평행사변형이다.
`unit`은 범위를 조각 개수(`pieces`) 또는 종류 수(`types`)에 적용한다.
`distinguishSize=false`는 a, b, c를 한 종류로 합친다. 모든 경우 배치 위치와 순서는 무시하고 종류별 사용 개수로 중복을 제거한다.

| 2~5의 단위 | 크기 구분 | 가지 수 | 어느 조합을 세는가 |
| --- | --- | ---: | --- |
| 조각 | 예 | 7 | aa, bb, aac, aabc, aabd, aabe, aacde |
| 조각 | 아니요 | 6 | aa와 bb를 같은 경우로 묶음. 전체 7조각은 제외 |
| 종류 | 예 | 6 | aac, aabc, aabd, aabe, aacde, aabbcde |
| 종류 | 아니요 | 4 | aabd, aabe, aacde, aabbcde. 삼각형만 쓰면 1종류 |

`studentAnswer:{count:6, combinations:[...]}`은 각 경우의 대표 조합 하나씩을 받는다.
`comparisons`는 해석마다 빠진 그룹(`missing`), 중복(`duplicate`), 조건 밖의 조합(`unexpected`)을 돌려준다.
그림에서 크기를 확인할 수 없으면 임의로 a, b, c를 지정하지 않는다.

초등학생에게는 “작은 삼각형 두 개는 두 조각이지만 한 종류예요. 이 문제에서 2~5는 조각 수일까요, 종류 수일까요?”처럼 물어볼 수 있다.

## 칠교 탐색의 완전성 검토

`enumerateSquareSets()`는 중복 조각을 정리한 71개 비어 있지 않은 묶음을 검사한다.
작은 삼각형을 넓이 1로 잡으면 조각별 넓이는 a=1, b=4, c=d=e=2다.
바깥 변은 조각의 변 전체를 이어 만든다. 길이는 2의 배수와 √2의 배수의 합이다.
두 항이 모두 양수이면 제곱한 넓이가 무리수가 되므로 한 항은 0이다. 총넓이 16 이하에서 가능한 정사각형 넓이는 2, 4, 8, 16뿐이다.

각 크기에 맞게 좌표 기저를 바꿔 정수 꼭짓점 위에 조각을 배치한다. 각 격자 칸을 대각선 두 개로 나눈 삼각 영역의 비트 집합으로 빈틈과 겹침을 검사한다.
`side`는 해당 좌표계의 변 길이, `placements[].vertices`는 그 좌표계의 [x,y]다.
테스트에서 별도의 다각형 분리축과 거리·넓이 계산으로 아홉 배치를 검산한다.

격자 밖의 배치에서 새 조합이 나올 가능성은 아래처럼 제외한다.

- 넓이 2에서 c와 e는 가장 먼 두 꼭짓점 사이 거리가 완성 정사각형의 대각선 2보다 길다. aa와 d만 남는다.
- 넓이 4에서 b와 e는 대각선 2√2보다 긴 구간이 있다. 바깥 네 변에는 길이 2인 변이 네 개 필요하다. d를 쓰면 나머지 조각이 제공할 수 있는 그런 변이 두 개뿐이다. 가능한 조합은 aac다.
- 넓이 8에서 b를 쓰면 빗변이 정사각형의 대각선이므로 나머지 절반도 직각이등변삼각형이다. 이를 넓이 2인 서로 다른 두 조각으로 만들 수 없다. 삼각형을 직선 한 번으로 나눠서는 두 쌍의 대변이 각각 평행한 사각형이 나오지 않고 c는 한 장뿐이다. 따라서 bb, aabc, aabd, aabe가 남는다. b가 없으면 나머지를 모두 써야 하므로 aacde다.
- 넓이 16에서는 모든 조각이 필요하다.

이 논증은 표준 칠교 한 벌에 한정된다. 다른 조각이나 사용 제한을 추가할 때는 탐색 범위와 논증을 함께 검토한다.
