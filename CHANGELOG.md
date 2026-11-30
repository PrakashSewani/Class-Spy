# Change Log

All notable changes to the "Class Spy" extension will be documented in this file.

## [Unreleased]

## [1.6.0] - 2026-11-30

### Added
- **Class Hierarchy view** — a Class Spy icon in the Activity Bar shows the element tree of the active JSX/TSX, HTML, Vue, Svelte, Astro or Angular file with the classes on each element. Hover an element for its CSS, decoded Tailwind and final combined styles; click to jump to it. The selection follows the cursor (`classSpy.hierarchy.followCursor`).
- **Class rows** under each element, colour-coded (custom CSS, Tailwind, `group`/`peer` marker, unknown), with Go to Definition, Find All References, Copy and Create CSS Rule.
- **Component drill-down** — expand a component to see the elements it renders, followed through imports, `tsconfig` path aliases and barrel re-exports.
- **Copy CSS Selector** and **Create CSS Rule…** for any element, with selectors built from your own classes (Tailwind utilities are left out).
- **Problem checks** — unknown classes, `group-*`/`peer-*` variants without a `group`/`peer`, BEM elements outside their block, modifiers without their base class, and conflicting utilities (`p-2 p-4`, `flex hidden`). Counts show as badges on elements and the view icon.
- **Filters** — show only elements with classes, only elements with problems, or only elements using a given class.
- **Stylesheet Classes view** — every stylesheet's classes with usage counts; unused classes are dimmed and can be shown on their own.

### Fixed
- `group`, `peer` and their named forms (`group/item`) are no longer reported as "No CSS found".
- `size-*` utilities (Tailwind 3.4+) are decoded instead of being flagged as unknown.

## [1.5.0] - 2026-11-28

### Added
- **Tailwind variants** — `hover:`, `focus:`, `md:`/`max-md:`/`min-[…]:`, `dark:`, `motion-*`, `print:`, `group-*`, `peer-*` (including named groups), `has-*`, `not-*`, `in-*`, `aria-*`, `data-*`, `supports-*`, `@container` queries, `*:`, and arbitrary variants like `[&>*]:` are decoded and shown as nested CSS instead of being flagged as unknown.
- **Opacity and line-height modifiers** — `bg-red-500/50`, `text-black/[0.3]`, `text-sm/6`.
- **Negative values and `!important`** — `-mt-4`, `-translate-x-2`, `!p-4`, `p-4!`.
- **Tailwind v4 syntax** — CSS-variable shorthand (`bg-(--brand)`), any spacing multiple (`p-13`), arbitrary properties (`[mask-type:luminance]`).
- **Tailwind v4 `@theme` support** — custom `--color-*`, `--spacing-*`, `--breakpoint-*` and `--container-*` tokens in your stylesheets are used when decoding.
- **Class name autocomplete** inside `class`, `className`, `:class`, `[ngClass]` and utility calls.
- **CSS Modules** — hover, Go to Definition and autocomplete for `styles.foo`, `styles['foo-bar']`, and camelCase access to dashed class names.
- **Find All References (`Shift+F12`)** for classes, from markup or from a selector in a stylesheet.
- **Path alias resolution** for stylesheet imports (`tsconfig`/`jsconfig` `paths`, and the `@/` → `src/` default).
- **Status bar item** showing the indexed class count; click to re-index.
- New settings: `classSpy.completion.enabled`, `classSpy.tailwind.enabled`, `classSpy.showUnknownClasses`, `classSpy.statusBar.enabled`.

### Changed
- **Hover command links are restricted** to Class Spy's own commands (the hover used to be fully trusted), and class names are escaped so a crafted class name cannot inject markdown or links.
- The hovered class is shown first and in bold, each Tailwind class is labelled in the combined block, and at most 5 definitions are shown per class (with a pointer to `F12` for the rest).
- **Faster indexing and lookups** — files are read from disk instead of being opened as editor documents, reverse lookups use a precomputed usage index instead of re-scanning every file on each hover, and removing a file only touches the classes it defined. Files over 1 MB are skipped.
- Reverse lookup covers `.js`/`.ts`/`.mdx` files, multi-line `cn(…)` calls and attribute values, `classList.add(…)` and CSS module property access. The usage hover now counts files, not lines.
- Stylesheets are re-indexed as you type, and changing `excludePatterns` or `utilityFunctionNames` re-indexes immediately.
- Escaped class names in selectors (e.g. `.md\:flex`, `.w-1\/2`) are indexed correctly.
- **Edit** selects the whole rule including its closing brace.
- Requires VS Code 1.77 or newer.

## [1.4.1] - 2026-09-13

### Changed
- **Extension download shrunk from ~28 MB to ~273 KB** — the demo GIFs were being bundled into the `.vsix` (12–14 MB each). They are now streamed from Giphy, so installs and updates download dramatically faster.
- `media/**` is excluded from packaging in `.vscodeignore`, so large recordings can no longer bloat a release.

## [1.4.0] - 2026-07-23

### Added
- **Go to Definition (`F12`)** — jump from a class in HTML/JSX/TSX/Vue/Svelte/Astro templates to its CSS/SCSS rule location(s).

### Changed
- **Import-aware definition sorting** — hover and go-to-definition prefer same-file rules, then stylesheets imported by the current file, then the rest of the workspace.
- **Smarter reverse lookup** — usage search only matches class tokens inside `class`/`className` attributes or `cn()`/`clsx()`/`classNames()` calls (reduces false positives from comments and ids).
- **Broader default exclude patterns** — skip `dist`, `build`, `.next`, `out`, `.turbo`, and `coverage` in addition to `node_modules`.

## [1.3.0] - 2026-07-23

### Added
- **SCSS `&` nesting resolution** — nested selectors are expanded so BEM suffixes (`&__title`), modifiers (`&.active`), pseudo-classes (`&:hover`), and descendant nesting resolve to their final class names. This fixes cases where the same bare class name exists in other files and the nested lookup failed.
- **Create missing class definitions** — hover over an undefined class to see a `Define .my-class` link, or use the lightbulb Quick Fix (`Ctrl+.` / `Cmd+.`). Class Spy scans the current file for imported `.css`, `.scss`, `.sass`, or `.less` files and appends the new rule to the chosen stylesheet.
- **Import resolver** — detects relative ES imports of stylesheets (`import './x.scss'`, `import styles from './x.module.css'`, `import('./x.css')`) to power the create-definition feature.
- **Code Action provider** — Quick Fix entries for undefined, non-Tailwind classes in supported template and component files.

### Changed
- Refactored class extraction into a shared `classExtractor` module used by both the hover provider and the new code action provider.

## [1.0.0] - 2026-06-28

### Added
- **Reverse lookup (CSS → Usage)** — hover over a class selector in `.css`, `.scss`, `.sass`, or `.less` files to see all template/JSX files that use that class, with clickable links to jump to each usage.

### Changed
- **Inline Edit button** — Edit link now appears next to the file name and Open link in hover popups, instead of at the bottom of the definition block.

## [0.0.4] - 2026-05-23

### Added
- **Template literal interpolation support** — hover now works inside JSX/TSX backtick strings with `${…}` interpolations. Static classes are extracted normally, and quoted string literals inside `${…}` blocks are found as a best-effort (e.g. `${isActive ? 'bg-red-500' : 'bg-blue-500'}`).
- **JSX brace syntax detection** — `className={`…`}` is now recognised alongside regular quoted attributes.

### Fixed
- `h-screen` was returning `height: 100vw` instead of `height: 100vh`.
- `inset-x-*` / `inset-y-*` returned `undefined`.
- `gap-y-*` returned `column-gap` instead of `row-gap`.
- Test suite runner was not discovering test files due to an incorrect glob path.

## [0.0.2] - 2026-05-23

### Fixed
- **Extension failing silently after Marketplace install** — removed `node_modules/**` from `.vscodeignore` so runtime dependencies (`postcss`, `postcss-scss`, `postcss-less`, `postcss-sass`) are bundled in the `.vsix`. Previously the extension could not activate because these packages were missing.

### Changed
- Improved README with demo video placeholders and clearer "What does it do?" section for Marketplace discoverability.

## [0.0.1] - 2026-05-23

### Added
- Initial release of Class Spy.
- Hover over `class`, `className`, `:class`, `[ngClass]`, or utility calls (`cn`, `clsx`, `classNames`) to reveal all associated CSS definitions.
- Full Tailwind CSS utility class decoder with combined generated CSS output.
- Clickable file references that open definitions in a new tab.
- **Edit** action to select and modify CSS rules directly in source files.
- Workspace-wide CSS indexing for `.css`, `.scss`, `.sass`, `.less`, and inline `<style>` blocks in `.vue`, `.svelte`, `.astro`, `.html`, `.jsx`, `.tsx`.
- Live file watchers keep the index updated as you edit.
- Support for VS Code 1.74.0+.

### Tested
- 50+ Tailwind utility classes decoded and verified.
- CSS indexer tested with compound selectors (`.btn.primary`, `.card > .title`).
- Hover provider tested across HTML, React (JSX/TSX), Vue, Svelte, and Astro templates.
