# Workspace instructions

## Project
- Pick & Spin is a static, client-side wheel app built with plain HTML, CSS, and JavaScript.
- Keep it dependency-free and compatible with GitHub Pages; there is no build step or server.
- Choice names and compressed image thumbnails are persisted in browser local storage. When a user explicitly creates a short share link, choices and thumbnails may be uploaded to the configured Supabase project; disclose this in the interface. Never expose secret or service-role credentials.
- Keep the interface responsive and accessible. Respect reduced-motion preferences.
- The GitHub Actions Pages workflow deploys the repository root when changes are pushed to `main`.

## Setup checklist
- [x] Confirm project requirements and create this instruction file.
- [x] Scaffold static site files.
- [x] Implement the image-based wheel and choice manager.
- [x] Confirm no extra VS Code extensions or packages are needed.
- [x] Check JavaScript syntax and workspace diagnostics.
- [x] Document usage and GitHub Pages publishing in README.md.
- [x] Add a GitHub Actions Pages deployment workflow.
- [x] Publish to GitHub and confirm the live Pages URL: https://brisvn.github.io/RandoSelectWheel/.
