#!/bin/bash
npm i --no-save playwright >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1
node prototipos/sintrad.mjs > capturas/sintrad.json 2>&1; wc -c capturas/sintrad.json
