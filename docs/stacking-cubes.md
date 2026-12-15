# 쌓기나무 엔진

단위 정육면체를 격자에 쌓아 다양한 시점에서 보고, 보이는 나무를 선택해 제거한다.
UI는 기존 MathPop 화면에서 제작하며, 이 모듈은 순수 게임 상태·공간 판정만 제공한다.

- 좌표: x=가로, y=깊이, z=높이. 모두 0부터 시작.
- 상태는 높이 배열 `heights[y][x]`이며 공중에 뜬 나무는 허용하지 않는다.
- `addCube`는 현재 열의 위에 1개를 놓고, `removeCube`는 고른 위치의 나무를 제거한다.
- 아래 나무를 제거할 때 기본값은 위 나무가 내려오는 settle 정책. reject 정책에서는 윗부분을 지지 중인 조각을 제거할 수 없다. 교육적 의도에 따라 UI에서 선택 가능하며 사용자 미확정인 부분이다.
- `project(board, direction)`: 위, 앞, 뒤, 왼쪽, 오른쪽 정투영 및 각 셀에서 실제로 보이는 큐브의 좌표.
- `pickCube(board,origin,direction)`: 카메라에서 마우스 위치로 만들어진 3D 광선과 가장 가까이 교차하는 큐브. 화면 → 세계좌표 ray 계산 및 실제 렌더링은 UI 책임.
- `removeFromRay` 또는 `removeFromView`: 현재 각도에서 보이는 나무만 선택해 제거.
- `matchesHeights`: 목표 입체와 일치하는지. `matchesViews`: 제시된 정투영과 일치하는지. 투영 조건만 주어진 문제는 실제 모양이 여러 개 가능함.

```js
import {createBoard,addCube,removeFromRay,project} from "./src/stacking-cubes/index.js";
let board=createBoard({width:5,depth:5,maxHeight:8});
board=addCube(board,{x:1,y:2}).board;
board=addCube(board,{x:1,y:2}).board;
const front=project(board,"front");
const result=removeFromRay(board,[1.5,2.5,8],[0,0,-1]);
if(result.ok) board=result.board;
```

나무의 배치·제거 전후 상태를 UI에서 저장하면 undo/redo 기능으로 연결할 수 있다.
카메라 회전·줌·색상·3D 렌더러 자체는 이 저장소에서 구현하지 않는다.
