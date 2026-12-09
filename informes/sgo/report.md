# SEO + GEO audit: https://pillaojuegos.com

## Access matrix

| Bot | / | /juego/grand-theft-auto-vi/ | /chollos/ | /de/ | /latam/ |
|---|---|---|---|---|---|
| Googlebot | allow | allow | allow | allow | allow |
| Bingbot | allow | allow | allow | allow | allow |
| OAI-SearchBot | allow | allow | allow | allow | allow |
| ChatGPT-User | allow | allow | allow | allow | allow |
| Claude-SearchBot | allow | allow | allow | allow | allow |
| Claude-User | allow | allow | allow | allow | allow |
| PerplexityBot | allow | allow | allow | allow | allow |
| Perplexity-User | allow | allow | allow | allow | allow |
| GPTBot | allow | allow | allow | allow | allow |
| ClaudeBot | allow | allow | allow | allow | allow |
| Google-Extended | allow | allow | allow | allow | allow |
| CCBot | allow | allow | allow | allow | allow |

## Prioritised plan

1. **ST01 AI-crawler access and server-rendered HTML** (priority 8.1): /chollos/: 85 words in raw HTML; AI crawlers do not run JavaScript
2. **ST01 AI-crawler access and server-rendered HTML** (priority 8.1): /de/: 85 words in raw HTML; AI crawlers do not run JavaScript
3. **ST01 AI-crawler access and server-rendered HTML** (priority 8.1): /latam/: 85 words in raw HTML; AI crawlers do not run JavaScript
4. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /: no visible real author; add byline, bio and matching schema author
5. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /juego/grand-theft-auto-vi/: no visible real author; add byline, bio and matching schema author
6. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /chollos/: no visible real author; add byline, bio and matching schema author
7. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /de/: no visible real author; add byline, bio and matching schema author
8. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /de/: no visible published/updated date; show dates that match schema
9. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /latam/: no visible real author; add byline, bio and matching schema author
10. **ST10 Real authors, reviewers, visible dates** (priority 3.6): /latam/: no visible published/updated date; show dates that match schema
11. **ST03 Answer-first passage architecture** (priority 3.15): /: answer-first score 0.50 below 0.8: open each section with a direct 40-60 word answer
12. **ST03 Answer-first passage architecture** (priority 3.15): /juego/grand-theft-auto-vi/: answer-first score 0.50 below 0.8: open each section with a direct 40-60 word answer
13. **ST03 Answer-first passage architecture** (priority 3.15): /chollos/: answer-first score 0.50 below 0.8: open each section with a direct 40-60 word answer
14. **ST03 Answer-first passage architecture** (priority 3.15): /de/: answer-first score 0.20 below 0.8: open each section with a direct 40-60 word answer
15. **ST03 Answer-first passage architecture** (priority 3.15): /latam/: answer-first score 0.20 below 0.8: open each section with a direct 40-60 word answer
16. **ST20 AI visibility measurement program** (priority 2.55): establish weekly prompt-set baseline across engines
17. **ST11 Structured data hygiene** (priority 1.65): /de/: schema dateModified='2026-12-09T06:42:54.661Z' not in visible text
18. **ST11 Structured data hygiene** (priority 1.65): /latam/: schema dateModified='2026-12-09T06:00:36.413Z' not in visible text

## AI visibility baseline

No baseline sampled yet (set provider API keys and run prompt_sampler.py).

## Human gates

- Human fact-check of every AI-assisted change, including titles, meta descriptions, schema and alt text (Google, 1 Oct 2026).
- robots.txt, CDN or WAF changes need infra approval; test from verified bot IPs after the change.
- No automated publishing above the velocity cap; pause during confirmed Google update rollouts.
- No community posting by agents; humans post with disclosure.
- Do not report llms.txt or schema as AI-citation levers.