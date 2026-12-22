---
name: codex-imagegen
description: "Trigger: user asks to create or edit an image with Codex CLI, or names codex-imagegen. Generates or edits one image via codex exec and image_gen, saved in the workspace."
license: MIT
metadata:
  author: LCubero
  version: "0.1.0"
  origin: adapted-portable
  upstream: cnp codex-imagegen (owner's skill)
  compatibility: "runtime-specific: Codex CLI logged in with ChatGPT, image_generation enabled; checked on codex-cli 0.179.0"
---

## Activation Contract

Use only when the user explicitly asks to create or edit an image with Codex CLI or names this skill. Mentioning images or asking how Codex works never authorizes a run. Each run needs approval of its prompt, attachments, and output path. End after one run.

## Hard Rules

- Ask when something is missing or unclear; never assume; verify with real tool output; make the smallest change that works.
- Defer to the user, project policy, and any managed workflow. Use the active conversation language.
- Require `codex` on PATH, a login in `codex login status`, and `image_generation` `true` in `codex features list`. Never install, log in, or change Codex configuration.
- A run sends the prompt and every attached image to OpenAI and consumes the user's quota; name both in the approval request. Never attach files outside the workspace or containing secrets or personal data without explicit approval.
- Use `--sandbox workspace-write` only; never `danger-full-access` or approval-bypass flags.
- Save only to a new, user-approved path inside the workspace; never overwrite without approval.
- Never retry a failed or rate-limited run automatically.

## Project Art Rules

- Setting: a Costa Rican public school courtyard. The era stays open until the owner confirms it; never state one as fact.
- Coins are fictional. Never request or attach the design of a real coin or banknote, the national coat of arms, or "BCCR": the Banco Central regulates reproductions.
- No text, signs, logos, people or interface inside the image. Keep the central wall and floor clear for aiming, and allow a vertical crop.
- Raw results and references go to `.ld9/assets/` (local). Only an approved, optimized derivative enters the game sources.
- Images are for direction, backdrops and textures. The playable wall and floor are always real geometry.

## Decision Gates

| Condition | Action |
|---|---|
| A prerequisite check fails | Stop; report the exact failing check. |
| Subject, aspect ratio or size, or output path missing | Ask in one batch. |
| No approval | Show the drafted command and stop. |
| Output file missing after the run | Report Codex's final message; never search outside the workspace. |
| Unexpected workspace changes | Report them; never revert without approval. |

## Execution Steps

1. Run `codex --version`, `codex login status`, and `codex features list`; confirm `image_generation` is `true`.
2. Draft the prompt: subject, composition, style, aspect ratio or size, format, constraints, and: "Use image_gen. Save the result only at `<output path>`. Do not create, modify, or delete any other file."
3. Show the exact command, attachments, output path, and effects; get approval.
4. Record `git status --porcelain`, then run from the workspace root with an explicit timeout: `codex exec --sandbox workspace-write --ephemeral [-i <image>]... -- "<prompt>"`. For edits, attach the source with `-i`; repeat `-i` per reference.
5. Confirm the output file exists. Measure it with `ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of json <file>`; without ffprobe, mark dimensions unverified. Compare `git status --porcelain` with step 4; Git-ignored paths are not covered, so report them as unverified.
6. Show the image with the native read tool.

## Output Contract

Reply in the conversation language: output path, measured versus requested dimensions, Codex's final message in brief, unexpected changes, and failed, skipped, or unverified checks. End with `Status: SUCCESS | PARTIAL | FAILED`. SUCCESS: file saved and verified. PARTIAL: saved with a failed or unverified check, or approval pending. FAILED: no file produced or the run errored.
