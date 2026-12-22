# Testing ChHeader

```sh
pnpm install --frozen-lockfile
pnpm check
```

`check` runs the same types, formatting, coverage and build checks as CI.
`pnpm test:fast` runs the focused popup-to-storage-to-rules loop alongside JSON
and action tests. `pnpm test:fast:watch` keeps it running while editing.
`pnpm test:workflows` focuses on JSON round trips, validation, context actions,
Undo and status updates using the real popup template. `pnpm test` watches;
`pnpm test:run` exits. Tests use jsdom and mocked Chrome APIs, so also test Chrome.

On 18 December 2026, the dependency refresh passed `pnpm check` (515 tests,
coverage, extension packaging, and Storybook build). It did not include an
interactive Chrome toolbar check.

## Fast harness

`src/test/popup-harness.ts` mounts the production popup and custom checkbox, with
real controller, storage and background modules. Its Chrome boundary clones stored
values, emits storage events and records dynamic rules. Use `createPopupHarness()`,
`click()` / `input()`, then `await chrome.settle()` before asserting rules. The
settle operation queues Apply after earlier storage events; it needs no polling or
sleep. DOM listeners, globals and module state are cleaned up after each test.

The harness does not validate Chrome's rule schema, measure layout at 744 × 440,
or simulate real network requests. Keep the Chrome matrix below for those checks.

## Real Chrome check — public HTTPS domains

Build and reload `dist/` in Chrome. Import
[https-profile.json](docs/examples/https-profile.json) through the actual toolbar
popup. It starts off and allows only `headers.kahwee.com` and
`headers-peer.kahwee.com`; URL rules target exactly `/headers/match` on each.

Open [the tester](https://headers.kahwee.com) and
[the second site](https://headers-peer.kahwee.com). Run these cases on both:

| Case                                                        | Expected                                                                     |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Off or denied access                                        | Test header absent; response `original`.                                     |
| On, both test hosts approved                                | `/headers/match`: `hello-gecko` / `modified`.                                |
| Excluded path and redirect                                  | `/headers/other` and `/redirect`: absent / `original`.                       |
| Check second site                                           | Same path boundaries on the other domain.                                    |
| Allow only `headers.kahwee.com`                             | Primary matching path changes; peer remains unchanged.                       |
| Restore both domains, type header name `Bad Header` on main | Inline error; draft stays visible; saved name and live rules stay unchanged. |
| Restore a valid header name and leave the field             | Saved name updates; matching path uses the repaired header.                  |
| Revoke all website access                                   | Both sites return to baseline; all profiles off.                             |

Chrome may close the permission prompt: reopen, select this profile, then enable
it again. Reload both pages after changing access. Failed requests are inconclusive,
not proof that headers were removed. Approve the exact test hosts, never `kahwee.com` or a broad suffix.
`pnpm test:echo:live` checks the deployed Worker responses, privacy headers and
CORS on both domains. It does **not** exercise Chrome or the extension. Unit tests
remain offline; historical results below retain the URLs actually tested.

## Offline Chrome check

Run `pnpm test:headers` in a separate terminal and leave it running. It starts the
local HTTP fixture at `http://127.0.0.1:3002`; it is not an automated test suite.

Build and reload `dist/` in `chrome://extensions/`. Open the toolbar popup,
click **Import**, and choose [local-profile.json](docs/examples/local-profile.json).
Confirm it starts off. Open `http://127.0.0.1:3002/` and click **Run checks**.

| Case                                     | Expected                                                       |
| ---------------------------------------- | -------------------------------------------------------------- |
| Profile off                              | Document and fetch request headers absent; response `original` |
| `127.0.0.1:3002`, All request types, on  | Document `enabled`; all fetches `enabled` / `modified`         |
| `127.0.0.1:3002/match/*`                 | Only `/match/echo` modified                                    |
| `regex:^http://127\.0\.0\.1:3002/match/` | Only `/match/echo` modified                                    |
| XHR/Fetch                                | Document absent, fetches modified                              |
| Documents                                | Document enabled, fetches unchanged                            |
| Request header unchecked                 | Request absent, matching response modified                     |
| Disable afterward                        | Baseline restored                                              |

Reload the page for document checks. The server always sends `original`; seeing
`modified` proves Chrome changed the response. `curl` does not test the extension.
Stop the fixture with Ctrl+C afterward.

## Interaction checklist

- Right-click an unselected profile: actions affect that profile, not the editor's selection.
- Delete → Undo restores it off. Switch profiles on: only one On badge remains.
- Use Shift+F10, arrows and Escape for the context menu; verify focus restoration.
- Import malformed JSON: inline error, no partial import. Paste/file import: new IDs, off.
- Copy JSON → paste into Import. Download → choose that file. Check one/all export scope
  and sensitive-value masking without changing the stored values.
- Add/delete rows, scroll, search, change color, reopen and reload. Enter must save valid header names without navigating or removing rows.
  No Apply button is shown; Retry stays hidden during normal autosave and appears
  after a save/application failure. Retry must persist pending edits, disable while
  running, and disappear on success with focus returned to the status. Check Chrome's extension Errors page.
- Type an invalid header name character by character. The saved name and live
  rules must stay unchanged, including after leaving the field or adding a row.
  Repair it: leaving the field or Enter saves the valid name. Multiline paste
  reports an inline error without inserting a silently flattened value.
- Turn a localhost profile on: footer reports installed URL-rule count and toolbar
  shows **ON** with the profile name in its tooltip. Removing its last URL rule
  reports why no rules applied and clears the badge. Turning it off restores baseline.
- Reopen the popup: the last application result remains visible. Missing access
  explains approval and re-enabling; rejection explains correction and re-enabling.
  Applied status confirms installed rules, not whether any particular request matched.

## Verification records

Record new checks here with their date, scope, actual results and limits. Earlier
results are in [the test history](docs/testing-history.md); they are historical
evidence, not proof that the current checkout passes.

### Build toolchain and dependency maintenance — December 1, 2026

Vite 8.4 uses top-level browser entry points and Rolldown output options. The
extension no longer installs a separate Linux Rollup binary. Storybook and Vitest
were upgraded together with their respective add-ons.

With pinned Node 26.13.0 and pnpm 12.25.1, the frozen install, 51 fast tests, full
`pnpm check`, three release-recovery tests and dependency audit passed. The full
check ran 515 extension tests with coverage, five offline header-echo tests, and
built the extension ZIP and Storybook. Verification used the automated harnesses
and build artifacts.

### Import byte limits and Hermes LSP — November 14, 2026

Both library JSON import paths now enforce the file pickers' 1,000,000-byte
UTF-8 limit. Six boundary cases cover ASCII, accented text and emoji at exactly
the limit and one byte over it. The four multibyte rejection cases failed before
the fix. All six cases pass with the fix.

On pinned Node 26.13.0 and pnpm 12.16.1, frozen installation, baseline fast tests
(45), final fast tests (51), focused import tests (22), and full `pnpm check`
passed. Checks covered formatting, lint, TypeScript 7.0.2, 515 extension tests
with coverage, five offline Worker tests, extension ZIP and Storybook. Packaging
initially required adding `zip` to the ignored local toolchain. Storybook emits
its existing `module.register()` deprecation warning.

Native Hermes `write_file` and `patch` edits exercised typescript-language-server
5.3.0 with its JavaScript TypeScript 6.0.3 SDK. A temporary string-to-number
assignment produced TS2322 in the patch result. Explicit synchronous LSP checks
confirmed the corrected probe and both changed TypeScript files were clean.
The temporary probe was removed. The initial cold diagnostic request timed out.
Warm checks succeeded, and the repository's native TS7 typecheck passed separately.

Verification covered offline parser behavior. Actual Chrome toolbar, native
file-picker and live HTTP behavior remain unverified. Logs and LSP evidence are
under ignored `.local/qa/hermes-lsp/`.

### GitHub Actions patch — November 4, 2026

Updated both pnpm/action-setup pins from 6.1.0 to 6.1.1. On Node 26.13.0 /
pnpm 12.16.1, frozen installation and full `pnpm check` passed: 509 extension
tests, five offline Worker tests, formatting, lint, types, ZIP and Storybook.
Three release-recovery tests and exact workflow pin-only comparisons passed.
The action retains its embedded Node 24 runtime; build runtime and release gates
are unchanged. No release or Chrome acceptance check was run.

### Node runtime — November 4, 2026

Pinned development and CI to Node 26.13.0 LTS; the package minimum remains
`>=26.7.0`. Frozen installation and full `pnpm check` passed with pnpm 12.16.1:
509 extension tests, five offline Worker tests, formatting, lint, types, ZIP
and Storybook. Three release-recovery tests passed. No dependency, permission,
Store or live Chrome acceptance changes were made.

### Dependency maintenance — November 4, 2026

Updated pnpm to 12.16.1, Biome/schema to 2.6.4, Storybook to 10.6.5,
Vitest/coverage/UI to 5.1.0, Chrome types to 0.3.7, Node types to 26.6.6,
the optional Rollup binary to 4.67.4, and compatible locked transitives.
Stable registry channels and publication dates were checked. Node 26.12.1,
the default 24-hour release delay, build allowlist and existing exception remain
unchanged, as do extension version 0.4.8 and permissions.

A clean frozen installation and full `pnpm check` passed: formatting, lint,
types, 509 extension tests with coverage, five offline Worker tests, extension
ZIP and Storybook. The targeted security regression set passed 48 tests, and
three release-recovery tests passed. New negative message tests verify that
unknown commands have no effects and Apply uses saved state rather than supplied
profile data. These harness tests do not prove Chrome's sender isolation.

No registry audit submission, actual Chrome toolbar, native picker, Store or live
HTTPS checks ran. The embedded source-map concern in magicast 0.5.5 remains
tracked by [upstream issue 184](https://github.com/unjs/magicast/issues/184);
this update does not establish exploitability or resolve that upstream issue.
Logs remain under ignored `.local/qa/maintenance-2026-11-04/`.

### Node toolchain maintenance — October 28, 2026

Aligned `.node-version` and `.nvmrc` to [Node 26.12.1](https://nodejs.org/en/blog/release/v26.12.1),
the latest stable Node 26 release. CI and release checks already read
`.node-version`. The package minimum remains `>=26.7.0`; extension version,
runtime behavior and dependency policies are unchanged.

With Node 26.12.1 and pnpm 12.15.0, frozen installation and full `pnpm check`
passed: formatting, lint, types, 507 extension tests with coverage, five offline
Worker tests, extension ZIP and Storybook. The three release-recovery tests also
passed. No Chrome toolbar or live HTTPS checks ran for this toolchain-only
change. Earlier verification records retain the Node versions actually used.
Logs remain under ignored `.local/qa/maintenance-2026-10-28/`.

### Tooling maintenance — October 28, 2026

Updated pnpm to 12.15.0, Biome/schema to 2.6.3, the Storybook family to
10.6.4, and the optional Linux Rollup binary to 4.65.1. Registry stable channels,
Node compatibility and all four Action release SHAs were checked; the Action
pins were already current. Existing parallel checks and ordered builds remain.
The default 24-hour dependency delay, terser exception and build allowlist are
unchanged. Storybook 10.6.5 and Chrome types 0.3.7 were still age-blocked.

With pinned Node 26.7.0 and pnpm 12.15.0, frozen installation and full
`pnpm check` passed: formatting, lint, types, 507 extension tests with coverage,
five offline Worker tests, extension ZIP packaging and Storybook. The three
immutable-release recovery tests also passed. Coverage was 90.26% statements,
80.05% branches, 91.4% functions and 93.38% lines.

This batch changes tooling and documentation only. No actual Chrome toolbar or
live HTTPS checks ran; automated tests do not prove browser rule acceptance.
Package/manifest remain 0.4.8, with no runtime, permission or storage changes.
Logs remain under ignored `.local/qa/maintenance-2026-10-28/`.

### Maintenance release 0.4.8 preparation — October 25, 2026

Integrated the compatible-dependency and GitHub Actions updates, aligned the
Biome 2.6.2 schema, and applied its newly supported Markdown/YAML formatting.
The generated pnpm lockfile remains package-manager-owned and is excluded from
Biome; frozen-lockfile installation verifies it. Package and manifest versions
are 0.4.8. No permissions or storage contracts changed.

With pinned Node 26.7.0 and pnpm 12.4.2, frozen installation, all 43 fast tests,
formatting, lint, types, 507 extension tests with coverage, five Worker tests,
and extension ZIP packaging passed. The three immutable-release recovery tests
also passed. Archive integrity, SHA-256, package/manifest agreement, referenced
extension assets and unchanged manifest permissions were checked separately.

The local `pnpm check` did **not** fully pass: Storybook was blocked by the cloud
sandbox's `uv_interface_addresses` operation. An authorized escalation attempt
failed in the launcher before running the command. Full checks on the exact
release commit still require CI confirmation before tagging.

Actual Chrome verification was attempted in a disposable cloud profile, but
Chromium exited before loading the extension because its socket operation was
blocked. No toolbar, extension-page, localhost network or public HTTPS acceptance
case ran for this build. No permissions were granted; the temporary profile was
removed. Prior Chrome records below are historical, not a fresh acceptance pass.
Logs remain under ignored `.local/qa/release-0.4.8/`.

### Dependency maintenance — October 24, 2026

Updated Storybook packages to 10.6.3, Vitest and its coverage/UI packages to
5.0.5, and jsdom to 30.1.3. Added weekly Dependabot package updates, grouping
compatible minor and patch releases.

With Node 26.11.1 and pnpm 12.4.2, `pnpm check` passed: formatting, lint,
types, 506 extension tests, five Worker tests, coverage, extension ZIP packaging,
and the Storybook build. `pnpm audit` reported no vulnerabilities. Actual Chrome
toolbar behavior and the public HTTPS matrix were not repeated for these
dependency changes.

### Maintenance release 0.4.6 — October 2, 2026

Simplified export selection and HTML escaping; shortened contributor/setup docs
and moved older verification records into the history without changing results.

Automated: pinned Node 26.7.0 / pnpm 12.4.2 frozen-lockfile install, 43 fast tests,
and full `pnpm check` passed: 505 extension tests, five Worker tests, formatting,
lint, types, extension ZIP and Storybook. Local documentation links, archive
integrity and ZIP integrity passed. Storybook retains the existing
`module.register()` deprecation warning.

Actual Chrome for Testing 154: checked the toolbar popup in light/dark modes,
malformed then valid JSON import, imported profiles starting off, special characters
in profile names, selected/all export, sensitive-value redaction, copy feedback,
and focus returning to Export all. Approved only the localhost demo host. Enabling
installed one rule; document and fetch requests carried `enabled` and response
headers read `modified`. Narrowing to `/match/*` changed only `/match/echo`.
Revoking access turned the profile off and restored absent request headers and
`original` responses on all three endpoints. Browser appearance was restored.

The Full Layout story was visually checked at 744 × 440 in both modes without
horizontal overflow. An initial dynamic-import load failed during setup; reload
and a subsequent reload passed with no console or page errors. Delayed file-read
races remain automated checks; native file-picker timing and the public HTTPS
matrix were not repeated. The isolated browser and local servers were closed.
Logs and captures remain under ignored `.local/qa/`.

### Simpler autosave footer — October 2, 2026

Removed the persistent Apply button. The footer reports saved/application state;
Retry appears only after failed saves, failed application, or an unconfirmed
application result. Retry is disabled while pending and returns keyboard focus to
the status when recovery succeeds. Enter still commits valid header names without
submitting navigation.

Automated: pinned Node 26.7.0 / pnpm 12.4.2 frozen-lockfile install, 43 fast tests,
and final `pnpm check` passed: 506 extension tests, five Worker tests, formatting,
lint, types, extension packaging and Storybook build. Recovery tests cover failed
writes, failed application acknowledgement, disabled Retry, hiding after success,
and Chrome's blur-on-disable focus behavior. The existing Storybook
`module.register()` deprecation warning remains.

Chrome for Testing 154: inspected the actual light-mode toolbar popup, imported a
localhost-only demo, approved 127.0.0.1, enabled it, edited its name, and pressed
Enter in a header-name field. The footer reported Saved / Applied without an Apply
or Retry button. Real document and fetch requests carried `enabled`; response
headers read `modified`. Revoking access restored absent request headers and
`original` responses on all three fixture paths. A dark-mode extension-page check
at 744 × 440 had no horizontal overflow. An injected storage failure in the
extension page exposed Retry; restoring storage and retrying saved the edit and
hid Retry. The final keyboard recovery check confirmed focus on applicationStatus.
Failure injection and dark-mode inspection used the extension page, not the native
toolbar popup. Public HTTPS and the full matching matrix were not repeated.

Initial browser setup overlapped a build replacing dist and left its background
worker unavailable; a fresh isolated launch after the build resolved it. Temporary
permissions were revoked and isolated browsers closed. No user browser settings
were changed. QA logs remain under ignored `.local/qa/simplify-footer/`.

### Header value controls — October 25, 2026

Reject ASCII control characters in header values while preserving horizontal tabs
and the existing line-break error. The fast harness and full `pnpm check` passed:
507 extension tests, five Worker tests, formatting, lint, types, extension ZIP
and Storybook build.

An isolated headless Chromium extension-page check entered an invalid control
character and confirmed the inline error and preservation of the saved value.
Correcting the input saved the replacement value. The profile stayed off and no
dynamic rules were installed. This used the extension page because the native
toolbar popup was unavailable in headless Chrome. The public HTTPS matrix was
not repeated. The temporary browser profile was removed after the check.

## Verification — November 12, 2026

Permission-status coverage fix: the popup now asks Chrome whether the saved site
origins are covered, instead of requiring identical strings in the grant list.
Three regression cases failed before the fix: parent-grant coverage, API error
fail-closed behavior, and stale callbacks after scope edits. All pass afterward. Additional regressions cover profile switching and popup removal.

On macOS with Node 26.13.0 and pnpm 12.16.1, frozen installation and `pnpm check`
passed: formatting, lint, types, 514 tests with coverage, five echo tests, extension
ZIP build, and Storybook build. Three release-asset recovery tests also passed.

Actual Chrome toolbar acceptance is still pending. Before release, verify a
parent-host grant covers a child-host profile without requesting more access,
then verify denied/revoked access, rapid profile/scope switching, and the Chrome
matrix above. Mocked API coverage is not evidence of actual browser behavior.
No permission scope, manifest version, or Store publication changed in this fix.

## Verification — December 21, 2026

The permission-status fix was reapplied to current main for the 0.4.9 candidate.
On Node 26.13.0 and pnpm 12.30.1, frozen installation and `pnpm check` passed:
520 extension tests, five header-echo tests, extension ZIP and Storybook.
These checks do not substitute for a Chrome toolbar check.
