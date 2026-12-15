# MathPop 0.2 · 검증 코드 읽기

모듈은 화면이나 서버 없이 동작한다. 기존 검증기에 네 가지 문항 유형을 연결했고 나머지 활동은 함수로 결과를 확인한다. 자동 채점과 교사 검산을 구별한다.

## 문항 검증기에 연결된 유형

기존의 `reviewProblem`과 `gradeAnswer`를 그대로 호출한다. 기본 응답은 개수 한 개다. 확인이 필요한 문장이나 누락된 그림은 `problem.unresolved`에 문자열 배열로 넣는다. 선택 조건을 확정할 수 없으면 항목을 생략한다. 학생 답과 해답지로 빠진 조건을 채우지 않는다.

| kind | 필수 조건 | 선택 조건과 허용값 |
| --- | --- | --- |
| `grid-dots` | `size` 1~30, `target` 1~12 | `rule`은 `product` 또는 `sum`. 그림 전체 제출은 `requireDrawings: true` |
| `geoboard-trapezoids` | `size` 2~5 | `equivalence`는 `position`, `translate`, `rotate`, `reflect` 중 하나 |
| `die-paths` | `n` 1~6 | `catalan`은 참 또는 거짓. `unit`은 `path`, `top`, `orientation` 중 하나 |
| `circle-regions` | `n` 1~6 | `layout`은 `regular` 또는 `general` |

- 모눈칸은 첫 행과 첫 열에 1부터 눈금을 매긴다. 안쪽에서만 곱셈과 덧셈을 비교한다. 매 칸은 한 번 이하로 쓰고 선택한 칸의 값을 합한다. 이 전제 자체가 의심되면 `unresolved`에 적는다. 두 가설 외의 규칙도 가능하다.
- 지오보드는 서로 다른 못 네 개가 이루는 볼록사각형에서 정확히 한 쌍의 대변만 평행한 경우를 센다. 변 위의 다른 못을 허용한다. 누른 순서는 무시한다. 위치를 유지하거나, 평행이동을 허용하거나, 90° 단위 회전까지 허용하거나, 뒤집기까지 허용한다. 다른 제한과 다른 도형은 교사가 검토한다.
- 주사위는 오른쪽과 위쪽으로 각 n번 움직인다. 카탈란 조건은 위로 이동한 수가 오른쪽으로 이동한 수를 넘지 않는다는 뜻이다. 대각선을 밟을 수 있다.
- 원 나누기는 원 위의 서로 다른 두 점마다 선분 하나를 긋는다. 같은 간격의 점과 내부에 삼중 교점이 없는 점만 비교한다. 결과는 원 내부의 조각 수다.
- 선택 조건에 따라 결과가 같아도 조건이 빠졌으면 보류한다. 지원하지 않는 조건, 숫자를 판독하기 어려운 답, 원문에서 해결하지 못한 전제가 있어도 보류한다.
- 모눈칸 그림은 `studentAnswer.drawings` 배열로 제출한다. 좌표는 0부터 세는 [행, 열]이다. 그림 순서와 그림 안의 점 순서는 무시한다. `missing`은 빠진 그림, `duplicate`와 `unexpected`는 제출 그림의 0부터 시작하는 인덱스다. 답안지에 없는 조건을 확정하지 않는다.

### 계산 예

```js
import {gradeAnswer} from './src/problem-review/index.js';
const p = {kind:'grid-dots',given:{size:5,target:5}};
const out = gradeAnswer(p,10);
console.log(out.verdict); // hold
console.log(out.review.interpretations.map(i=>i.answers[0])); // [10,12]
```

## 활동 함수와 검산 범위

`src/explorations/index.js`에서 가져온다. 예제의 구체적인 입출력은 `test/explorations.test.js`와 `test/exploration-review.test.js`에 있다.

| 모듈 | 호출 예 | 결과와 범위 |
| --- | --- | --- |
| grid | `compareDotRules({size:5,target:5})` | 공통 그림, 각 규칙만의 그림, 서로 다른 값을 내는 칸. `scoreDots`는 한 그림의 합, `dotPatterns`는 모든 그림 |
| geoboard | `describePegs({size:3,points:[[0,1],[1,0],[2,1],[1,2]]})` | 3~4점의 볼록도형에서 변 길이의 제곱, 평행, 넓이, 둘레, 안쪽 점. `trapezoids`는 유형 대표와 배치 수 |
| solids | `netCatalog()`, `foldNet(cells)` | 펜토미노 원형을 재사용한다. 5칸 또는 6칸을 접고 화살표 방향, 맞은편, 모서리와 꼭짓점 연결을 돌려준다. 면 번호는 입력 배열의 인덱스 |
| solids | `rollPaths({n:2,catalan:true})`, `dieOrientations()` | 주사위 배열의 순서는 위·아래·앞·뒤·오른쪽·왼쪽이다. 기본값은 [1,6,5,2,3,4]다. 학생판 U를 카탈란 판의 D에 대응시킨다. |
| solids | `reconstruct({top:[[1,1],[1,1]],front:[2,2],right:[2,2]})` | 3×3 바닥과 높이 3 이하. 위 그림은 0과 1이고 앞·오른쪽은 열마다 가장 높은 값이다. 바닥 앞줄이 첫 행이다. 빈 공간을 허용하지 않는다. |
| solids | `surfaceRoutes(2,3,4)` | 직육면체의 서로 마주 보는 꼭짓점 사이 세 전개 폭·높이와 최소 거리의 제곱. 임의의 두 점은 범위 밖이다. |
| ancient | `ancientNumber(19,'maya')`, `doublingTable(12,13)` | 이집트의 십진 묶음, 바빌로니아의 60진 자리, 마야의 일반 20진 카드, 현대식 로마 표기, 이집트식 배수표. 마야 달력은 제외한다. |
| ancient | `twoUnitFractions(7,12)`, `encodeNumber`, `decodeNumber`, `shiftCipher` | 서로 다른 두 단위분수, 사용자 기호 배열의 진법 변환과 A~Z 순환 이동 |
| balance | `lighterCoin(27)`, `twelveCoins()` | 가벼운 한 개가 알려진 1~729개 탐색 트리, 무거움·가벼움 미지의 12개 고정 3회 비교. 동전 번호는 1부터 시작한다. |
| lab | `stringArt()`, `circleRegions(6,'regular')` | 같은 수 또는 합이 일정한 눈금, 중점·접점과 원 분할. 좌표는 가로·세로 [x,y]이다. |
| lab | `unfoldPunch(4,4,1,1)`, `reflectPath` | 오른쪽과 위쪽을 반 접은 종이의 점, 직사각형의 벽 1~2개에서 반사하는 경로. 모서리에 닿으면 제외한다. |
| lab | `tileDominoes({rows:4,cols:4,removed:[[0,0],[3,3]]})` | 20×20 이하 판의 두 색 수와 실제 도미노 배치를 검사한다. |
| lab | `stripLoops({halfTurns:1})`, `kochStage(2)` | 종이띠를 길게 나누었을 때 이어지는 띠 묶음과 코흐 눈송이의 둘레·넓이 비. 띠의 꼬임 모양은 판정하지 않는다. |
| lab | `guarantee(4,2)`, `switchLights(100)` | 각 색이 충분할 때 최소 보장 개수, 배수 차례마다 뒤집힌 스위치의 최종 상태 |

## 검증 근거

- 모눈칸은 합이 큰 쪽부터 갱신하여 같은 칸이 한 그림에서 두 번 쓰이지 않도록 한다. 4×4의 모든 부분집합을 별도로 만들어 그림 목록까지 대조한다.
- 못판의 볼록껍질로 네 점의 순서를 얻고 대변의 외적이 0인 쌍을 센다. 평면 격자 대칭으로 모은 22종은 네 점 사이 여섯 거리로 한 번 더 확인한다.
- 전개도는 한 면에 가로·세로·바깥 방향을 정하고 이웃 칸을 지날 때마다 90°씩 접는다. 하나의 면이 두 방향을 갖거나 서로 다른 두 면이 겹치면 탈락한다.
- 저울은 매 결과의 후보에 대해 동전 번호를 검증한다. 12개 심화판은 각 동전의 실제 무게를 9, 10, 11로 두고 중복 없는 24가지 결과가 나오는지 확인한다.
- 원 나누기는 새 선분 위 서로 다른 교점 수에 1을 더한 만큼 영역이 늘어나는 방법으로 공식을 독립 검산한다.
- 이 로직은 화면, 학생 데이터베이스, 사진 판독, 자유 서술 자동 채점을 포함하지 않는다.
