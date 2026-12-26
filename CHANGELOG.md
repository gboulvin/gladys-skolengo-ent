# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- Skolengo (ENT) integration: a read-only student device (pending homework, lessons today, cancelled lessons, next lesson, next homework) refreshed from the Skolengo cloud API with an OpenID Connect refresh token.
- Scene triggers `homework_added` and `lesson_cancelled`, scene action `refresh_data`, dashboard widget `school_overview`, and a "Test the connection" button.
- Manifest texts, messages and documentation in English, French, German and Spanish; the integration is declared for France (`countries`) and the cloud transport.
- Cover image drawn for the integration.

### Changed

- The SDK `@gladysassistant/integration-sdk` is at its latest version (0.16.1, unchanged).

### Removed

- The demo devices and the Open-Meteo weather example of the template.

[Unreleased]: https://github.com/gboulvin/gladys-skolengo-ent/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-skolengo-ent/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-skolengo-ent/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-skolengo-ent/releases/tag/v1.1.0
