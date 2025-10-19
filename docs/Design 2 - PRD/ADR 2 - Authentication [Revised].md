# ADR 2: Adoption of BetterAuth for Authentication [Revised]

## Context
The project requires a robust authentication system to restrict access to certain University members (including staff, faculty, administrators, etc. but not students). The University has widely adopted Microsoft 365 authentication for various web services, making it a trusted third-party identity provider. Therefore, by integrating with Microsoft 365, we can offload much of the verification and security concerns.

Initially, we selected Auth.js due to its native Microsoft 365 support and excellent NestJS integration. However, the Auth.js maintainers have merged the project with BetterAuth and plan to deprecate Auth.js in favour of BetterAuth’s more comprehensive and actively maintained framework [1]. This announcement coincided with the initial stages of our project development, minimizing any lost work and providing an opportunity to align with a more future-proof authentication framework.

## Decision
Following the announcement that Auth.js is being deprecated in favour of BetterAuth, and given our project’s early development phase, we opted to adopt BetterAuth as our authentication solution in place of Auth.js. BetterAuth is a mature, TypeScript-first, platform-agnostic authentication framework that offers robust support for Microsoft 365 single sign-on. This early switch mitigates any need for significant architectural changes in the future when Auth.js support ends.

## Status
Accepted

## Consequences

### Positive
- **Future-proofing:** This desicion aligns directly with the officially recommended migration path from the framework developers of Auth.js and BetterAuth.
- **Reduced overhead:**  Offloading authentication duties to BetterAuth minimizes the custom security surface and complexity.
- **Security compliance:** Leveraging Microsoft 365 authentication complies with University policies and best practices.
- **Seamless integration:** BetterAuth’s TypeScript-first, platform-agnostic API fits naturally into our backend technology stack, simplifying session management and provider configuration.

### Negative
- **Third-party dependency risk:** Relying on external authentication means that any issues, API changes, or outages on Microsoft's or BetterAuth' side could impact access.
- **Potential limitations on customization:** The use of a standardized M365-based authentication flow may restrict the flexibility to implement custom or additional authentication features.

## References
[1] Auth.js joins Better Auth (and migration guidance): https://www.better-auth.com/blog/authjs-joins-better-auth
