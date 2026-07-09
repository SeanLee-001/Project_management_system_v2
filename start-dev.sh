#!/bin/bash
cd /workspace

NODE_OPTIONS="--max-old-space-size=192" npx next dev -p 5000 --turbo &
DEV_PID=$!

echo "Waiting for dev server..."
for i in $(seq 1 30); do
  if curl -s -o /dev/null http://localhost:5000/login 2>/dev/null; then
    echo "Server ready in ${i}s"
    break
  fi
  sleep 1
done

# Pre-compile main app page (triggers turbopack compilation in background)
echo "Pre-compiling main app page..."
curl -s -o /dev/null http://localhost:5000/app 2>/dev/null &

# Warm up demo DB and cache init-data
echo "Warming up demo database..."
curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' > /dev/null 2>&1
curl -s http://localhost:5000/api/init-data > /dev/null 2>&1 &

wait $DEV_PID
