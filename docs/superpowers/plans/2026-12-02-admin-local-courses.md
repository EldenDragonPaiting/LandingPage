# Painel local de cursos — Implementation Plan

> **For agentic workers:** Implement this plan task-by-task in the current workspace. The plan has already been approved for native execution.

**Goal:** Provide a local-only workshop editor that saves course data and generates an updated production build on every successful save.

**Architecture:** A Vite development middleware exposes `/admin` and a loopback-only API. A separate admin entrypoint is served only by that development middleware and is never referenced by the landing page production entry. The API validates and saves the central JSON file, stores uploaded banners under `public/images/courses/`, builds to a temporary output folder, then swaps the successful result into `dist/`.

**Tech Stack:** React, TypeScript, Vite development middleware, Node built-ins, existing JSON catalog and CSS.

**Spec:** `docs/superpowers/specs/2026-12-02-admin-local-cursos-design.md`

## File map

- `vite.config.ts`: attach the admin middleware only to Vite's development server and keep the dev host loopback-only.
- `vite.local-admin.ts`: handle the local admin page, local API, input validation, source JSON writes, safe image uploads, and candidate production build/swap.
- `src/admin/index.tsx`: separate React entrypoint for the local editor.
- `src/admin/LocalAdmin.tsx`: course table and add/edit/delete flows.
- `src/admin/local-admin.css`: responsive, accessible admin styling consistent with the studio palette.
- `src/data/studio.json`: source of truth updated by the local admin API.
- `docs/MANUTENCAO_LANDING_PAGE.md`: local admin workflow and automatic publish-output generation.
- `docs/superpowers/progress.md`: record decisions and verification evidence.

## Tasks

### Task 1 — Local-only development API and publish build

Implement a Vite plugin middleware available only to the `serve` command. Serve the admin HTML for `GET /admin`; support reading the studio data and saving a course with an optional image; update course and matching hero poster together; remove course and its poster together after a confirmed client action. Reject requests whose socket is not loopback, cap JSON and image payloads, accept only JPEG/PNG/WebP, generate safe unique filenames, and run the existing content validation before changing source data. Build production files into a temporary directory; replace `dist/` only after the build succeeds, retaining the previous `dist/` on failure. Return a distinct save/build status to the client.

**Expected:** `/admin` and its API exist in the Vite development server only. Successful writes update `src/data/studio.json` and `dist/`; invalid input or a failed build does not replace the prior publishable output.

### Task 2 — Admin screen and course form

Create a separate entrypoint and screen. Show saved courses in the requested five columns: city, course date, course time, **Editar os dados**, and **Excluir**. Add **Adicionar mais cursos** at the top. The form edits/uploads a banner and exposes city, date, start/end time, venue, address, total value, reservation amount, enrollment URL, and reservation deadline. Use current course copy as the template for curriculum, objectives, inclusions and notices; preserve those fields when editing. Allow an empty enrollment URL. Show image preview, validation/API/build messages, and a confirmation before deletion. Keep navigation and styling usable on mobile.

**Expected:** Existing Sorocaba and São Paulo entries appear initially; create/edit/delete actions call the local API; the user sees whether the publish build completed.

### Task 3 — Local route, content integration and maintenance notes

Wire the admin page into Vite middleware without adding an app navigation link or production import. Ensure the dev server listens on `127.0.0.1` by default. Update the maintenance guide with how to open `/admin`, the fields that can be changed, where banners and JSON are stored, and the fact that each save refreshes `dist/` but does not publish it.

**Expected:** The normal landing page behavior remains unchanged, and the production entrypoint has no admin page or admin API reference.

### Task 4 — Build and artifact verification

Run `npm run build`. Inspect the resulting `dist/` to confirm it contains the current landing page and no admin UI or local-admin API implementation. Inspect the saved source and generated output for the route boundary and the two existing course records. Record command output and any limitations in `docs/superpowers/progress.md`.

**Expected:** Build completes successfully; production output contains only the public landing page; `dist/` can be used as the current publication artifact.

## Review focus

- Verify API requests from non-loopback clients cannot write course data or banner files.
- Verify banner filenames cannot escape `public/images/courses/` and accepted formats are limited to JPEG, PNG and WebP.
- Verify unsuccessful validation/build leaves the prior `dist/` available.
- Verify a course and its matching poster stay associated after edit and are both removed from the public catalog after delete.
- Verify the production bundle does not contain the admin page or local API.

## Execution notes

- The workspace is not currently a Git repository, so there is no branch/worktree or commit step for this task.
- The user authorized the local admin and production-build generation, but did not authorize GitHub pushes, Cloudflare deployment, domain changes, or DNS changes; none are part of this plan.
- Per workspace instructions, do not add or run test suites unless the user requests testing. The required build and artifact inspection are the planned verification steps.
