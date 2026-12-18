# MathPop — 수학이 톡 풀리는 감각

소울스펙트럼의 사고력 수학 교구를 위한 UI 독립형 로직 저장소.
기존 Manus UI에서 쓸 수 있는 JavaScript 모듈과 조작 예시를 제공한다.

## 수의 지도

[학년별 개념표와 화면](examples/number-map) · [개념과 학년 자료](examples/number-map/terms.js) · [수 분류 모듈](src/number-map/index.js) · [검증](test/number-map.test.js)

`npm run build:numbers`로 만든 `dist/MathPop_Numbers.html`을 브라우저에서 열면 서버 없이 쓸 수 있다.

- 초1부터 중3까지 개념 48개를 함께 보여 준다. 핵심 학년은 용어나 성질을 본격적으로 배우는 때다. 초등과 중등 각 열에는 앞에서 준비하거나 나중에 다시 쓰는 대표 단원을 적었다. 세부 학년은 교과서에 따라 달라질 수 있다.
- 수를 선택하거나 `-3`, `5/5`, `0.(3)`, `√2`, `π`처럼 직접 입력해 그 수가 속하는 범위를 확인한다.
- 분수의 분자와 분모를 바꾸며 막대 모형, 분수의 이름, 값의 변화를 비교한다. 확인 문제 6개로 수의 분류와 표현을 구별해 본다.

## 분수의 나눗셈

[원으로 나누기](examples/fraction-sharing) · [계산 모듈](src/fraction-sharing/index.js) · [검증](test/fraction-sharing.test.js)

`npm run build:fractions`로 만든 `dist/MathPop_Fractions.html`을 브라우저에서 연다. 서버나 외부 라이브러리 없이 작동한다.

- 원 5개를 2명이 나눌 때 각 원에서 반쪽을 한 개씩 옮긴다. 한 사람의 몫을 세고 나서 두 조각씩 합친다.
- 6 ÷ 4에서는 1과 4분의 2를 만든 다음 남은 두 조각을 한 묶음으로 본다. 이전 버튼으로 1과 2분의 1과 비교할 수 있다.
- 원 1~9개, 사람 2~6명으로 바꾸거나 2 ÷ 3, 5 ÷ 2, 7 ÷ 3, 6 ÷ 4를 바로 고를 수 있다.

## 색종이 실험실

[Manus 구현 요청서](docs/paper-manus.md) · [실행 예시](examples/paper) · [기하 엔진](src/paper/index.js)

선을 긋고 빗금 쪽을 접은 뒤, 직선으로 자르거나 모양을 오려 역순으로 펼친다. `npm run build:paper`로 만든 `dist/MathPop_Paper.html`을 브라우저에서 열면 된다.

## 필승전략

[Manus 연결과 복기 규칙](docs/strategy-manus.md) · [게임 엔진](src/strategy/index.js) · [한 판의 예시](examples/strategy/round.json)

숫자 이어 말하기, 초콜릿 쪼개기, 여러 더미 님 게임에서 연습·마스터 봇과 단계별 힌트를 사용한다. 이길 기회가 있었던 첫 실수를 찾아 원래 판을 보존하고 다시 둔다. `npm run build:strategy`로 만든 `dist/MathPop_Strategy.html`에서 세 게임을 한국어·영어로 실행하고 실제 선택 순서를 JSON으로 저장한다.

## 사고력 수학

[확장 기획안](docs/MathPop_사고력수학_확장기획안.md) · [교사용 검산표](검산표.md) · [검증 범위와 사용법](docs/expansion-review.md)

모눈칸, 지오보드, 주사위 경로, 원 나누기를 문항 검증기에 연결했다. 고대수학, 전개도, 포락선, 양팔저울 등은 [활동 함수](src/explorations/index.js)로 검산할 수 있다. `node scripts/check-explorations.js`로 검산표를 다시 출력한다.

## 채점 전 문항 검증

[수학 에이전트 지침](agents/problem-review.md) · [실행 규격 및 검증 근거](docs/problem-review.md)

조건 누락, 모순, 해석별 답과 조합의 차이를 먼저 확인한다. 문항이 불명확하면 학생의 오답 판정을 보류한다.
교사용 JSON 예시는 `npm run --silent review < examples/tangram-review.json`으로 실행한다.

## 모듈 계획

| 메인 메뉴 | 범위 |
| --- | --- |
| 칠교놀이 | [정사각형 조합과 중복 기준 검증](docs/problem-review.md). 다른 목표 도형은 추후 확장 |
| 평면도형 | 회전·대칭·접기·합동, 도형을 같게 나누기 및 모양 채우기. 지오보드의 중복 기준과 격자 넓이 검증 |
| 펜토미노 | 조각 마스터, 회전·반전 정책, 실제 풀리는 조합 생성 및 완료 판정 |
| 카탈란 경로 | 격자 경로 및 대각선 제약, 경우의 수 검증 |
| 쌓기나무 | 단위 정육면체 배치·제거, 여러 방향에서 보기 |
| 수열 | 레벨 1~4. 세부 난이도와 규칙은 추후 확정 |
| 입체도형 | 상자와 전개도, 주사위 회전과 이동, 그림자 복원, 표면 최단거리 |
| 수학 실험실 | 모눈칸, 고대수학, 포락선, 원 나누기, 반사와 규칙 탐구 |
| 필승전략 | 숫자 이어 말하기, 초콜릿 쪼개기, 여러 더미 님 게임과 복기 |
| 상태 탐색 | 양팔저울의 최악 횟수와 12개 동전의 24가지 결과 |

평면도형 학습 목표는 심적 회전, 공간 시각화, 패턴 인식·논리적 추론, 기하학적 분석·추론이다. 행동 로그를 추후 추가할 수 있지만 행동만으로 인지 능력을 단정하지 않는다.

## 실행

Node.js 18 이상에서 별도 라이브러리 설치 없이 `npm test` 실행.

## 엔진

- [펜토미노](docs/pentomino.md) — 첫 번째 구현
- [카탈란 경로](docs/catalan-path.md) — 정사각 격자 경로의 경우의 수, 조건/경로 검증
- [쌓기나무](docs/stacking-cubes.md) — 배치·제거 및 다중 시점 선택/투영

각 엔진의 구현과 테스트는 `src/<module>`, `test/<module>.test.js`에 분리되어 있다. 화면 기능은 공용 엔진 API를 호출해 구현한다.
