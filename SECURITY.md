# Security model (review candidate)

Run locally as a dedicated ordinary user, with only the OS permissions and source files needed. The MCP client is part of the trust boundary; whoever can invoke it can read the exposed values. Do not use elevated privileges, shared secret-bearing directories, a remote transport, container host mounts or a broadly privileged account.

Tool input does not determine file paths, commands or URLs. The service allowlist and snapshot path are startup-only operator settings. The snapshot is an untrusted observation: format, size, final symlink/regular-file constraints and freshness are checked, but authenticity, producer trust and parent-directory integrity are not proved. The input may be stale, missing, malformed or wrong; unknown/stale is not a healthy state. Numeric availability is not service readiness. No raw errors are returned by the reader. SDK parsing errors may reference the caller's own invalid arguments; do not send secrets as arguments.

The implementation does not claim resistance to a local actor who controls the process, environment, startup configuration, dependencies, trusted parent directories or snapshot producer. It is not a sandbox and has no hard realtime deadline against a pathological filesystem. Use local regular files in trusted directories and minimal process permissions.

Qualification is limited to the exact locked dependencies and synthetic SDK stdio tests on isolated Linux with an ordinary user. See [README.md](README.md) for the scope of the clean-install report and remaining runtime/client limits. Actual root execution, production and remote transports are not qualified. Maintain dependency and security reviews over time; private vulnerability reporting must be enabled separately on the public repository.

## Reporting vulnerabilities
Once the public repository is created and private vulnerability reporting is enabled, use its Security tab and the **Report a vulnerability** option. Do not post exploit details, logs, metrics or credentials in public issues. This candidate has no public repository or active reporting channel yet; do not assume one exists. If private reporting is unavailable, wait for the maintainer to provide an approved private channel.
