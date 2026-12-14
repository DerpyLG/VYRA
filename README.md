<div align="center">
<img src="public/icon.png" width="96" alt="Vyra logo" />

# Vyra

**Your creativity. Your rules.**

Open-source visual design studio with optional local AI.

[![License](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE) [![Platform](https://img.shields.io/badge/platform-Windows%20x64-purple)](#installation)

[![Download Vyra for Windows](https://img.shields.io/badge/DOWNLOAD-VYRA%20FOR%20WINDOWS-8B5CF6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/DerpyLG/VYRA/releases)

[Installation](#installation) · [Features](#features) · [Development](#development)
</div>

## Features

- Layer-based canvas, typography, shapes, image adjustments and pixel selection tools.
- Editable templates, local graphics, favorites and multiple brand kits.
- PNG, JPEG, WebP, SVG, raster PDF and TIFF export; AVIF depends on runtime support.
- Optional Ollama text assistance and ComfyUI image generation on local hardware.
- No mandatory subscription or cloud AI account.

## Installation

1. [Download Vyra-Setup.exe](https://github.com/DerpyLG/VYRA/releases).
2. Run the installer on Windows x64.
3. Choose whether to install Ollama, ComfyUI, both, or neither.
4. Launch Vyra.

No development tools are required for installation. The supplied installer has not been independently verified against this source snapshot. Check the SHA-256 checksum attached to the release. Internet access is required for initial engine and model downloads; hardware and disk requirements vary. The editor can be used without AI.

This is an early release candidate. Advanced print workflows, layered PSD export and full installer/AI compatibility validation remain in development.

## Development

Requires Node.js 22, npm, and for Windows desktop builds, Rust (MSVC), Visual Studio C++ Build Tools and Windows SDK.

```sh
npm ci
npm test
npm run dev
```

For desktop development run `npm run tauri:dev`. On Windows, run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-windows.ps1` to build `Vyra-Setup.exe`.

GitHub Actions runs tests and builds on pushes and pull requests. The Windows release workflow can also be started manually; version tags produce a downloadable installer artifact and a draft release.

## Local AI

Ollama and ComfyUI use loopback endpoints by default (`127.0.0.1:11434` and `127.0.0.1:8188`). The optional setup downloads third-party software and models. Review their respective licenses and hardware requirements before use.

## Project structure

- `src/`: React/TypeScript editor and services.
- `src-tauri/`: Rust desktop application and NSIS integration.
- `scripts/`: build and local AI setup scripts.
- `tests/`: automated tests.

## License

Vyra is distributed under [Apache-2.0](LICENSE). Third-party libraries, software and models retain their own licenses. Vyra is independent and is not affiliated with Canva or Adobe.
