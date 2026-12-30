# Bounded Host MCP

[Français](README.fr.md) · English

A small, local-first MCP server that gives an assistant a narrowly scoped view of a Linux machine: CPU load, memory, root filesystem capacity, and optional explicitly allowlisted service states. Its purpose is not to monitor everything; it is to disclose only the minimum observations needed for a basic operational check.

**Status:** development preview, not production-qualified. The project licence is [MIT](LICENSE). The npm package is intentionally marked private; source availability does not imply publication to a package registry.

## What it does

- `host_status`: bounded numeric observations, independently marked observed or unknown.
- `service_status`: optional, reads an operator-supplied local service snapshot and accepts only identifiers fixed at startup. The entire result is one state; no raw messages or path disclosure.
- Local stdio transport only. No HTTP listener, shell, arbitrary filesystem tool, service controls, Docker API, remote credentials, telemetry, runtime network calls or automatic alerts.

A service state is an observation from a trusted local producer, not an application health check. Unknown, stale and failed must never be treated as healthy. The server does not create that snapshot or certify its origin. The CPU metric is a load average, not a percent; available concurrency is the value reported by Node. Memory is OS-reported free memory, not Linux MemAvailable. Disk capacity covers the filesystem mounted at `/` as seen by the process, not all mounts. A container can have a different view.

## Quickstart

Requires Linux and Node 24 (24.24.0 is the qualified version), running as an ordinary account. Node 22 and other runtime versions are not qualified in this candidate. Use a verified source checkout, inspect it and its lockfile, then install pinned packages:

```sh
npm ci --ignore-scripts
npm test
```

Add the local stdio server in an MCP client that supports the legacy 2025-era protocol, adapting the executable and checkout paths:

```json
{
  "mcpServers": {
    "bounded-host": {
      "command": "node",
      "args": ["/absolute/path/to/checkout/src/main.mjs"]
    }
  }
}
```

The example is intentionally not tied to any hosted client. Verify discovery, tool calls and the actual process user. With no configuration, only `host_status` is exposed. Root is refused. No installation or registration is performed by this project.

### Optional service states

Choose short generic service identifiers, and a trusted local file with an absolute path, in the configuration shown in [examples/config.json](examples/config.json). Its path must refer to YOUR local file; the sample path is intentionally not a deployment path. Invoke with `--config /absolute/path/to/config.json`. Use a trusted, operator-maintained projection following [examples/snapshot.json](examples/snapshot.json). Update atomically; the example date is synthetic and will be stale. The producer is out of scope and must not write arbitrary privileged data. Use a trusted directory and non-group-/world-writable regular files (e.g. mode 0600 or read-only equivalent). Maximum 16 allowlisted service IDs, 8 KiB per JSON file, freshness 1–600 seconds (configured at startup), strict schema, no future timestamps, no extra fields. Symlinks at the final path are refused. Do not use network mounts, untrusted parent directories or device files.

## Reproducible tests

`npm run test:core` exercises the fixture-driven core without MCP dependencies. `npm test` also launches an actual SDK stdio client/server on synthetic input; validates discovery, bounded output and refusal of unauthorized identifiers, arbitrary arguments and operations. No production service is needed. A separate qualification report supplied by the maintainer records a clean installation of the pinned lockfile on isolated Linux, with Node 24.24.0 and npm 11.21.3, under an unprivileged user with no capabilities and NoNewPrivs enabled. The lockfile remained unchanged, all 95 packages were retrieved from the public registry, and all 9 fixture tests passed. SDK stdio negotiation was exercised for 2025-11-25, 2025-06-18 and 2024-11-05, including negative tool calls and startup with only the default tool. This is a report of that exact test perimeter, not a production or independent certification. Node runtime provenance, Node 22, actual root execution and other MCP clients are unqualified.

## Security scope

See [SECURITY.md](SECURITY.md). No claim that a read-only annotation is an access control; the service API is deliberately constrained. Anyone authorized to launch or reach the local client can see the returned metrics. Do not expose this process to the internet or bridge it to an unauthenticated remote endpoint. This candidate uses SDK 1.x, not the 2026-era protocol. Later support requires an explicit compatibility/security test.

## Why this project?

It trades breadth and historical monitoring for small, bounded, deterministic outputs. If an existing monitoring platform already meets your needs, use it rather than deploy a redundant service. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) records exact dependencies and provenance.

## Roadmap

1. Verify the final source revision, continue dependency and security maintenance, and qualify actual legacy MCP clients beyond the SDK fixture.
2. Consider a separate, open and independently testable service projection producer; keep the interface small.
3. Consider authenticated backup evidence only after an independent native restore/attestation qualification. No such tool is present in V1.

No remote administration or arbitrary commands are planned.
