# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Transparent Backgrounds**: Use `--transparent` or `--background transparent` with generate, edit, and icon to save a native Nano Banana 3 alpha PNG. The `--background` flag also accepts `auto` and `opaque` through Interactions v1beta.
- **Nano Banana 3**: Select `--model nano-banana-3` for generate, edit, and icon. Supports 1K, 2K, 4K, and streamed 8K output. Generate and edit also accept custom `WIDTHxHEIGHT` without `--aspect-ratio`.

### Changed
- **Updated Dependencies**: Upgraded `@google/genai` to `^3.8.0`, `commander` to `^15.1.0`, `dotenv` to `^18.0.10`, and `mime` to `^4.1.2`.
- **Output Filenames**: Automatic filenames now use the format returned by the model.

## [2.1.0] - 2026-10-10

### Changed
- **Default Image Model**: Generate, edit, and icon commands now use `gemini-nano-banana-2.1` (Nano Banana 2.1) by default with 1K output. Use `--model nano-banana-2` or `--model flash` for the previous model and 512 output.
- **Updated Dependencies**: Upgraded `@google/genai` to `^2.28.0`, `chai` to `^6.3.0`, `dotenv` to `^18.0.7`, `mocha` to `^12.0.3`, and `nanoid` to `^6.0.2`.
- **Documentation**: Updated CLI help, README, bundled skill, and website model and resolution guidance.

### Added
- **Nano Banana 2.1 Selection**: Added `nano-banana-2.1` and `nanobanana-2.1` aliases, with validation for 1K, 2K, and 4K output before sending requests.
- **Regression Coverage**: Verified the new default, legacy model aliases, resolution validation, and SDK generation and editing request serialization. Live Nano Banana 2.1 requests also succeeded for default 1K, 2K, and 4K generation and default image editing (JPEG responses).

## [2.0.0] - 2026-09-29

### Breaking Changes
- **Node.js Support**: Requires `^22.12.0 || ^24.0.0 || >=26.0.0`. Users on Node 18, 20, 23, or 25 must upgrade to a supported version before installing 2.0.0. CLI commands and API key configuration are unchanged.

### Changed
- **Updated Dependencies**: Upgraded `@google/genai` to `^2.24.0`, `commander` to `^15.0.0`, `dotenv` to `^18.0.4`, `mocha` to `^12.0.2`, and `nanoid` to `^6.0.1`.
- **Node.js Requirements**: Updated the package engines and README to require `^22.12.0 || ^24.0.0 || >=26.0.0`, matching the upgraded dependencies.
- **SDK Compatibility**: Confirmed that the existing `models.generateContent` integration remains compatible with Google GenAI SDK 2.x. Verified image generation with the live Lite model.

### Added
- **Release Command**: Added `npm run release -- <patch|minor|major|x.y.z>` with a read-only `--dry-run`, npm login and version checks, lint and tests, automatic version/changelog updates, and public npm publishing.
- **SDK Regression Tests**: Added offline tests using the actual SDK to verify generation and editing request serialization, image configuration, and response saving.

### Security
- Updated transitive dependencies in the lockfile to resolve the reported vulnerabilities; `npm audit` reports zero vulnerabilities at the time of this update.

## [1.0.4] - 2026-07-09

### Added
- **Model Selection**: Added `-m, --model <model>` to `nb generate`, `nb edit`, and `nb icon`, including `lite` aliases for `gemini-3.1-flash-lite-image`.

### Fixed
- **Lite Model Resolution Guard**: The Lite image model now defaults to `1K` output and rejects unsupported non-1K sizes before making an API request.

## [1.0.3] - 2026-04-08

### Changed
- **Migrated to ESM**: Converted the CLI entrypoint, source files, and tests from CommonJS to ECMAScript modules for compatibility with current `nanoid` and `mime` releases.
- **Updated Dependencies**: Bumped `@google/genai`, `dotenv`, `mime`, and `nanoid` to their current versions used by the project.
- **JPEG-First Output Guidance**: The CLI now defaults generated filenames to `.jpg`, and the documentation consistently instructs users to pass `.jpg` filenames when using `-o`.

### Fixed
- **Real Format Validation**: The CLI now validates that a user-supplied output extension matches the image bytes actually returned by Nano Banana instead of silently saving mismatched files.
- **Automatic Extension Handling**: When no output extension is provided, the CLI appends the model's actual output format automatically.
- **Edit Input MIME Detection**: `nb edit` now derives the input image MIME type from the source file path instead of treating nearly all inputs as JPEG.
- **Documentation Accuracy**: Removed outdated `.env` runtime guidance and clarified current output-format behavior for the Nano Banana flow.

## [1.0.2] - 2026-02-27

### Changed
- **Removed Automatic `.env` Loading**: For production usage, `nb-cli` no longer automatically loads `.env` files. Users are encouraged to set `GEMINI_API_KEY` in their environment or use it during local testing.
- **Improved Error Guidance**: The CLI now provides a direct link to Google AI Studio and instructions for setting the API key when it's missing.

## [1.0.1] - 2026-02-27

### Added
- **Icon Command**: New `nb icon <prompt>` command for square, minimalist icons.
- **Enhanced Aspect Ratios**: Expanded support for wide and tall ratios (21:9, 16:9, 1:1, 9:16, 1:8, etc.).
- **Random Filenames**: Integration with `nanoid` for 6-character random filenames when no output path is provided.
- **MIME Type Handling**: Improved detection for `.png` and `.jpg` during image editing.

## [1.0.0] - 2026-02-27

### Added
- **Initial Release**: Core functionality for generating and editing images using Google Gemini 3.1 Flash (Nano Banana).
- **Commands**:
    - `nb generate <prompt>`: Create images from text.
    - `nb edit <image_path> <prompt>`: Modify existing images with natural language.
- **Features**:
    - **Resolution Settings**: Choose between `512` (default), `1k`, `2k`, and `4k`.
- **Developer Experience**:
    - Project follows **StandardJS** coding style.
    - Licensed under **MIT**.
