#!/usr/bin/env bash
# ──────────────────────────────────────────────
# 바르셀로나 여행 언어 교재 — 개발 서버 시작
# Piper TTS + Vite 를 한 번에 실행합니다.
# ──────────────────────────────────────────────
set -euo pipefail

VOICES_DIR="${PIPER_VOICES_DIR:-$HOME/piper-voices}"
CA_MODEL="ca_ES-upc_ona-medium"
ES_MODEL="es_ES-carlfm-x_low"
TTS_PORT=5001

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

cleanup() {
  echo ""
  echo -e "${CYAN}서버를 종료합니다...${NC}"
  [[ -n "${TTS_PID:-}" ]] && kill "$TTS_PID" 2>/dev/null && echo "  Piper TTS 종료"
  [[ -n "${VITE_PID:-}" ]] && kill "$VITE_PID" 2>/dev/null && echo "  Vite 종료"
  wait 2>/dev/null
  exit 0
}
trap cleanup SIGINT SIGTERM

# ── 1. 음성 모델 확인 / 다운로드 ──────────────
download_voice() {
  local name="$1" lang="$2" region="$3" speaker="$4" quality="$5"
  local base_url="https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0"
  local dir="${lang}/${lang}_${region}/${speaker}/${quality}"
  local file="${lang}_${region}-${speaker}-${quality}"

  if [[ -f "$VOICES_DIR/${file}.onnx" ]]; then
    echo -e "  ${GREEN}[O]${NC} ${name} 모델 확인됨"
    return 0
  fi

  echo -e "  ${YELLOW}[->]${NC} ${name} 모델 다운로드 중..."
  mkdir -p "$VOICES_DIR"
  curl -sL -o "$VOICES_DIR/${file}.onnx"      "${base_url}/${dir}/${file}.onnx"
  curl -sL -o "$VOICES_DIR/${file}.onnx.json"  "${base_url}/${dir}/${file}.onnx.json"
  echo -e "  ${GREEN}[O]${NC} ${name} 다운로드 완료"
}

echo -e "${CYAN}=== 음성 모델 확인 ===${NC}"
download_voice "카탈루냐어" ca ES upc_ona medium
download_voice "스페인어"   es ES carlfm  x_low

# ── 2. Piper TTS 서버 ────────────────────────
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
VENV_DIR="$SCRIPT_DIR/.venv"

if ! command -v uv &>/dev/null; then
  echo -e "${RED}[X] uv 가 설치되어 있지 않습니다. (brew install uv)${NC}"
  exit 1
fi

# venv 생성 및 의존성 설치
if [[ ! -d "$VENV_DIR" ]]; then
  echo -e "  ${YELLOW}[->]${NC} Python 가상환경 생성 중..."
  uv venv "$VENV_DIR"
fi

echo -e "  ${CYAN}의존성 설치 확인 중...${NC}"
uv pip install -r "$SCRIPT_DIR/requirements.txt" --quiet -p "$VENV_DIR/bin/python"

# 이전 실행에서 남은 프로세스 정리
lsof -ti :"$TTS_PORT" | xargs kill 2>/dev/null || true
sleep 0.5

TTS_LOG=$(mktemp /tmp/piper-tts-XXXXXX.log)

echo ""
echo -e "${CYAN}=== Piper TTS 서버 시작 (port ${TTS_PORT}) ===${NC}"
"$VENV_DIR/bin/python" -m piper.http_server \
  --model "$VOICES_DIR/${CA_MODEL}.onnx" \
  --port "$TTS_PORT" >"$TTS_LOG" 2>&1 &
TTS_PID=$!

# TTS 서버가 뜰 때까지 대기 (최대 30초 — 첫 실행 시 uv 캐시 준비 포함)
echo -n "  TTS 서버 대기 중"
for i in $(seq 1 60); do
  # 프로세스가 이미 죽었으면 즉시 에러 출력
  if ! kill -0 "$TTS_PID" 2>/dev/null; then
    echo ""
    echo -e "  ${RED}[X] TTS 서버가 시작에 실패했습니다:${NC}"
    cat "$TTS_LOG"
    TTS_PID=""
    break
  fi
  if curl -sf "http://localhost:${TTS_PORT}/voices" >/dev/null 2>&1; then
    echo -e "\n  ${GREEN}[O]${NC} TTS 서버 준비 완료"
    break
  fi
  echo -n "."
  sleep 0.5
  if [[ $i -eq 60 ]]; then
    echo ""
    echo -e "  ${YELLOW}[WARN] TTS 서버 응답 없음 -- 로그:${NC}"
    tail -5 "$TTS_LOG"
    echo -e "  ${YELLOW}Vite만 실행합니다${NC}"
  fi
done
rm -f "$TTS_LOG"

# ── 3. Vite 개발 서버 ────────────────────────
echo ""
echo -e "${CYAN}=== Vite 개발 서버 시작 ===${NC}"
npm run dev &
VITE_PID=$!

echo ""
echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}  모든 서버가 실행 중입니다!${NC}"
echo -e "  앱:  ${CYAN}http://localhost:5173${NC}"
echo -e "  TTS: ${CYAN}http://localhost:${TTS_PORT}${NC}"
echo -e "  종료: ${YELLOW}Ctrl+C${NC}"
echo -e "${GREEN}=========================================${NC}"

wait
