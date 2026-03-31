#!/bin/bash
# ProofPad dev launcher — starts server + client
# Usage: bash dev.sh

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=== ProofPad Dev Server ==="
echo ""

# Start backend (port 8080)
echo "[1/2] Starting server on http://localhost:8080 ..."
cd "$SCRIPT_DIR/server"
npx tsx watch src/index.ts &
SERVER_PID=$!

# Give server a moment to boot
sleep 2

# Start frontend (port 5173)
echo "[2/2] Starting client on http://localhost:5173 ..."
cd "$SCRIPT_DIR/client"
npx vite --host &
CLIENT_PID=$!

echo ""
echo "========================================="
echo "  ProofPad is running!"
echo "  Open http://localhost:5173 in your browser"
echo "  Press Ctrl+C to stop both servers"
echo "========================================="
echo ""

# Trap Ctrl+C to kill both
cleanup() {
  echo ""
  echo "Shutting down..."
  kill $SERVER_PID 2>/dev/null
  kill $CLIENT_PID 2>/dev/null
  exit 0
}
trap cleanup INT TERM

# Wait for either to exit
wait
