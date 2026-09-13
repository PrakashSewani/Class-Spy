# Demo Media for Class Spy

The demo GIFs used in the README and VS Code Marketplace listing are **hosted on Giphy** and are not committed to this repository.

## Current Assets

| Demo | Giphy URL |
|------|-----------|
| Hover tooltip showing CSS definitions | https://media.giphy.com/media/LQWO7Trke73rAMzmc6/giphy.gif |
| Decoded Tailwind utility output | https://media.giphy.com/media/kxpZyxcIcRb6M6kZvq/giphy.gif |
| Click to open file at line | https://media.giphy.com/media/LZKiqULwgqQpAS6in1/giphy.gif |

## Why the GIFs live on Giphy

The original recordings were 12–14 MB each. Committing them bloated the repository and, because VS Code's packaging includes every file not listed in `.vscodeignore`, they were also bundled into the `.vsix` — pushing the extension download to ~28 MB.

Hosting on Giphy keeps the repo small and the extension package light. `media/**` is now excluded in `.vscodeignore` so recordings can never sneak back into a release.

## Recording Tips for Replacement GIFs

1. **Zoom in** — use `Ctrl + =` in VS Code so the code is readable on small screens
2. **Use a clean theme** — Dracula, One Dark Pro, or GitHub Dark look great in recordings
3. **Hide distractions** — close sidebar, panel, and minimap (`View → Appearance`)
4. **Cursor highlight** — use a tool that shows click highlights (ScreenToGif has this)
5. **Keep it short** — 3 to 5 seconds is plenty; loop-friendly is best
6. **Small window** — record at 1280×720 or smaller

After recording, upload to Giphy, then update the URL in `README.md` and the table above. Do **not** commit the `.gif` file.
