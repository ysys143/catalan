# 바르셀로나 여행 언어 교재

바르셀로나 여행을 위한 카탈루냐어/스페인어 학습 앱입니다. 문법 기초부터 공항, 숙소, 식당 등 실전 여행 회화까지 20개 레슨과 268개 연습문제를 제공하며, Piper TTS를 통한 원어민 발음 듣기, 퍼지 채점 시스템, 특수문자 팔레트 등 언어 학습에 필요한 기능을 갖추고 있습니다.

![대시보드](docs/screenshots/dashboard.png)

## 스크린샷

| 레슨 (어휘 + TTS) | 퀴즈 |
|:---:|:---:|
| ![레슨](docs/screenshots/lesson-vocab.png) | ![퀴즈](docs/screenshots/quiz.png) |

## 기능

- 20개 레슨 (문법 6 + 여행 14), 268개 연습문제
- 번역 / 객관식 / 빈칸 채우기 3가지 문제 유형
- 5단계 퍼지 채점 (정확 100%, 대안 100%, 악센트 80%, 오타 70%, 오답 0%)
- 특수문자 팔레트 (à, è, é, ç, ñ 등)
- TTS 발음 듣기 (Piper TTS) — 레슨 어휘/대화, 퀴즈 정답 모두 지원
- localStorage 진행 저장, 다크모드, file:// 지원

## 빠른 시작

```bash
npm install
./start.sh
```

`start.sh` 하나로 Piper TTS 서버 + Vite 개발 서버가 동시에 실행됩니다.
첫 실행 시 음성 모델(카탈루냐어/스페인어)을 자동으로 다운로드합니다.

### 개별 실행

```bash
# 프론트엔드만 (TTS 없이)
npm run dev

# 프로덕션 빌드
npm run build      # dist/ 폴더에 빌드
```

## TTS (발음 듣기)

[Piper TTS](https://github.com/rhasspy/piper) 기반 오프라인 음성 합성을 지원합니다.

| 언어 | 음성 모델 |
|------|-----------|
| 카탈루냐어 | `ca_ES-upc_ona-medium` |
| 스페인어 | `es_ES-carlfm-x_low` |

- TTS 서버 없이도 앱은 정상 동작합니다 (스피커 버튼이 비활성 상태로 표시)
- `./start.sh` 실행 시 자동으로 모델 다운로드 + 서버 시작
- 수동 설치: `pip install piper-tts flask`

### 수동으로 TTS 서버 실행

```bash
python3 -m piper.http_server \
  --model ~/piper-voices/ca_ES-upc_ona-medium.onnx \
  --port 5000
```

## 기술 스택

Vite 5 · React 18 · TypeScript · Tailwind CSS 3 · React Router 6 (HashRouter) · Piper TTS

## 라이선스

MIT
