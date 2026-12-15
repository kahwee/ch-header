# ChHeader HTTPS tester

[Open tester](https://headers.kahwee.com) ·
[Second origin](https://headers-peer.kahwee.com)

Two standalone Cloudflare Workers serve the same page on subdomains of kahwee.com.
The main website is unchanged.
Use them to compare matching and excluded paths, redirects, cross-origin requests,
and behavior before/after enabling or revoking ChHeader.

The Worker returns only `Accept`, `Content-Type`, `X-Env` and `X-ChHeader-Test`.
It omits all other headers, IP addresses and query strings. Use demo values:
Cloudflare still receives requests even when a field is omitted from the response.
There is no application logging, analytics, storage, outbound fetch or credentialed
CORS. Worker observability is disabled; Cloudflare may retain platform metadata.
Responses use `no-store` and a restrictive CSP. The page renders values as text.

- `/headers/match` and `/headers/other`: demo header JSON; response header
  `X-ChHeader-Response: original` lets you test browser-side response changes.
- `/redirect`: fixed redirect to `/headers/other`.
- `/`: instructions and buttons for same-origin and sibling-origin checks.

Install dependencies with `pnpm install --frozen-lockfile` from the repository
root. Sign in to the kahwee.com Cloudflare account with `pnpm exec cf auth login`
before publishing. Run the checks and preview from the repository root.

```sh
pnpm test:echo
pnpm test:echo:live
pnpm exec sh -c 'cd tools/header-echo && vite'
```

Stop the preview before packaging. Each build replaces the previous output,
so build the intended origin immediately before deploying. Remove `--dry-run`
only for the origin you want to publish.

```sh
pnpm exec sh -c 'cd tools/header-echo && vite build && cf deploy --prebuilt --dry-run'
pnpm exec sh -c 'cd tools/header-echo && vite build --mode peer && cf deploy --prebuilt --dry-run'
```

Custom domains and their exact CORS/CSP peer origins are configured in source.
The original workers.dev pair remains available. To deploy to your own account,
replace the custom domains and peer origins, or remove the custom routes to use
workers.dev alone. No secrets are required.

Requests from unrelated origins cannot read the echo through CORS. Cookies and
authorization are never reflected. POST bodies are rejected without being read.
Tests exercise these boundaries; real HTTPS browser checks are in [TESTING.md](../../TESTING.md).

Import [https-profile.json](../../docs/examples/https-profile.json) for the Chrome
test. The full manual matrix is in [TESTING.md](../../TESTING.md).
