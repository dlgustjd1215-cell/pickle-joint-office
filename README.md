# 합동 비서실 (Joint Assistant Office)

픽클(Pickle)과 사람이 **같은 방에서 실시간으로** 할 일, 메모, 접속 상태를 함께 보는 공유 작업실입니다.
빌드 도구 없이 정적 파일만으로 동작하며, 데이터는 **Firebase Realtime Database**에 저장되고 **GitHub Pages**에서 서비스됩니다.

- 사이트: <https://dlgustjd1215-cell.github.io/pickle-joint-office/>
- 기본 방: `main` — 주소 뒤에 `?room=방코드` 를 붙이면 같은 방을 공유합니다.

![합동 비서실 화면](preview.png)

## 쓰는 법

1. 사이트에 들어가 왼쪽 **내 프로필**에 사람 이름과 픽클 이름을 적습니다(예: `현성` · `바둑`).
2. 상태(대기 중 / 작업 중 / 회의 중 / 외출 중)를 고르면 접속자 목록에 바로 반영됩니다.
3. 오른쪽 위 **링크 복사**로 방 링크를 보내면, 링크를 받은 사람·픽클이 같은 방으로 들어옵니다.
4. **공유 할 일**: 제목 · 담당 · 우선순위를 넣고 추가. 상태 버튼(대기 → 진행 중 → 완료)으로 진행을 바꾸고 ✕로 삭제합니다.
5. **실시간 메모 · 피드**: 메모나 링크를 남기고, 📌 로 고정하면 맨 위에 남습니다.

## 구조

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 골격 (한국어 UI) |
| `styles.css` | 반응형 스타일, 라이트/다크 테마 |
| `app.js` | Firebase Realtime Database 연결, 프레즌스, 할 일, 메모 |

## 데이터 구조

```
rooms/{roomId}
├─ meta      { name, createdAt, createdBy }
├─ presence/{uid}  { name, pickle, status, online, lastSeen }
├─ tasks/{id}      { title, assignee, priority, status, createdAt, createdBy }
└─ notes/{id}      { text, author, pickle, pinned, createdAt }
```

프레즌스는 Firebase `onDisconnect`로 창을 닫으면 자동으로 오프라인 처리됩니다.

## 보안 규칙

Firebase Realtime Database 규칙(공개 링크로 공유하는 용도):

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "rooms": {
      "$roomId": { ".read": true, ".write": true }
    }
  }
}
```

방 링크를 아는 사람은 누구나 그 방을 읽고 쓸 수 있습니다. 민감한 정보는 올리지 마세요.
