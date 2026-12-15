---
description: ErasMoveL project-specific agent routing, stack conventions, and verification rules
---

# ErasMoveL Project Rules

## Stack
- **Framework**: Next.js 15 (App Router), React 19, TypeScript 5.8, Tailwind CSS 3.4
- **Backend / Data**: Firebase (`firebase` SDK, `firestore.rules`, `firestore.indexes.json`)
- **AI**: `@google/genai`

## Project-Specific Agent Routing
- **`firestore.rules` changes**: Always delegate to `firestore-rules-author`.
- **AI feature architecture** (`@google/genai` flows, agentic/API architecture): Consult `ai-architect` for architectural design; handle minor prompt or UI tweaks directly in Main Agent.
- **Pre-deploy / build checks**: Use `deployment-expert` for CI/CD, env var, or build failure diagnostics only—never trigger live deploys without explicit user approval.
- **Performance**: Invoke `performance-optimizer` only for measured slowness, bundle regressions, or CWV issues.

## Verification Commands
Run only the checks relevant to the files modified:
- Lint: `npm run lint`
- Build / Typecheck: `npm run build`

## Safety
- Never commit or expose `.env.local` secrets.
- Never deploy to Firebase, Vercel, or push to GitHub without explicit user approval.
