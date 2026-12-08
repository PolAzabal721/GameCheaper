#!/bin/bash
npm i --no-save playwright >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1
node prototipos/cls.mjs 2>&1 | grep -v '^DBG' | tee capturas/vivo.txt
