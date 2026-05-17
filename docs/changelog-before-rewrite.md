# 리라이트 직전 변경사항 기록

> 새 버전으로 덮어쓰기 전 마지막 스냅샷. 각 변경이 왜 필요했는지를 중심으로 정리.

---

## 1. `lib/config.ts` — useMock 기본값 반전

**변경 전**
```ts
useMock: process.env.NEXT_PUBLIC_USE_MOCK !== 'false',
```

**변경 후**
```ts
useMock: process.env.NEXT_PUBLIC_USE_MOCK === 'true',
```

**이유**  
이전 로직은 환경변수가 아무것도 없으면 mock이 켜지는 구조였다 (`undefined !== 'false'` → `true`).  
실제 백엔드가 붙기 시작하면서 "환경변수 없으면 실서버에 붙는다"가 안전한 기본값이 됐고, mock을 켜고 싶을 때만 `.env.local`에 `NEXT_PUBLIC_USE_MOCK=true`를 명시하도록 방향을 바꿨다.

---

## 2. `components/progress/ProgressStepper.tsx` — 스텝 라벨 구체화

**변경 전**
```
'Claim Chart 생성'
'공격·방어 전략'
```

**변경 후**
```
'Claim Chart 생성·검증'
'공격·방어 전략 생성'
```

**이유**  
백엔드 SSE 이벤트의 `step` 문자열이 더 구체적인 형태로 바뀌었다 (예: `"Claim Chart 생성·검증 중..."`).  
라벨을 백엔드 실제 문자열에 가깝게 맞춰두지 않으면 아래 3번의 `startsWith` 매칭이 깨진다. 표시되는 텍스트도 백엔드 단계명과 일치하는 게 사용자 혼란을 줄인다.

---

## 3. `app/analysis/[id]/progress/page.tsx` — 스텝 매칭 방식 변경

**변경 전**
```ts
const stepIndex = ANALYSIS_STEPS.findIndex((s) => s.label === currentStep);
```

**변경 후**
```ts
const stepIndex = ANALYSIS_STEPS.findIndex((s) => currentStep?.startsWith(s.label));
```

**이유**  
백엔드가 `"Claim Chart 생성·검증 중..."` 처럼 라벨에 부가 문자열을 붙여서 보내는 경우, 완전 일치(`===`)로는 항상 `-1`이 떨어져 스텝 인디케이터가 0번에 고정되는 버그가 있었다.  
`startsWith`로 바꾸면 라벨 이후에 어떤 텍스트가 오든 올바른 스텝에 매칭된다.  
사이드이펙트: 라벨 자체가 접두사로 쓰이므로 스텝 라벨끼리 서로 접두사가 되지 않도록 유의해야 한다 (현재 스텝 목록은 중복 없음).

---

## 4. `lib/api/stream.ts` — SSE 빈 이벤트 방어 처리

**변경 전**  
`onmessage` 핸들러에 별도 가드 없음.

**변경 후**
```ts
onmessage(ev) {
  if (!ev.data?.trim()) return;  // 추가된 한 줄
  ...
}
```

**이유**  
SSE 스펙상 서버가 keep-alive 또는 주석으로 빈 줄(`\n\n`)을 보낼 수 있다.  
`fetch-event-source`는 이 경우에도 `onmessage`를 빈 `data`로 호출하는데, 기존 코드는 빈 문자열을 `JSON.parse`에 넘겨 `SyntaxError`를 발생시켰다.  
`trim()` 후 빈 문자열이면 조기 리턴해서 불필요한 예외와 `onError` 콜백 호출을 막는다.

---

## 변경 파일 요약

| 파일 | 변경 성격 |
|------|----------|
| `lib/config.ts` | 환경변수 기본값 안전한 방향으로 반전 |
| `components/progress/ProgressStepper.tsx` | 백엔드 step 문자열에 맞춰 라벨 구체화 |
| `app/analysis/[id]/progress/page.tsx` | 완전 일치 → 접두사 매칭으로 스텝 인디케이터 버그 수정 |
| `lib/api/stream.ts` | SSE 빈 데이터 파싱 예외 방어 |
