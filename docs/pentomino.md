# 펜토미노 출제 엔진

## 기본 원칙

격자 크기에 따라 필요한 조각 수만 계산하는 것은 충분하지 않다. 마스터 12종으로 실제 해를 찾은 뒤 그 조합만 출제한다. UI, 솔버, 판정이 동일한 마스터 데이터를 사용한다.

- 좌표: `[row,col]` (0부터 시작). 가로 = width, 세로 = height.
- 모드: `free` (회전·반전), `one-sided` (회전만), `fixed` (이동만).
- 분류 카탈로그 `catalog`는 12/18/63종을 생성한다. 기존 앱의 물리적 조각 인벤토리는 모드와 무관하게 기본 12종(각 ID 최대 1개)이다. 단면형 18종 또는 고정형 63종 전체를 별도 조각으로 출제하는 모드는 아직 아님.
- 6×6, 8×8 문제는 각각 1칸, 4칸을 명시적으로 제외한다. 구멍이 없는 6×6 또는 8×8은 출제 불가.
- 프리셋 8개 제공, 가로·세로가 뒤바뀐 경우 실제 90도 회전하여 재검증. 새 조각 조합을 만들려면 솔버를 사용한다.

## 연결 예시

```js
import { createPuzzle, validatePlacement } from "./src/pentomino/index.js";
const q = createPuzzle({width:10,height:6,flipAllowed:false});
if(q.status==="solved") {
  const {answer,...publicState}=q;
  // React state 등을 한 번에 교체: publicState.pieceIds, width, height, blocked.
  // answer는 교사용 힌트/검증 전용으로 분리. 실제 적재 위치에는 넣지 않는다.
  const check=validatePlacement(publicState,answer.placements);
  console.log(check.complete); // true
}
```

기존 UI의 5×5→10×6 변경 시 5조각이 남는 오류를 막으려면 격자 크기 변경과 동시에 `createPuzzle`을 호출하고 성공한 `pieceIds`로 교체한다. 이전 회전/위치/undo 이력 역시 새 문제 단위로 초기화한다. 조각 ID는 UI의 색상과 연결한다.

`solve({width,height,blocked,mode,pieceIds,preferPresets,maxNodes,timeoutMs})`는 `solved`, `invalid-board`, `no-solution`, `timeout`을 반환한다. 기본값은 검증 프리셋 우선, 최대 25만 노드 또는 2초. `pieceIds`를 생략하면 12종 안에서 해가 존재하는 일부 조각을 선택한다. 명시하면 해당 조각을 모두 사용해야 한다. 사용자 지정 크기에서 임의로 구멍을 뚫지 않는다.

새 문제는 `findPresets`로 가능한 다른 해를 선택하거나 `preferPresets:false`로 솔버를 호출할 수 있다. 솔버는 결정적 탐색이며 무작위 문제 다양화는 후속 구현이다. 솔버는 동기 함수이므로 브라우저에서 사용자 지정 탐색을 실행할 때는 Web Worker로 옮겨 UI를 멈추지 않도록 한다.

정답 판정은 저장된 예시 정답과 문자열 비교하지 않는다. 모든 조각이 허용 방향으로 정상 배치되고 사용할 수 있는 모든 칸을 정확히 한번 채웠는지 검증한다.

반전 토글 변경 시 현재 조합이 새 조건으로도 풀리는지 확인하고, 불가능하면 새 문제를 제시한다. 앱의 기존 초기 방향이 마스터와 다르면 단면형 프리셋을 그대로 사용하지 말고 재검증한다.
