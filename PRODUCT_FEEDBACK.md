# UREKA! Product Feedback

**Review date:** 12 December 2026
Scores are provisional because the authenticated application and live model workflows were not reachable during this audit. They reflect the implemented product surface, code review, deterministic tests and build output—not a completed student usability study.

## Scores

| Dimension | Score / 10 | Reasoning |
|---|---:|---|
| Functionality | 6 | Broad set of study tools, games and personal tracking are implemented. Local verification could not exercise the database-backed user journeys. |
| AI engineering | 6 | Uses distinct agents, LangGraph, rate limits, bounded RAG context and now stricter quiz/card validation. Quality evaluation and several output contracts remain incomplete. |
| AI output quality | 4 | No real provider outputs were reviewed, so there is no evidence yet for accuracy, source grounding or learning value. |
| Software engineering | 6 | Good modularity and existing safety checks; test coverage is split between deterministic unit tests and database-backed tests that need a reliable CI environment. |
| UI/UX | 7 | The app has a coherent editorial/pastel visual system and clear tool groupings in code. Responsive behavior and end-to-end friction were not directly observed in a live browser. |
| Security | 5 | Auth, owner checks, rate limits, ignored environment files and a test DB guard are present. The local remote URL embeds a GitHub credential, and deployment settings, full authorization flows and dependency risk remain unverified. |
| Performance | 5 | Bundle size is moderate; service latency, PDF indexing, audio generation and concurrent load were not measured. |
| Educational usefulness | 7 | Multiple formats support recall, practice, planning and organization. The value depends on generated content quality and study history being dependable. |
| Scalability | 4 | Process-local RAG and audio state are a clear multi-worker and restart limitation. AI calls also need quotas, back-pressure and usage visibility. |
| Production readiness | 4 | Build and selected tests pass, but database integration, browser journeys, live AI quality and operational behavior are not verified. |
| Portfolio quality | 7 | Strong breadth across React, FastAPI, authentication, RAG, audio and tests; an evaluated AI quality loop and production-like deployment evidence would make the engineering story stronger. |

**Overall provisional score: 5.5/10.** This is a promising student product with meaningful breadth, but the score is held down by the embedded local Git credential, missing verification evidence and in-memory service state.

## What works well

- **The workflow breadth fits real study routines.** Students can move from notes to summary, recall practice, timed testing and planning, then track activity.
- **Multiple input paths matter.** Pasted material, PDFs and office documents make the tools useful for varied course materials.
- **The product has a recognizable visual system.** The current landing/tool presentation feels intentionally art-directed; new features should continue using its shared palette and type tokens.
- **The security foundation is thoughtful for a project of this scope.** Refresh-cookie handling, owner-scoped resources, rate limits, and an explicit test database guard are valuable foundations.
- **The feature range is a strong portfolio narrative.** RAG, audio generation, games and account-scoped organization demonstrate integration work across multiple layers.

## What feels incomplete or unreliable

- **Students cannot judge AI reliability yet.** There is no visible source/evidence trace for all generated material, no quality feedback loop, and no evaluated answer key across a reference dataset.
- **PDF/RAG durability is weak.** Upload sessions are process-local and can disappear on restart. A session created on one worker may not exist on another.
- **Too many features compete for verification effort.** Seven-plus games and several separate AI modes make it harder to polish the highest-value learning loop.
- **Some progress is fragmented.** Games may keep device-local scores while server progress only records supported activities, so students can see partial histories.
- **The product has no operational proof yet.** Integration tests, provider cost behavior, mobile navigation and audio playback need repeatable validation.

## What could stop regular student use

- A wrong or weakly grounded quiz answer erodes trust quickly.
- A failed upload or lost RAG session forces students to repeat work.
- A busy tool collection can obscure the simplest next step: “add notes, then study.”
- If activity metrics do not reflect the games and tools students actually use, streaks and dashboards feel inaccurate.
- Podcast audio needs to be dependable, resumable and clearly tied to its source before students rely on it for revision.

## Highest-value roadmap

### Immediate fixes

1. Require a green full GitHub Actions run with PostgreSQL before calling a release verified.
2. Add API integration tests for invalid AI output, error rollback, rate limits, ownership checks, upload validation and podcast audio access.
3. Run a small, reviewed AI evaluation set after provider credits are confirmed; score factual correctness, grounding, coverage and format separately.
4. Verify sign-in, PDF upload, generation, saved audio and planner download in a real browser at desktop and mobile widths.

### High-value improvements

1. Move RAG session metadata and vectors to a durable, shared store; persist podcast audio to object storage with an owner-scoped expiry policy.
2. Add citations/source snippets to every document-grounded output and visually distinguish source facts from generated explanations.
3. Track per-feature usage, provider latency, token estimates and safe error categories so cost and reliability can be managed.
4. Consolidate progress events so each useful study action is recorded consistently across tools and games.
5. Add a small set of interaction-level browser tests around the core study loop instead of expanding into many low-value UI tests.

### Future enhancements

1. Let students save a generated set to a course/folder and revisit it across sessions.
2. Add spaced-repetition scheduling based on actual card recall outcomes.
3. Offer teacher/course-specific workspaces after the personal study loop is dependable.

### Optional experiments

1. Adaptive question difficulty based on recent performance.
2. A “teach it back” oral practice mode using browser speech input, gated behind privacy and permission controls.
3. Small cohorts or study groups, only after authorization and data-sharing boundaries are explicit.

## Differentiation

UREKA can stand out by joining document-grounded generation, active recall, planning and audio in one calm workflow. That advantage depends on citation quality and persistent study sets. Without those, it risks feeling like a collection of separate AI wrappers and mini-games. Prioritize trustworthy grounding and continuity over adding more modes.
