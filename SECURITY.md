# Security and data handling

This is a static browser application and a local CLI. It has no account system, server-side data store, telemetry, model calls or automatic uploads. The application does not use localStorage, sessionStorage or cookies. Static hosting still receives ordinary request metadata.

Imports are size-limited, validated and recalculated. Dynamic text is added with textContent. CSV export neutralises formula-like leading characters. These controls reduce specific risks; they do not establish a security certification or comprehensive audit.

Use only approved, redacted records. The tool does not enforce the customer's data policy, verify identity-service evidence, authenticate observers, sign reports or authorise a release. Synthetic data is the default. Production adapters need authentication, source reconciliation, access controls, retention and an approval process outside this release.

Please report a software defect through a repository issue using synthetic data. Never include private pilot records, credentials, customer information or security-sensitive deployment details in public issues.
