# 카탈란 경로 엔진

현재 UI에서 별도 규칙이 전달되지 않았으므로 표준 카탈란 격자 경로를 1차 정의로 구현한다.
정사각형 n×n 격자의 꼭짓점을 사용하고 오른쪽(R), 아래(D) 한 칸 이동만 허용한다.
기본 대각선 조건은 행 번호 ≤ 열 번호. 대각선 자체는 밟을 수 있고 반대편 영역으로는 넘어갈 수 없다.
반대 조건(row>=col)도 지원한다. 좌표는 [row,col], 0부터 시작.

- `catalanNumber(n)`: 장애물이 없는 정사각형의 카탈란 수.
- `countPaths({n,side,blocked})`: 장애물/대각선 제약을 반영한 정확한 경로의 수.
- `analyzePath(options,steps)`: 현재까지의 이동 검증, 완성 여부, 잔여 경로 수.
- `nextMoves(options,steps)`: 가능한 다음 이동과 각 이동 후 잔여 경우의 수.
- `enumeratePaths(options,{limit})`: 교사용 해답 검토. 출력 수 제한이 있으며 전체 개수는 별도로 계산.

```js
import {countPaths,analyzePath,nextMoves} from "./src/catalan-path/index.js";
const options={n:3,side:"row<=col",blocked:[]};
console.log(countPaths(options).toString()); // "5"
console.log(analyzePath(options,"RRDRDD").complete); // true
console.log(nextMoves(options,"R"));
```

BigInt는 JSON으로 직접 저장할 수 없으므로 UI/서버로 전달할 때 .toString()을 사용한다.
경시·영재원 지도에서는 n을 늘리거나 대각선 조건, 막힌 꼭짓점 등을 바꿔 비교할 수 있다.
UI에서는 이동 배열을 저장한 뒤 검증 함수에 넘기고, 매 이동에서 되돌리기를 지원한다.
