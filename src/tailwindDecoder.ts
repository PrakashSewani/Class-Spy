const SPACING_SCALE: Record<string, string> = {
    '0': '0px', 'px': '1px', '0.5': '2px', '1': '4px', '1.5': '6px',
    '2': '8px', '2.5': '10px', '3': '12px', '3.5': '14px', '4': '16px',
    '5': '20px', '6': '24px', '7': '28px', '8': '32px', '9': '36px',
    '10': '40px', '11': '44px', '12': '48px', '14': '56px', '16': '64px',
    '20': '80px', '24': '96px', '28': '112px', '32': '128px', '36': '144px',
    '40': '160px', '44': '176px', '48': '192px', '52': '208px', '56': '224px',
    '60': '240px', '64': '256px', '72': '288px', '80': '320px', '96': '384px',
};

const PERCENTAGE_SCALE: Record<string, string> = {
    '1/2': '50%', '1/3': '33.333333%', '2/3': '66.666667%',
    '1/4': '25%', '2/4': '50%', '3/4': '75%',
    '1/5': '20%', '2/5': '40%', '3/5': '60%', '4/5': '80%',
    '1/6': '16.666667%', '2/6': '33.333333%', '3/6': '50%',
    '4/6': '66.666667%', '5/6': '83.333333%',
    '1/12': '8.333333%', '2/12': '16.666667%', '3/12': '25%',
    '4/12': '33.333333%', '5/12': '41.666667%', '6/12': '50%',
    '7/12': '58.333333%', '8/12': '66.666667%', '9/12': '75%',
    '10/12': '83.333333%', '11/12': '91.666667%',
    'full': '100%', 'screen': '100vw', 'min': 'min-content',
    'max': 'max-content', 'fit': 'fit-content',
};

const COLOR_MAP: Record<string, string> = {
    'black': '#000000', 'white': '#ffffff', 'transparent': 'transparent',
    'current': 'currentColor', 'inherit': 'inherit',
    'slate-50': '#f8fafc', 'slate-100': '#f1f5f9', 'slate-200': '#e2e8f0', 'slate-300': '#cbd5e1',
    'slate-400': '#94a3b8', 'slate-500': '#64748b', 'slate-600': '#475569', 'slate-700': '#334155',
    'slate-800': '#1e293b', 'slate-900': '#0f172a', 'slate-950': '#020617',
    'gray-50': '#f9fafb', 'gray-100': '#f3f4f6', 'gray-200': '#e5e7eb', 'gray-300': '#d1d5db',
    'gray-400': '#9ca3af', 'gray-500': '#6b7280', 'gray-600': '#4b5563', 'gray-700': '#374151',
    'gray-800': '#1f2937', 'gray-900': '#111827', 'gray-950': '#030712',
    'zinc-50': '#fafafa', 'zinc-100': '#f4f4f5', 'zinc-200': '#e4e4e7', 'zinc-300': '#d4d4d8',
    'zinc-400': '#a1a1aa', 'zinc-500': '#71717a', 'zinc-600': '#52525b', 'zinc-700': '#3f3f46',
    'zinc-800': '#27272a', 'zinc-900': '#18181b', 'zinc-950': '#09090b',
    'neutral-50': '#fafafa', 'neutral-100': '#f5f5f5', 'neutral-200': '#e5e5e5', 'neutral-300': '#d4d4d4',
    'neutral-400': '#a3a3a3', 'neutral-500': '#737373', 'neutral-600': '#525252', 'neutral-700': '#404040',
    'neutral-800': '#262626', 'neutral-900': '#171717', 'neutral-950': '#0a0a0a',
    'stone-50': '#fafaf9', 'stone-100': '#f5f5f4', 'stone-200': '#e7e5e4', 'stone-300': '#d6d3d1',
    'stone-400': '#a8a29e', 'stone-500': '#78716c', 'stone-600': '#57534e', 'stone-700': '#44403c',
    'stone-800': '#292524', 'stone-900': '#1c1917', 'stone-950': '#0c0a09',
    'red-50': '#fef2f2', 'red-100': '#fee2e2', 'red-200': '#fecaca', 'red-300': '#fca5a5',
    'red-400': '#f87171', 'red-500': '#ef4444', 'red-600': '#dc2626', 'red-700': '#b91c1c',
    'red-800': '#991b1b', 'red-900': '#7f1d1d', 'red-950': '#450a0a',
    'orange-50': '#fff7ed', 'orange-100': '#ffedd5', 'orange-200': '#fed7aa', 'orange-300': '#fdba74',
    'orange-400': '#fb923c', 'orange-500': '#f97316', 'orange-600': '#ea580c', 'orange-700': '#c2410c',
    'orange-800': '#9a3412', 'orange-900': '#7c2d12', 'orange-950': '#431407',
    'amber-50': '#fffbeb', 'amber-100': '#fef3c7', 'amber-200': '#fde68a', 'amber-300': '#fcd34d',
    'amber-400': '#fbbf24', 'amber-500': '#f59e0b', 'amber-600': '#d97706', 'amber-700': '#b45309',
    'amber-800': '#92400e', 'amber-900': '#78350f', 'amber-950': '#451a03',
    'yellow-50': '#fefce8', 'yellow-100': '#fef9c3', 'yellow-200': '#fef08a', 'yellow-300': '#fde047',
    'yellow-400': '#facc15', 'yellow-500': '#eab308', 'yellow-600': '#ca8a04', 'yellow-700': '#a16207',
    'yellow-800': '#854d0e', 'yellow-900': '#713f12', 'yellow-950': '#422006',
    'lime-50': '#f7fee7', 'lime-100': '#ecfccb', 'lime-200': '#d9f99d', 'lime-300': '#bef264',
    'lime-400': '#a3e635', 'lime-500': '#84cc16', 'lime-600': '#65a30d', 'lime-700': '#4d7c0f',
    'lime-800': '#3f6212', 'lime-900': '#365314', 'lime-950': '#1a2e05',
    'green-50': '#f0fdf4', 'green-100': '#dcfce7', 'green-200': '#bbf7d0', 'green-300': '#86efac',
    'green-400': '#4ade80', 'green-500': '#22c55e', 'green-600': '#16a34a', 'green-700': '#15803d',
    'green-800': '#166534', 'green-900': '#14532d', 'green-950': '#052e16',
    'emerald-50': '#ecfdf5', 'emerald-100': '#d1fae5', 'emerald-200': '#a7f3d0', 'emerald-300': '#6ee7b7',
    'emerald-400': '#34d399', 'emerald-500': '#10b981', 'emerald-600': '#059669', 'emerald-700': '#047857',
    'emerald-800': '#065f46', 'emerald-900': '#064e3b', 'emerald-950': '#022c22',
    'teal-50': '#f0fdfa', 'teal-100': '#ccfbf1', 'teal-200': '#99f6e4', 'teal-300': '#5eead4',
    'teal-400': '#2dd4bf', 'teal-500': '#14b8a6', 'teal-600': '#0d9488', 'teal-700': '#0f766e',
    'teal-800': '#115e59', 'teal-900': '#134e4a', 'teal-950': '#042f2e',
    'cyan-50': '#ecfeff', 'cyan-100': '#cffafe', 'cyan-200': '#a5f3fc', 'cyan-300': '#67e8f9',
    'cyan-400': '#22d3ee', 'cyan-500': '#06b6d4', 'cyan-600': '#0891b2', 'cyan-700': '#0e7490',
    'cyan-800': '#155e75', 'cyan-900': '#164e63', 'cyan-950': '#083344',
    'sky-50': '#f0f9ff', 'sky-100': '#e0f2fe', 'sky-200': '#bae6fd', 'sky-300': '#7dd3fc',
    'sky-400': '#38bdf8', 'sky-500': '#0ea5e9', 'sky-600': '#0284c7', 'sky-700': '#0369a1',
    'sky-800': '#075985', 'sky-900': '#0c4a6e', 'sky-950': '#082f49',
    'blue-50': '#eff6ff', 'blue-100': '#dbeafe', 'blue-200': '#bfdbfe', 'blue-300': '#93c5fd',
    'blue-400': '#60a5fa', 'blue-500': '#3b82f6', 'blue-600': '#2563eb', 'blue-700': '#1d4ed8',
    'blue-800': '#1e40af', 'blue-900': '#1e3a8a', 'blue-950': '#172554',
    'indigo-50': '#eef2ff', 'indigo-100': '#e0e7ff', 'indigo-200': '#c7d2fe', 'indigo-300': '#a5b4fc',
    'indigo-400': '#818cf8', 'indigo-500': '#6366f1', 'indigo-600': '#4f46e5', 'indigo-700': '#4338ca',
    'indigo-800': '#3730a3', 'indigo-900': '#312e81', 'indigo-950': '#1e1b4b',
    'violet-50': '#f5f3ff', 'violet-100': '#ede9fe', 'violet-200': '#ddd6fe', 'violet-300': '#c4b5fd',
    'violet-400': '#a78bfa', 'violet-500': '#8b5cf6', 'violet-600': '#7c3aed', 'violet-700': '#6d28d9',
    'violet-800': '#5b21b6', 'violet-900': '#4c1d95', 'violet-950': '#2e1065',
    'purple-50': '#faf5ff', 'purple-100': '#f3e8ff', 'purple-200': '#e9d5ff', 'purple-300': '#d8b4fe',
    'purple-400': '#c084fc', 'purple-500': '#a855f7', 'purple-600': '#9333ea', 'purple-700': '#7e22ce',
    'purple-800': '#6b21a8', 'purple-900': '#581c87', 'purple-950': '#3b0764',
    'fuchsia-50': '#fdf4ff', 'fuchsia-100': '#fae8ff', 'fuchsia-200': '#f5d0fe', 'fuchsia-300': '#f0abfc',
    'fuchsia-400': '#e879f9', 'fuchsia-500': '#d946ef', 'fuchsia-600': '#c026d3', 'fuchsia-700': '#a21caf',
    'fuchsia-800': '#86198f', 'fuchsia-900': '#701a75', 'fuchsia-950': '#4a044e',
    'pink-50': '#fdf2f8', 'pink-100': '#fce7f3', 'pink-200': '#fbcfe8', 'pink-300': '#f9a8d4',
    'pink-400': '#f472b6', 'pink-500': '#ec4899', 'pink-600': '#db2777', 'pink-700': '#be185d',
    'pink-800': '#9d174d', 'pink-900': '#831843', 'pink-950': '#500724',
    'rose-50': '#fff1f2', 'rose-100': '#ffe4e6', 'rose-200': '#fecdd3', 'rose-300': '#fda4af',
    'rose-400': '#fb7185', 'rose-500': '#f43f5e', 'rose-600': '#e11d48', 'rose-700': '#be123c',
    'rose-800': '#9f1239', 'rose-900': '#881337', 'rose-950': '#4c0519',
};

const FONT_SIZE_MAP: Record<string, string | string[]> = {
    'xs': ['0.75rem', '1rem'], 'sm': ['0.875rem', '1.25rem'],
    'base': ['1rem', '1.5rem'], 'lg': ['1.125rem', '1.75rem'],
    'xl': ['1.25rem', '1.75rem'], '2xl': ['1.5rem', '2rem'],
    '3xl': ['1.875rem', '2.25rem'], '4xl': ['2.25rem', '2.5rem'],
    '5xl': ['3rem', '1'], '6xl': ['3.75rem', '1'], '7xl': ['4.5rem', '1'],
    '8xl': ['6rem', '1'], '9xl': ['8rem', '1'],
};

const FONT_WEIGHT_MAP: Record<string, string> = {
    'thin': '100', 'extralight': '200', 'light': '300', 'normal': '400',
    'medium': '500', 'semibold': '600', 'bold': '700', 'extrabold': '800', 'black': '900',
};

const LINE_HEIGHT_MAP: Record<string, string> = {
    '3': '0.75rem', '4': '1rem', '5': '1.25rem', '6': '1.5rem', '7': '1.75rem',
    '8': '2rem', '9': '2.25rem', '10': '2.5rem', 'none': '1', 'tight': '1.25',
    'snug': '1.375', 'normal': '1.5', 'relaxed': '1.625', 'loose': '2',
};

const LETTER_SPACING_MAP: Record<string, string> = {
    'tighter': '-0.05em', 'tight': '-0.025em', 'normal': '0em',
    'wide': '0.025em', 'wider': '0.05em', 'widest': '0.1em',
};

const BORDER_RADIUS_MAP: Record<string, string> = {
    'none': '0px', 'sm': '0.125rem', 'DEFAULT': '0.25rem', 'md': '0.375rem',
    'lg': '0.5rem', 'xl': '0.75rem', '2xl': '1rem', '3xl': '1.5rem', 'full': '9999px',
};

const Z_INDEX_MAP: Record<string, string> = {
    '0': '0', '10': '10', '20': '20', '30': '30', '40': '40', '50': '50', 'auto': 'auto',
};

function cssVarShorthand(value: string): string | undefined {
    // Tailwind v4: bg-(--brand) → var(--brand)
    if (value.startsWith('(') && value.endsWith(')') && value.length > 2) {
        const inner = value.slice(1, -1);
        return inner.startsWith('--') ? `var(${inner})` : inner;
    }
    return undefined;
}

function getSpacing(value: string): string | undefined {
    if (SPACING_SCALE[value] !== undefined) return SPACING_SCALE[value];
    if (themeTokens.spacing[value] !== undefined) return themeTokens.spacing[value];
    // Tailwind v4 accepts any multiple of 0.25 on the spacing scale (p-13, gap-18 …)
    if (/^\d+(\.\d+)?$/.test(value)) {
        const n = Number(value);
        if (Number.isFinite(n) && (n * 4) % 1 === 0) return `${n * 4}px`;
    }
    const shorthand = cssVarShorthand(value);
    if (shorthand) return shorthand;
    if (value.endsWith('px')) return value;
    if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1);
    return undefined;
}

function getColor(value: string): string | undefined {
    if (themeTokens.colors[value] !== undefined) return themeTokens.colors[value];
    if (COLOR_MAP[value] !== undefined) return COLOR_MAP[value];
    const shorthand = cssVarShorthand(value);
    if (shorthand) return shorthand;
    if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1);
    return undefined;
}

function getPercentage(value: string): string | undefined {
    if (PERCENTAGE_SCALE[value] !== undefined) return PERCENTAGE_SCALE[value];
    if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1);
    return undefined;
}

function getSize(value: string): string | undefined {
    const pct = getPercentage(value);
    if (pct !== undefined) return pct;
    const sp = getSpacing(value);
    if (sp !== undefined) return sp;
    if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1);
    return undefined;
}

function getArbitrary(value: string): string | undefined {
    if (value.startsWith('[') && value.endsWith(']')) return value.slice(1, -1);
    const shorthand = cssVarShorthand(value);
    if (shorthand) return shorthand;
    return undefined;
}

function multiProp(props: string, val: string): string {
    return props.split(',').map(p => `${p}: ${val};`).join('\n');
}

function transformCSS(): string {
    return 'transform: translate(var(--tw-translate-x), var(--tw-translate-y)) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y));';
}

const BLEND_MODES: Record<string, string> = {
    'normal': 'normal', 'multiply': 'multiply', 'screen': 'screen', 'overlay': 'overlay',
    'darken': 'darken', 'lighten': 'lighten', 'color-dodge': 'color-dodge', 'color-burn': 'color-burn',
    'hard-light': 'hard-light', 'soft-light': 'soft-light', 'difference': 'difference',
    'exclusion': 'exclusion', 'hue': 'hue', 'saturation': 'saturation', 'color': 'color',
    'luminosity': 'luminosity', 'plus-darker': 'plus-darker', 'plus-lighter': 'plus-lighter',
};

const BREAK_AFTER: Record<string, string> = {
    'avoid': 'avoid', 'all': 'all', 'page': 'page', 'left': 'left',
    'right': 'right', 'column': 'column',
};

type Handler = (parts: string[]) => string | undefined;

function joinRest(parts: string[], start: number): string {
    return parts.slice(start).join('-');
}

function resolveBlendMode(parts: string[], idx: number): string | undefined {
    const key = parts[idx + 1] === 'color' && parts[idx + 2]
        ? `color-${parts[idx + 2]}`
        : parts[idx + 1] === 'hard' && parts[idx + 2] === 'light'
            ? 'hard-light'
            : parts[idx + 1] === 'soft' && parts[idx + 2] === 'light'
                ? 'soft-light'
                : parts[idx + 1] === 'plus' && parts[idx + 2] === 'darker'
                    ? 'plus-darker'
                    : parts[idx + 1] === 'plus' && parts[idx + 2] === 'lighter'
                        ? 'plus-lighter'
                        : parts[idx + 1];
    return BLEND_MODES[key];
}

const handlers: Record<string, Handler> = {
    block: () => 'display: block;',
    hidden: () => 'display: none;',
    contents: () => 'display: contents;',
    relative: () => 'position: relative;',
    absolute: () => 'position: absolute;',
    fixed: () => 'position: fixed;',
    sticky: () => 'position: sticky;',
    static: () => 'position: static;',
    visible: () => 'visibility: visible;',
    invisible: () => 'visibility: hidden;',
    collapse: () => 'visibility: collapse;',
    isolate: () => 'isolation: isolate;',
    antialiased: () => '-webkit-font-smoothing: antialiased;\n-moz-osx-font-smoothing: grayscale;',
    underline: () => 'text-decoration-line: underline;',
    overline: () => 'text-decoration-line: overline;',
    uppercase: () => 'text-transform: uppercase;',
    lowercase: () => 'text-transform: lowercase;',
    capitalize: () => 'text-transform: capitalize;',
    truncate: () => 'overflow: hidden;\ntext-overflow: ellipsis;\nwhite-space: nowrap;',

    inline: (p) => {
        if (p[1] === 'block') return 'display: inline-block;';
        if (p[1] === 'flex') return 'display: inline-flex;';
        if (p[1] === 'grid') return 'display: inline-grid;';
        if (p[1] === 'table') return 'display: inline-table;';
        return 'display: inline;';
    },

    flex: (p) => {
        if (p[1] === undefined) return 'display: flex;';
        if (p[1] === '1') return 'flex: 1 1 0%;';
        if (p[1] === 'auto') return 'flex: 1 1 auto;';
        if (p[1] === 'initial') return 'flex: 0 1 auto;';
        if (p[1] === 'none') return 'flex: none;';
        if (p[1] === 'wrap' && p[2] === 'reverse') return 'flex-wrap: wrap-reverse;';
        if (p[1] === 'wrap') return 'flex-wrap: wrap;';
        if (p[1] === 'nowrap') return 'flex-wrap: nowrap;';
        if (p[1] === 'row' && p[2] === 'reverse') return 'flex-direction: row-reverse;';
        if (p[1] === 'row') return 'flex-direction: row;';
        if (p[1] === 'col' && p[2] === 'reverse') return 'flex-direction: column-reverse;';
        if (p[1] === 'col') return 'flex-direction: column;';
        if (p[1] === 'grow') return `flex-grow: ${p[2] === '0' ? '0' : '1'};`;
        if (p[1] === 'shrink') return `flex-shrink: ${p[2] === '0' ? '0' : '1'};`;
        if (p[1] === 'basis') { const v = getSize(joinRest(p, 2)); if (v) return `flex-basis: ${v};`; }
        return undefined;
    },

    grid: (p) => {
        if (p[1] === undefined) return 'display: grid;';
        if (p[1] === 'cols') {
            if (p[2] === 'none') return 'grid-template-columns: none;';
            if (p[2] && !isNaN(Number(p[2]))) return `grid-template-columns: repeat(${p[2]}, minmax(0, 1fr));`;
            const v = getArbitrary(joinRest(p, 2)); if (v) return `grid-template-columns: ${v};`;
        }
        if (p[1] === 'rows') {
            if (p[2] === 'none') return 'grid-template-rows: none;';
            if (p[2] && !isNaN(Number(p[2]))) return `grid-template-rows: repeat(${p[2]}, minmax(0, 1fr));`;
            const v = getArbitrary(joinRest(p, 2)); if (v) return `grid-template-rows: ${v};`;
        }
        if (p[1] === 'flow') {
            if (p[2] === 'row' && p[3] === 'dense') return 'grid-auto-flow: row dense;';
            if (p[2] === 'row') return 'grid-auto-flow: row;';
            if (p[2] === 'col' && p[3] === 'dense') return 'grid-auto-flow: column dense;';
            if (p[2] === 'col') return 'grid-auto-flow: column;';
            if (p[2] === 'dense') return 'grid-auto-flow: dense;';
        }
        if (p[1] === 'auto') {
            if (p[2] === 'cols') { const v = getSize(joinRest(p, 3)); if (v) return `grid-auto-columns: ${v};`; }
            if (p[2] === 'rows') { const v = getSize(joinRest(p, 3)); if (v) return `grid-auto-rows: ${v};`; }
        }
        return undefined;
    },

    table: (p) => {
        if (p[1] === undefined) return 'display: table;';
        const map: Record<string, string> = {
            'caption': 'table-caption', 'cell': 'table-cell', 'footer': 'table-footer-group',
            'header': 'table-header-group', 'row': 'table-row',
        };
        if (map[p[1]]) return `display: ${map[p[1]]};`;
        if (p[1] === 'column') return `display: table-column${p[2] === 'group' ? '-group' : ''};`;
        if (p[1] === 'row' && p[2] === 'group') return 'display: table-row-group;';
        if (p[1] === 'auto') return `table-layout: ${p[2] || 'auto'};`;
        if (p[1] === 'fixed') return 'table-layout: fixed;';
        return undefined;
    },

    container: () => 'width: 100%;\nmax-width: ...; /* responsive container */',

    columns: (p) => {
        const SIZES: Record<string, string> = {
            '3xs': '16rem', '2xs': '18rem', 'xs': '20rem', 'sm': '24rem', 'md': '28rem',
            'lg': '32rem', 'xl': '36rem', '2xl': '42rem', '3xl': '48rem', '4xl': '56rem',
            '5xl': '64rem', '6xl': '72rem', '7xl': '80rem',
        };
        if (p[1] === undefined) return undefined;
        if (p[1] === 'auto') return 'columns: auto;';
        if (SIZES[p[1]]) return `columns: ${SIZES[p[1]]};`;
        if (!isNaN(Number(p[1]))) return `columns: ${p[1]};`;
        return undefined;
    },

    top: (p) => { const v = getSize(joinRest(p, 1)); return v ? `top: ${v};` : p[1] === 'auto' ? 'top: auto;' : undefined; },
    right: (p) => { const v = getSize(joinRest(p, 1)); return v ? `right: ${v};` : p[1] === 'auto' ? 'right: auto;' : undefined; },
    bottom: (p) => { const v = getSize(joinRest(p, 1)); return v ? `bottom: ${v};` : p[1] === 'auto' ? 'bottom: auto;' : undefined; },
    left: (p) => { const v = getSize(joinRest(p, 1)); return v ? `left: ${v};` : p[1] === 'auto' ? 'left: auto;' : undefined; },

    inset: (p) => {
        if (p[1] === 'x' || p[1] === 'y') {
            const props = p[1] === 'x' ? 'left,right' : 'top,bottom';
            if (p[2] === 'auto') return multiProp(props, 'auto');
            if (p[2] === 'full') return multiProp(props, '100%');
            const v = getSize(joinRest(p, 2)); if (v) return multiProp(props, v);
        }
        if (p[1] === 'auto') return 'inset: auto;';
        if (p[1] === 'full') return 'inset: 100%;';
        const v = getSize(joinRest(p, 1)); if (v) return `inset: ${v};`;
        return undefined;
    },

    z: (p) => {
        if (p[1] !== undefined) {
            if (Z_INDEX_MAP[p[1]] !== undefined) return `z-index: ${Z_INDEX_MAP[p[1]]};`;
            if (!isNaN(Number(p[1]))) return `z-index: ${p[1]};`;
            const v = getArbitrary(p[1]); if (v) return `z-index: ${v};`;
        }
        return undefined;
    },

    box: (p) => {
        if (p[1] === 'border') return 'box-sizing: border-box;';
        if (p[1] === 'content') return 'box-sizing: content-box;';
        return undefined;
    },

    break: (p) => {
        if (p[1] === 'after' && BREAK_AFTER[p[2]]) return `break-after: ${BREAK_AFTER[p[2]]};`;
        if (p[1] === 'before') {
            const v = BREAK_AFTER[p[2]] || (p[2] === 'auto' ? 'auto' : undefined);
            if (v) return `break-before: ${v};`;
        }
        if (p[1] === 'inside') {
            const map: Record<string, string> = { 'auto': 'auto', 'avoid': 'avoid', 'page': 'page', 'column': 'column' };
            if (map[p[2]]) return `break-inside: ${map[p[2]]};`;
        }
        if (p[1] === 'normal') return 'overflow-wrap: normal;\nword-break: normal;';
        if (p[1] === 'words') return 'overflow-wrap: break-word;';
        if (p[1] === 'all') return 'word-break: break-all;';
        if (p[1] === 'keep' && p[2] === 'all') return 'word-break: keep-all;';
        return undefined;
    },

    float: (p) => {
        const map: Record<string, string> = { 'right': 'right', 'left': 'left', 'none': 'none', 'start': 'inline-start', 'end': 'inline-end' };
        return map[p[1]] ? `float: ${map[p[1]]};` : undefined;
    },

    clear: (p) => {
        const map: Record<string, string> = { 'left': 'left', 'right': 'right', 'both': 'both', 'none': 'none', 'start': 'inline-start', 'end': 'inline-end' };
        return map[p[1]] ? `clear: ${map[p[1]]};` : undefined;
    },

    object: (p) => {
        if (p[1] === 'contain') return 'object-fit: contain;';
        if (p[1] === 'cover') return 'object-fit: cover;';
        if (p[1] === 'fill') return 'object-fit: fill;';
        if (p[1] === 'none') return 'object-fit: none;';
        if (p[1] === 'scale' && p[2] === 'down') return 'object-fit: scale-down;';
        const posMap: Record<string, string> = { 'bottom': 'bottom', 'center': 'center', 'top': 'top', 'left': 'left', 'right': 'right' };
        if (posMap[p[1]]) {
            let pos = posMap[p[1]];
            if ((p[1] === 'left' || p[1] === 'right') && p[2]) pos += ` ${p[2]}`;
            return `object-position: ${pos};`;
        }
        return undefined;
    },

    overflow: (p) => {
        const vals = ['auto', 'hidden', 'clip', 'visible', 'scroll'];
        if (p[1] === 'x' && vals.includes(p[2])) return `overflow-x: ${p[2]};`;
        if (p[1] === 'y' && vals.includes(p[2])) return `overflow-y: ${p[2]};`;
        if (vals.includes(p[1])) return `overflow: ${p[1]};`;
        return undefined;
    },

    overscroll: (p) => {
        const vals = ['auto', 'contain', 'none'];
        if (p[1] === 'x' && vals.includes(p[2])) return `overscroll-behavior-x: ${p[2]};`;
        if (p[1] === 'y' && vals.includes(p[2])) return `overscroll-behavior-y: ${p[2]};`;
        if (vals.includes(p[1])) return `overscroll-behavior: ${p[1]};`;
        return undefined;
    },

    w: (p) => {
        const map: Record<string, string> = { 'auto': 'auto', 'screen': '100vw', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
        if (map[p[1]]) return `width: ${map[p[1]]};`;
        const v = getSize(joinRest(p, 1)); if (v) return `width: ${v};`;
        return undefined;
    },

    h: (p) => {
        const map: Record<string, string> = { 'auto': 'auto', 'screen': '100vh', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
        if (map[p[1]]) return `height: ${map[p[1]]};`;
        const v = getSize(joinRest(p, 1)); if (v) return `height: ${v};`;
        return undefined;
    },

    // Tailwind 3.4+: width and height together.
    size: (p) => {
        const map: Record<string, string> = { 'auto': 'auto', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
        const v = map[p[1]] ?? getSize(joinRest(p, 1));
        return v ? `width: ${v};\nheight: ${v};` : undefined;
    },

    min: (p) => {
        if (p[1] === 'w') {
            const map: Record<string, string> = { 'full': '100%', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
            if (map[p[2]]) return `min-width: ${map[p[2]]};`;
            const v = getSize(joinRest(p, 2)); if (v) return `min-width: ${v};`;
        }
        if (p[1] === 'h') {
            const map: Record<string, string> = { 'full': '100%', 'screen': '100vh', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
            if (map[p[2]]) return `min-height: ${map[p[2]]};`;
            const v = getSize(joinRest(p, 2)); if (v) return `min-height: ${v};`;
        }
        return undefined;
    },

    max: (p) => {
        if (p[1] === 'w') {
            const map: Record<string, string> = { 'none': 'none', 'full': '100%', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content', 'prose': '65ch' };
            if (map[p[2]]) return `max-width: ${map[p[2]]};`;
            if (p[2] === 'screen') {
                const bp: Record<string, string> = { 'sm': '640px', 'md': '768px', 'lg': '1024px', 'xl': '1280px', '2xl': '1536px' };
                if (bp[p[3]]) return `max-width: ${bp[p[3]]};`;
            }
            const v = getSize(joinRest(p, 2)); if (v) return `max-width: ${v};`;
        }
        if (p[1] === 'h') {
            const map: Record<string, string> = { 'none': 'none', 'full': '100%', 'screen': '100vh', 'min': 'min-content', 'max': 'max-content', 'fit': 'fit-content' };
            if (map[p[2]]) return `max-height: ${map[p[2]]};`;
            const v = getSize(joinRest(p, 2)); if (v) return `max-height: ${v};`;
        }
        return undefined;
    },

    aspect: (p) => {
        if (p[1] === 'auto') return 'aspect-ratio: auto;';
        if (p[1] === 'square') return 'aspect-ratio: 1 / 1;';
        if (p[1] === 'video') return 'aspect-ratio: 16 / 9;';
        const v = getArbitrary(p[1]); if (v) return `aspect-ratio: ${v};`;
        return undefined;
    },

    p: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? multiProp('padding', v) : undefined; },
    px: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? multiProp('padding-left,padding-right', v) : undefined; },
    py: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? multiProp('padding-top,padding-bottom', v) : undefined; },
    pt: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-top: ${v};` : undefined; },
    pr: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-right: ${v};` : undefined; },
    pb: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-bottom: ${v};` : undefined; },
    pl: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-left: ${v};` : undefined; },
    ps: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-inline-start: ${v};` : undefined; },
    pe: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `padding-inline-end: ${v};` : undefined; },

    m: (p) => {
        if (p[1] === 'auto') return multiProp('margin', 'auto');
        const v = getSpacing(joinRest(p, 1)); return v ? multiProp('margin', v) : undefined;
    },
    mx: (p) => {
        if (p[1] === 'auto') return multiProp('margin-left,margin-right', 'auto');
        const v = getSpacing(joinRest(p, 1)); return v ? multiProp('margin-left,margin-right', v) : undefined;
    },
    my: (p) => {
        if (p[1] === 'auto') return multiProp('margin-top,margin-bottom', 'auto');
        const v = getSpacing(joinRest(p, 1)); return v ? multiProp('margin-top,margin-bottom', v) : undefined;
    },
    mt: (p) => { if (p[1] === 'auto') return 'margin-top: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-top: ${v};` : undefined; },
    mr: (p) => { if (p[1] === 'auto') return 'margin-right: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-right: ${v};` : undefined; },
    mb: (p) => { if (p[1] === 'auto') return 'margin-bottom: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-bottom: ${v};` : undefined; },
    ml: (p) => { if (p[1] === 'auto') return 'margin-left: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-left: ${v};` : undefined; },
    ms: (p) => { if (p[1] === 'auto') return 'margin-inline-start: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-inline-start: ${v};` : undefined; },
    me: (p) => { if (p[1] === 'auto') return 'margin-inline-end: auto;'; const v = getSpacing(joinRest(p, 1)); return v ? `margin-inline-end: ${v};` : undefined; },

    space: (p) => {
        if (p[1] !== 'x' && p[1] !== 'y') return undefined;
        const isX = p[1] === 'x';
        const dir = isX ? 'margin-left' : 'margin-top';
        const invDir = isX ? 'margin-right' : 'margin-bottom';
        if (p[2] === 'reverse') return `--tw-space-${p[1]}-reverse: 1;`;
        const v = getSpacing(joinRest(p, 2));
        if (v) {
            return `& > :not([hidden]) ~ :not([hidden]) {\n  --tw-space-${p[1]}-reverse: 0;\n  ${dir}: calc(${v} * calc(1 - var(--tw-space-${p[1]}-reverse)));\n  ${invDir}: calc(${v} * var(--tw-space-${p[1]}-reverse));\n}`;
        }
        return undefined;
    },

    gap: (p) => {
        if (p[1] === 'x') { const v = getSpacing(joinRest(p, 2)); return v ? `column-gap: ${v};` : undefined; }
        if (p[1] === 'y') { const v = getSpacing(joinRest(p, 2)); return v ? `row-gap: ${v};` : undefined; }
        const v = getSpacing(joinRest(p, 1)); return v ? `gap: ${v};` : undefined;
    },

    justify: (p) => {
        if (p[1] === 'items') {
            const map: Record<string, string> = { 'start': 'start', 'end': 'end', 'center': 'center', 'stretch': 'stretch' };
            return map[p[2]] ? `justify-items: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'self') {
            const map: Record<string, string> = { 'auto': 'auto', 'start': 'start', 'end': 'end', 'center': 'center', 'stretch': 'stretch' };
            return map[p[2]] ? `justify-self: ${map[p[2]]};` : undefined;
        }
        const map: Record<string, string> = {
            'normal': 'normal', 'start': 'flex-start', 'end': 'flex-end', 'center': 'center',
            'between': 'space-between', 'around': 'space-around', 'evenly': 'space-evenly', 'stretch': 'stretch',
        };
        return map[p[1]] ? `justify-content: ${map[p[1]]};` : undefined;
    },

    content: (p) => {
        const map: Record<string, string> = {
            'normal': 'normal', 'center': 'center', 'start': 'flex-start', 'end': 'flex-end',
            'between': 'space-between', 'around': 'space-around', 'evenly': 'space-evenly',
            'baseline': 'baseline', 'stretch': 'stretch',
        };
        return map[p[1]] ? `align-content: ${map[p[1]]};` : undefined;
    },

    items: (p) => {
        const map: Record<string, string> = { 'start': 'flex-start', 'end': 'flex-end', 'center': 'center', 'baseline': 'baseline', 'stretch': 'stretch' };
        return map[p[1]] ? `align-items: ${map[p[1]]};` : undefined;
    },

    self: (p) => {
        const map: Record<string, string> = { 'auto': 'auto', 'start': 'flex-start', 'end': 'flex-end', 'center': 'center', 'baseline': 'baseline', 'stretch': 'stretch' };
        return map[p[1]] ? `align-self: ${map[p[1]]};` : undefined;
    },

    place: (p) => {
        if (p[1] === 'content') {
            const map: Record<string, string> = { 'center': 'center', 'start': 'start', 'end': 'end', 'between': 'space-between', 'around': 'space-around', 'evenly': 'space-evenly', 'baseline': 'baseline', 'stretch': 'stretch' };
            return map[p[2]] ? `place-content: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'items') {
            const map: Record<string, string> = { 'start': 'start', 'end': 'end', 'center': 'center', 'baseline': 'baseline', 'stretch': 'stretch' };
            return map[p[2]] ? `place-items: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'self') {
            const map: Record<string, string> = { 'auto': 'auto', 'start': 'start', 'end': 'end', 'center': 'center', 'stretch': 'stretch' };
            return map[p[2]] ? `place-self: ${map[p[2]]};` : undefined;
        }
        return undefined;
    },

    font: (p) => {
        if (p[1] === 'sans') return 'font-family: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";';
        if (p[1] === 'serif') return 'font-family: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;';
        if (p[1] === 'mono') return 'font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;';
        const fw = FONT_WEIGHT_MAP[p[1]];
        return fw !== undefined ? `font-weight: ${fw};` : undefined;
    },

    text: (p) => {
        const color = getColor(joinRest(p, 1));
        if (color) return `color: ${color};`;
        const fs = FONT_SIZE_MAP[p[1]];
        if (fs) return Array.isArray(fs) ? `font-size: ${fs[0]};\nline-height: ${fs[1]};` : `font-size: ${fs};`;
        if (p[1] === 'ellipsis') return 'text-overflow: ellipsis;';
        if (p[1] === 'clip') return 'text-overflow: clip;';
        return undefined;
    },

    tracking: (p) => { const v = LETTER_SPACING_MAP[p[1]]; return v ? `letter-spacing: ${v};` : undefined; },

    leading: (p) => {
        if (LINE_HEIGHT_MAP[p[1]]) return `line-height: ${LINE_HEIGHT_MAP[p[1]]};`;
        if (p[1] && !isNaN(Number(p[1]))) return `line-height: ${p[1]};`;
        const v = getArbitrary(p[1]); if (v) return `line-height: ${v};`;
        return undefined;
    },

    line: (p) => {
        if (p[1] === 'through') return 'text-decoration-line: line-through;';
        return undefined;
    },

    no: (p) => {
        if (p[1] === 'underline') return 'text-decoration-line: none;';
        return undefined;
    },

    decoration: (p) => {
        const styleMap: Record<string, string> = { 'solid': 'solid', 'double': 'double', 'dotted': 'dotted', 'dashed': 'dashed', 'wavy': 'wavy' };
        if (styleMap[p[1]]) return `text-decoration-style: ${styleMap[p[1]]};`;
        if (p[1] === 'auto') return 'text-decoration-thickness: auto;';
        if (p[1] === 'from' && p[2] === 'font') return 'text-decoration-thickness: from-font;';
        const thick = getSpacing(p[1]); if (thick) return `text-decoration-thickness: ${thick};`;
        const color = getColor(joinRest(p, 1)); if (color) return `text-decoration-color: ${color};`;
        return undefined;
    },

    whitespace: (p) => {
        if (p[1] === 'pre' && p[2] === 'line') return 'white-space: pre-line;';
        if (p[1] === 'pre' && p[2] === 'wrap') return 'white-space: pre-wrap;';
        if (p[1] === 'break' && p[2] === 'spaces') return 'white-space: break-spaces;';
        const map: Record<string, string> = { 'normal': 'normal', 'nowrap': 'nowrap', 'pre': 'pre' };
        return map[p[1]] ? `white-space: ${map[p[1]]};` : undefined;
    },

    hyphens: (p) => {
        const map: Record<string, string> = { 'none': 'none', 'manual': 'manual', 'auto': 'auto' };
        return map[p[1]] ? `hyphens: ${map[p[1]]};` : undefined;
    },

    indent: (p) => { const v = getSpacing(joinRest(p, 1)); return v ? `text-indent: ${v};` : undefined; },

    normal: (p) => {
        if (p[1] === 'case') return 'text-transform: none;';
        return undefined;
    },

    align: (p) => {
        const map: Record<string, string> = {
            'baseline': 'baseline', 'top': 'top', 'middle': 'middle', 'bottom': 'bottom',
            'sub': 'sub', 'super': 'super',
        };
        if (map[p[1]]) return `vertical-align: ${map[p[1]]};`;
        if (p[1] === 'text' && p[2] === 'top') return 'vertical-align: text-top;';
        if (p[1] === 'text' && p[2] === 'bottom') return 'vertical-align: text-bottom;';
        return undefined;
    },

    bg: (p) => {
        const color = getColor(joinRest(p, 1));
        if (color) return `background-color: ${color};`;
        if (p[1] === 'fixed') return 'background-attachment: fixed;';
        if (p[1] === 'local') return 'background-attachment: local;';
        if (p[1] === 'scroll') return 'background-attachment: scroll;';
        if (p[1] === 'clip') {
            const map: Record<string, string> = { 'border': 'border-box', 'padding': 'padding-box', 'content': 'content-box', 'text': 'text' };
            return map[p[2]] ? `background-clip: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'origin') {
            const map: Record<string, string> = { 'border': 'border-box', 'padding': 'padding-box', 'content': 'content-box' };
            return map[p[2]] ? `background-origin: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'position') { const v = joinRest(p, 2); return v ? `background-position: ${v};` : undefined; }
        if (p[1] === 'repeat') {
            if (p[2] === undefined) return 'background-repeat: repeat;';
            if (p[2] === 'no') return 'background-repeat: no-repeat;';
            if (p[2] === 'x') return 'background-repeat: repeat-x;';
            if (p[2] === 'y') return 'background-repeat: repeat-y;';
            if (p[2] === 'round') return 'background-repeat: round;';
            if (p[2] === 'space') return 'background-repeat: space;';
        }
        if (p[1] === 'size') {
            if (p[2] === 'auto') return 'background-size: auto;';
            if (p[2] === 'cover') return 'background-size: cover;';
            if (p[2] === 'contain') return 'background-size: contain;';
        }
        if (p[1] === 'center') return 'background-position: center;';
        if (p[1] === 'top') return 'background-position: top;';
        if (p[1] === 'bottom') return 'background-position: bottom;';
        if (p[1] === 'left') return p[2] ? `background-position: left ${p[2]};` : 'background-position: left;';
        if (p[1] === 'right') return p[2] ? `background-position: right ${p[2]};` : 'background-position: right;';
        if (p[1] === 'none') return 'background-image: none;';
        if (p[1] === 'gradient' && p[2] === 'to') {
            const dirMap: Record<string, string> = {
                't': 'to top', 'tr': 'to top right', 'r': 'to right', 'br': 'to bottom right',
                'b': 'to bottom', 'bl': 'to bottom left', 'l': 'to left', 'tl': 'to top left',
            };
            const dir = dirMap[p[3]];
            return dir ? `background-image: linear-gradient(${dir}, var(--tw-gradient-stops));` : undefined;
        }
        if (p[1] === 'blend') {
            const mode = resolveBlendMode(p, 1);
            return mode ? `background-blend-mode: ${mode};` : undefined;
        }
        return undefined;
    },

    from: (p) => { const c = getColor(joinRest(p, 1)); return c ? `--tw-gradient-from: ${c};\n--tw-gradient-to: ...;\n--tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to);` : undefined; },
    to: (p) => { const c = getColor(joinRest(p, 1)); return c ? `--tw-gradient-to: ${c};` : undefined; },
    via: (p) => { const c = getColor(joinRest(p, 1)); return c ? `--tw-gradient-stops: var(--tw-gradient-from), ${c}, var(--tw-gradient-to);` : undefined; },

    rounded: (p) => {
        const rest = joinRest(p, 1);
        if (rest === '') return `border-radius: ${BORDER_RADIUS_MAP['DEFAULT']};`;
        const sideMap: Record<string, string[]> = {
            's': ['border-start-start-radius', 'border-end-start-radius'],
            'e': ['border-start-end-radius', 'border-end-end-radius'],
            't': ['border-top-left-radius', 'border-top-right-radius'],
            'r': ['border-top-right-radius', 'border-bottom-right-radius'],
            'b': ['border-bottom-right-radius', 'border-bottom-left-radius'],
            'l': ['border-top-left-radius', 'border-bottom-left-radius'],
            'tl': ['border-top-left-radius'], 'tr': ['border-top-right-radius'],
            'br': ['border-bottom-right-radius'], 'bl': ['border-bottom-left-radius'],
            'ss': ['border-start-start-radius'], 'se': ['border-start-end-radius'],
            'es': ['border-end-start-radius'], 'ee': ['border-end-end-radius'],
        };
        const exactSide = sideMap[rest];
        if (exactSide) return exactSide.map(s => `${s}: ${BORDER_RADIUS_MAP['DEFAULT']};`).join('\n');
        const val = BORDER_RADIUS_MAP[rest];
        if (val) return `border-radius: ${val};`;
        const parts = rest.split('-');
        const side = parts[0];
        const sizeKey = parts.slice(1).join('-') || parts[1];
        const size = BORDER_RADIUS_MAP[sizeKey || ''];
        if (size && sideMap[side]) return sideMap[side].map(s => `${s}: ${size};`).join('\n');
        return undefined;
    },

    border: (p) => {
        if (p[1] === undefined) return 'border-width: 1px;';
        const color = getColor(joinRest(p, 1));
        if (color) return `border-color: ${color};`;
        const styleMap: Record<string, string> = { 'solid': 'solid', 'dashed': 'dashed', 'dotted': 'dotted', 'double': 'double', 'hidden': 'hidden', 'none': 'none' };
        if (styleMap[p[1]]) return `border-style: ${styleMap[p[1]]};`;
        if (p[1] === 'collapse') return 'border-collapse: collapse;';
        if (p[1] === 'separate') return 'border-collapse: separate;';
        if (p[1] === 'spacing') { const v = getSpacing(joinRest(p, 2)); return v ? `border-spacing: ${v} ${v};` : undefined; }
        if (p[1] === 'x') {
            if (p[2] === undefined) return 'border-left-width: 1px;\nborder-right-width: 1px;';
            const v = getSpacing(joinRest(p, 2)); return v ? `border-left-width: ${v};\nborder-right-width: ${v};` : undefined;
        }
        if (p[1] === 'y') {
            if (p[2] === undefined) return 'border-top-width: 1px;\nborder-bottom-width: 1px;';
            const v = getSpacing(joinRest(p, 2)); return v ? `border-top-width: ${v};\nborder-bottom-width: ${v};` : undefined;
        }
        const sideProps: Record<string, string> = { 's': 'border-inline-start-width', 'e': 'border-inline-end-width', 't': 'border-top-width', 'r': 'border-right-width', 'b': 'border-bottom-width', 'l': 'border-left-width' };
        if (sideProps[p[1]]) {
            if (p[2] === undefined) return `${sideProps[p[1]]}: 1px;`;
            const v = getSpacing(joinRest(p, 2)); return v ? `${sideProps[p[1]]}: ${v};` : undefined;
        }
        if (!isNaN(Number(p[1]))) return `border-width: ${p[1]}px;`;
        const sp = getSpacing(p[1]); return sp ? `border-width: ${sp};` : undefined;
    },

    divide: (p) => {
        const renderChild = (prop: string, val: string) => `& > :not([hidden]) ~ :not([hidden]) { ${prop}: ${val}; }`;
        if (p[1] === 'x') {
            if (p[2] === undefined) return renderChild('border-right-width', 'calc(1px * var(--tw-divide-x-reverse))') + '\n' + renderChild('border-left-width', 'calc(1px * calc(1 - var(--tw-divide-x-reverse))))');
            if (p[2] === 'reverse') return '--tw-divide-x-reverse: 1;';
            const v = getSpacing(joinRest(p, 2));
            if (v) return `& > :not([hidden]) ~ :not([hidden]) {\n  --tw-divide-x-reverse: 0;\n  border-right-width: calc(${v} * var(--tw-divide-x-reverse));\n  border-left-width: calc(${v} * calc(1 - var(--tw-divide-x-reverse)));\n}`;
        }
        if (p[1] === 'y') {
            if (p[2] === undefined) return `& > :not([hidden]) ~ :not([hidden]) {\n  --tw-divide-y-reverse: 0;\n  border-top-width: calc(1px * calc(1 - var(--tw-divide-y-reverse)));\n  border-bottom-width: calc(1px * var(--tw-divide-y-reverse));\n}`;
            if (p[2] === 'reverse') return '--tw-divide-y-reverse: 1;';
            const v = getSpacing(joinRest(p, 2));
            if (v) return `& > :not([hidden]) ~ :not([hidden]) {\n  --tw-divide-y-reverse: 0;\n  border-top-width: calc(${v} * calc(1 - var(--tw-divide-y-reverse)));\n  border-bottom-width: calc(${v} * var(--tw-divide-y-reverse));\n}`;
        }
        if (p[1] === 'solid') return renderChild('border-style', 'solid');
        if (p[1] === 'dashed') return renderChild('border-style', 'dashed');
        if (p[1] === 'dotted') return renderChild('border-style', 'dotted');
        if (p[1] === 'double') return renderChild('border-style', 'double');
        if (p[1] === 'none') return renderChild('border-style', 'none');
        const color = getColor(joinRest(p, 1));
        if (color) return renderChild('border-color', color);
        return undefined;
    },

    outline: (p) => {
        if (p[1] === undefined) return 'outline-style: solid;';
        if (p[1] === 'none') return 'outline: 2px solid transparent;\noutline-offset: 2px;';
        const styleMap: Record<string, string> = { 'dashed': 'dashed', 'dotted': 'dotted', 'double': 'double', 'hidden': 'hidden' };
        if (styleMap[p[1]]) return `outline-style: ${styleMap[p[1]]};`;
        if (p[1] === 'offset') {
            if (p[2] === undefined) return 'outline-offset: 2px;';
            const v = getSpacing(joinRest(p, 2)); if (v) return `outline-offset: ${v};`;
            const c = getColor(p[2]); if (c) return `outline-color: ${c};`;
        }
        const v = getSpacing(joinRest(p, 1)); if (v) return `outline-width: ${v};`;
        const c = getColor(joinRest(p, 1)); if (c) return `outline-color: ${c};`;
        return undefined;
    },

    ring: (p) => {
        if (p[1] === undefined) return `--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000);`;
        if (p[1] === 'inset') return '--tw-ring-inset: inset;';
        if (p[1] === 'offset') {
            if (p[2] === undefined) return '--tw-ring-offset-width: 2px;';
            const v = getSpacing(joinRest(p, 2)); if (v) return `--tw-ring-offset-width: ${v};`;
            const c = getColor(p[2]); if (c) return `--tw-ring-offset-color: ${c};`;
        }
        const v = getSpacing(joinRest(p, 1)); if (v) return `--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(${v} + var(--tw-ring-offset-width)) var(--tw-ring-color);`;
        const c = getColor(joinRest(p, 1)); if (c) return `--tw-ring-color: ${c};`;
        return undefined;
    },

    shadow: (p) => {
        if (p[1] === undefined || p[1] === 'DEFAULT') return 'box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);';
        const map: Record<string, string> = {
            'sm': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
            'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
            'lg': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
            'xl': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
            '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
            'inner': 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
            'none': '0 0 #0000',
        };
        if (map[p[1]]) return `box-shadow: ${map[p[1]]};`;
        const c = getColor(joinRest(p, 1)); return c ? `--tw-shadow-color: ${c};` : undefined;
    },

    opacity: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) {
            const num = parseInt(p[1], 10);
            if (num >= 0 && num <= 100) return `opacity: ${num / 100};`;
        }
        const v = getArbitrary(p[1]); return v ? `opacity: ${v};` : undefined;
    },

    mix: (p) => {
        if (p[1] !== 'blend') return undefined;
        const mode = resolveBlendMode(p, 1);
        return mode ? `mix-blend-mode: ${mode};` : undefined;
    },

    transform: (p) => {
        if (p[1] === undefined || p[1] === 'cpu') return transformCSS();
        if (p[1] === 'gpu') return 'transform: translate3d(var(--tw-translate-x), var(--tw-translate-y), 0) rotate(var(--tw-rotate)) skewX(var(--tw-skew-x)) skewY(var(--tw-skew-y)) scaleX(var(--tw-scale-x)) scaleY(var(--tw-scale-y));';
        if (p[1] === 'none') return 'transform: none;';
        return undefined;
    },

    origin: (p) => {
        const map: Record<string, string> = {
            'center': 'center', 'top': 'top', 'top-right': 'top right', 'right': 'right',
            'bottom-right': 'bottom right', 'bottom': 'bottom', 'bottom-left': 'bottom left',
            'left': 'left', 'top-left': 'top left',
        };
        const key = p[2] ? `${p[1]}-${p[2]}` : p[1];
        return map[key] ? `transform-origin: ${map[key]};` : undefined;
    },

    translate: (p) => {
        if (p[1] === 'x') {
            if (p[2] === 'full') return `--tw-translate-x: 100%;\n${transformCSS()}`;
            const v = getSize(joinRest(p, 2)); return v ? `--tw-translate-x: ${v};\n${transformCSS()}` : undefined;
        }
        if (p[1] === 'y') {
            if (p[2] === 'full') return `--tw-translate-y: 100%;\n${transformCSS()}`;
            const v = getSize(joinRest(p, 2)); return v ? `--tw-translate-y: ${v};\n${transformCSS()}` : undefined;
        }
        return undefined;
    },

    rotate: (p) => {
        const val = joinRest(p, 1);
        if (!isNaN(Number(val))) return `--tw-rotate: ${val}deg;\n${transformCSS()}`;
        const v = getArbitrary(val); return v ? `--tw-rotate: ${v};\n${transformCSS()}` : undefined;
    },

    skew: (p) => {
        if (p[1] === 'x') {
            const val = joinRest(p, 2);
            if (!isNaN(Number(val))) return `--tw-skew-x: ${val}deg;\n${transformCSS()}`;
            const v = getArbitrary(val); return v ? `--tw-skew-x: ${v};\n${transformCSS()}` : undefined;
        }
        if (p[1] === 'y') {
            const val = joinRest(p, 2);
            if (!isNaN(Number(val))) return `--tw-skew-y: ${val}deg;\n${transformCSS()}`;
            const v = getArbitrary(val); return v ? `--tw-skew-y: ${v};\n${transformCSS()}` : undefined;
        }
        return undefined;
    },

    scale: (p) => {
        if (p[1] === 'x') {
            if (!isNaN(Number(p[2]))) return `--tw-scale-x: ${Number(p[2]) / 100};\n${transformCSS()}`;
            const v = getArbitrary(p[2]); return v ? `--tw-scale-x: ${v};\n${transformCSS()}` : undefined;
        }
        if (p[1] === 'y') {
            if (!isNaN(Number(p[2]))) return `--tw-scale-y: ${Number(p[2]) / 100};\n${transformCSS()}`;
            const v = getArbitrary(p[2]); return v ? `--tw-scale-y: ${v};\n${transformCSS()}` : undefined;
        }
        const val = p[1] || '100';
        if (!isNaN(Number(val))) {
            const num = Number(val) / 100;
            return `--tw-scale-x: ${num};\n--tw-scale-y: ${num};\n${transformCSS()}`;
        }
        return undefined;
    },

    transition: (p) => {
        const base = 'transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms;';
        const map: Record<string, string> = {
            'all': 'all', 'none': 'none',
            'colors': 'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter',
            'opacity': 'opacity', 'shadow': 'box-shadow', 'transform': 'transform',
        };
        if (p[1] === undefined || p[1] === 'all') return `transition-property: all;\n${base}`;
        const prop = map[p[1]];
        return prop ? `transition-property: ${prop};\n${base}` : undefined;
    },

    duration: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `transition-duration: ${p[1]}ms;`;
        const v = getArbitrary(p[1]); return v ? `transition-duration: ${v};` : undefined;
    },

    ease: (p) => {
        const map: Record<string, string> = {
            'linear': 'linear', 'in': 'cubic-bezier(0.4, 0, 1, 1)',
            'out': 'cubic-bezier(0, 0, 0.2, 1)', 'in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
        };
        const key = p[2] ? `${p[1]}-${p[2]}` : p[1];
        return map[key] ? `transition-timing-function: ${map[key]};` : undefined;
    },

    delay: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `transition-delay: ${p[1]}ms;`;
        const v = getArbitrary(p[1]); return v ? `transition-delay: ${v};` : undefined;
    },

    animate: (p) => {
        const map: Record<string, string> = {
            'none': 'none', 'spin': 'spin 1s linear infinite',
            'ping': 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite',
            'pulse': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            'bounce': 'bounce 1s infinite',
        };
        return map[p[1]] ? `animation: ${map[p[1]]};` : undefined;
    },

    blur: (p) => {
        const map: Record<string, string> = {
            'sm': 'blur(4px)', 'DEFAULT': 'blur(8px)', 'md': 'blur(12px)',
            'lg': 'blur(16px)', 'xl': 'blur(24px)', '2xl': 'blur(40px)',
            '3xl': 'blur(64px)', 'none': 'none',
        };
        if (p[1] === undefined) return 'filter: blur(8px);';
        if (map[p[1]]) return `filter: ${map[p[1]]};`;
        const v = getArbitrary(p[1]); return v ? `filter: blur(${v});` : undefined;
    },

    brightness: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `filter: brightness(${Number(p[1]) / 100});`;
        const v = getArbitrary(p[1]); return v ? `filter: brightness(${v});` : undefined;
    },

    contrast: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `filter: contrast(${Number(p[1]) / 100});`;
        const v = getArbitrary(p[1]); return v ? `filter: contrast(${v});` : undefined;
    },

    drop: (p) => {
        if (p[1] !== 'shadow') return undefined;
        const map: Record<string, string> = {
            'sm': 'drop-shadow(0 1px 1px rgb(0 0 0 / 0.05))',
            'DEFAULT': 'drop-shadow(0 1px 2px rgb(0 0 0 / 0.1))',
            'md': 'drop-shadow(0 4px 3px rgb(0 0 0 / 0.07)) drop-shadow(0 2px 2px rgb(0 0 0 / 0.06))',
            'lg': 'drop-shadow(0 10px 8px rgb(0 0 0 / 0.04)) drop-shadow(0 4px 3px rgb(0 0 0 / 0.1))',
            'xl': 'drop-shadow(0 20px 13px rgb(0 0 0 / 0.03)) drop-shadow(0 8px 5px rgb(0 0 0 / 0.08))',
            '2xl': 'drop-shadow(0 25px 25px rgb(0 0 0 / 0.15))',
            'none': 'drop-shadow(0 0 #0000)',
        };
        if (p[2] === undefined) return `filter: ${map['DEFAULT']};`;
        return map[p[2]] ? `filter: ${map[p[2]]};` : undefined;
    },

    grayscale: (p) => {
        if (p[1] === undefined || p[1] === '0') return 'filter: grayscale(0);';
        if (p[1] === '') return 'filter: grayscale(1);';
        if (!isNaN(Number(p[1]))) return `filter: grayscale(${Number(p[1]) / 100});`;
        return undefined;
    },

    hue: (p) => {
        if (p[1] !== 'rotate') return undefined;
        if (p[2] !== undefined && !isNaN(Number(p[2]))) return `filter: hue-rotate(${p[2]}deg);`;
        const v = getArbitrary(p[2]); return v ? `filter: hue-rotate(${v});` : undefined;
    },

    invert: (p) => {
        if (p[1] === undefined || p[1] === '0') return 'filter: invert(0);';
        if (p[1] === '') return 'filter: invert(1);';
        if (!isNaN(Number(p[1]))) return `filter: invert(${Number(p[1]) / 100});`;
        return undefined;
    },

    saturate: (p) => {
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `filter: saturate(${Number(p[1]) / 100});`;
        const v = getArbitrary(p[1]); return v ? `filter: saturate(${v});` : undefined;
    },

    sepia: (p) => {
        if (p[1] === undefined || p[1] === '0') return 'filter: sepia(0);';
        if (p[1] === '') return 'filter: sepia(1);';
        if (!isNaN(Number(p[1]))) return `filter: sepia(${Number(p[1]) / 100});`;
        return undefined;
    },

    backdrop: (p) => {
        const prefix = 'backdrop-filter';
        if (p[1] === 'blur') {
            const map: Record<string, string> = {
                'sm': 'blur(4px)', 'DEFAULT': 'blur(8px)', 'md': 'blur(12px)',
                'lg': 'blur(16px)', 'xl': 'blur(24px)', '2xl': 'blur(40px)',
                '3xl': 'blur(64px)', 'none': 'none',
            };
            if (p[2] === undefined) return `${prefix}: blur(8px);`;
            if (map[p[2]]) return `${prefix}: ${map[p[2]]};`;
            const v = getArbitrary(p[2]); return v ? `${prefix}: blur(${v});` : undefined;
        }
        if (p[1] === 'brightness') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `${prefix}: brightness(${Number(p[2]) / 100});`;
            const v = getArbitrary(p[2]); return v ? `${prefix}: brightness(${v});` : undefined;
        }
        if (p[1] === 'contrast') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `${prefix}: contrast(${Number(p[2]) / 100});`;
            const v = getArbitrary(p[2]); return v ? `${prefix}: contrast(${v});` : undefined;
        }
        if (p[1] === 'grayscale') {
            if (p[2] === undefined || p[2] === '0') return `${prefix}: grayscale(0);`;
            if (p[2] === '') return `${prefix}: grayscale(1);`;
            if (!isNaN(Number(p[2]))) return `${prefix}: grayscale(${Number(p[2]) / 100});`;
        }
        if (p[1] === 'hue' && p[2] === 'rotate') {
            if (p[3] !== undefined && !isNaN(Number(p[3]))) return `${prefix}: hue-rotate(${p[3]}deg);`;
            const v = getArbitrary(p[3]); return v ? `${prefix}: hue-rotate(${v});` : undefined;
        }
        if (p[1] === 'invert') {
            if (p[2] === undefined || p[2] === '0') return `${prefix}: invert(0);`;
            if (p[2] === '') return `${prefix}: invert(1);`;
            if (!isNaN(Number(p[2]))) return `${prefix}: invert(${Number(p[2]) / 100});`;
        }
        if (p[1] === 'opacity') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `${prefix}: opacity(${Number(p[2]) / 100});`;
            const v = getArbitrary(p[2]); return v ? `${prefix}: opacity(${v});` : undefined;
        }
        if (p[1] === 'saturate') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `${prefix}: saturate(${Number(p[2]) / 100});`;
            const v = getArbitrary(p[2]); return v ? `${prefix}: saturate(${v});` : undefined;
        }
        if (p[1] === 'sepia') {
            if (p[2] === undefined || p[2] === '0') return `${prefix}: sepia(0);`;
            if (p[2] === '') return `${prefix}: sepia(1);`;
            if (!isNaN(Number(p[2]))) return `${prefix}: sepia(${Number(p[2]) / 100});`;
        }
        return undefined;
    },

    cursor: (p) => {
        const map: Record<string, string> = {
            'auto': 'auto', 'default': 'default', 'pointer': 'pointer', 'wait': 'wait',
            'text': 'text', 'move': 'move', 'help': 'help', 'none': 'none',
            'progress': 'progress', 'cell': 'cell', 'crosshair': 'crosshair',
            'alias': 'alias', 'copy': 'copy', 'grab': 'grab', 'grabbing': 'grabbing',
        };
        const compound: Record<string, string> = {
            'not-allowed': 'not-allowed', 'context-menu': 'context-menu',
            'vertical-text': 'vertical-text', 'no-drop': 'no-drop',
            'all-scroll': 'all-scroll', 'col-resize': 'col-resize', 'row-resize': 'row-resize',
            'nwse-resize': 'nwse-resize', 'nesw-resize': 'nesw-resize', 'ew-resize': 'ew-resize',
            'ns-resize': 'ns-resize', 'ne-resize': 'ne-resize', 'nw-resize': 'nw-resize',
            'se-resize': 'se-resize', 'sw-resize': 'sw-resize', 'zoom-in': 'zoom-in', 'zoom-out': 'zoom-out',
        };
        if (map[p[1]]) return `cursor: ${map[p[1]]};`;
        const key = p[2] ? `${p[1]}-${p[2]}` : p[1];
        return compound[key] ? `cursor: ${compound[key]};` : undefined;
    },

    pointer: (p) => {
        if (p[1] !== 'events') return undefined;
        if (p[2] === 'auto') return 'pointer-events: auto;';
        if (p[2] === 'none') return 'pointer-events: none;';
        return undefined;
    },

    resize: (p) => {
        const map: Record<string, string> = { 'none': 'none', 'y': 'vertical', 'x': 'horizontal' };
        if (p[1] === undefined) return 'resize: both;';
        return map[p[1]] ? `resize: ${map[p[1]]};` : undefined;
    },

    select: (p) => {
        const map: Record<string, string> = { 'none': 'none', 'text': 'text', 'all': 'all', 'auto': 'auto' };
        return map[p[1]] ? `user-select: ${map[p[1]]};` : undefined;
    },

    touch: (p) => {
        if (p[1] !== 'action') return undefined;
        const map: Record<string, string> = { 'auto': 'auto', 'none': 'none', 'manipulation': 'manipulation' };
        if (map[p[2]]) return `touch-action: ${map[p[2]]};`;
        if (p[2] === 'pan') {
            const dir = p[3]; if (dir && ['x', 'left', 'right', 'y', 'up', 'down'].includes(dir)) return `touch-action: pan-${dir};`;
        }
        if (p[2] === 'pinch' && p[3] === 'zoom') return 'touch-action: pinch-zoom;';
        return undefined;
    },

    scroll: (p) => {
        if (p[1] === 'behavior') {
            if (p[2] === 'auto') return 'scroll-behavior: auto;';
            if (p[2] === 'smooth') return 'scroll-behavior: smooth;';
        }
        const SM: Record<string, string> = {
            'scroll-m': 'scroll-margin', 'scroll-mx': 'scroll-margin-left,scroll-margin-right',
            'scroll-my': 'scroll-margin-top,scroll-margin-bottom', 'scroll-mt': 'scroll-margin-top',
            'scroll-mr': 'scroll-margin-right', 'scroll-mb': 'scroll-margin-bottom',
            'scroll-ml': 'scroll-margin-left', 'scroll-ms': 'scroll-margin-inline-start',
            'scroll-me': 'scroll-margin-inline-end',
            'scroll-p': 'scroll-padding', 'scroll-px': 'scroll-padding-left,scroll-padding-right',
            'scroll-py': 'scroll-padding-top,scroll-padding-bottom', 'scroll-pt': 'scroll-padding-top',
            'scroll-pr': 'scroll-padding-right', 'scroll-pb': 'scroll-padding-bottom',
            'scroll-pl': 'scroll-padding-left', 'scroll-ps': 'scroll-padding-inline-start',
            'scroll-pe': 'scroll-padding-inline-end',
        };
        if (SM[p[0]]) {
            const v = getSpacing(joinRest(p, 1)); if (v) return multiProp(SM[p[0]], v);
        }
        return undefined;
    },

    snap: (p) => {
        if (p[1] === 'align') {
            const map: Record<string, string> = { 'none': 'none', 'start': 'start', 'end': 'end', 'center': 'center' };
            return map[p[2]] ? `scroll-snap-align: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'start') {
            if (p[2] === 'normal') return 'scroll-snap-type: x mandatory;';
            if (p[2] === 'always') return 'scroll-snap-type: x proximity;';
        }
        if (p[1] === 'stop') {
            const map: Record<string, string> = { 'normal': 'normal', 'always': 'always' };
            return map[p[2]] ? `scroll-snap-stop: ${map[p[2]]};` : undefined;
        }
        return undefined;
    },

    list: (p) => {
        if (p[1] === 'none') return 'list-style-type: none;';
        if (p[1] === 'disc') return 'list-style-type: disc;';
        if (p[1] === 'decimal') return 'list-style-type: decimal;';
        if (p[1] === 'image' && p[2] === 'none') return 'list-style-image: none;';
        if (p[1] === 'inside') return 'list-style-position: inside;';
        if (p[1] === 'outside') return 'list-style-position: outside;';
        if (p[1] === 'item') return 'display: list-item;';
        return undefined;
    },

    fill: (p) => {
        if (p[1] === 'none') return 'fill: none;';
        if (p[1] === 'current') return 'fill: currentColor;';
        if (p[1] === 'opacity') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `fill-opacity: ${Number(p[2]) / 100};`;
            return undefined;
        }
        const c = getColor(joinRest(p, 1)); return c ? `fill: ${c};` : undefined;
    },

    stroke: (p) => {
        if (p[1] === 'none') return 'stroke: none;';
        if (p[1] === 'current') return 'stroke: currentColor;';
        if (p[1] === 'dash') {
            if (p[2] === undefined) return 'stroke-dasharray: 1 3;';
            if (!isNaN(Number(p[2]))) return `stroke-dasharray: ${p[2]} ${Number(p[2]) * 2};`;
        }
        if (p[1] === 'linecap') {
            const map: Record<string, string> = { 'butt': 'butt', 'round': 'round', 'square': 'square' };
            return map[p[2]] ? `stroke-linecap: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'linejoin') {
            const map: Record<string, string> = { 'miter': 'miter', 'round': 'round', 'bevel': 'bevel' };
            return map[p[2]] ? `stroke-linejoin: ${map[p[2]]};` : undefined;
        }
        if (p[1] === 'opacity') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `stroke-opacity: ${Number(p[2]) / 100};`;
            return undefined;
        }
        if (p[1] === 'offset') {
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `stroke-dashoffset: ${p[2]};`;
            return undefined;
        }
        if (!isNaN(Number(p[1]))) return `stroke-width: ${p[1]};`;
        const c = getColor(joinRest(p, 1)); return c ? `stroke: ${c};` : undefined;
    },

    order: (p) => {
        if (p[1] === 'first') return 'order: -9999;';
        if (p[1] === 'last') return 'order: 9999;';
        if (p[1] === 'none') return 'order: 0;';
        if (p[1] !== undefined && !isNaN(Number(p[1]))) return `order: ${p[1]};`;
        const v = getArbitrary(p[1]); return v ? `order: ${v};` : undefined;
    },

    col: (p) => {
        if (p[1] === 'auto') return 'grid-column: auto;';
        if (p[1] === 'span') {
            if (p[2] === 'full') return 'grid-column: 1 / -1;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-column: span ${p[2]} / span ${p[2]};`;
        }
        if (p[1] === 'start') {
            if (p[2] === 'auto') return 'grid-column-start: auto;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-column-start: ${p[2]};`;
        }
        if (p[1] === 'end') {
            if (p[2] === 'auto') return 'grid-column-end: auto;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-column-end: ${p[2]};`;
        }
        return undefined;
    },

    row: (p) => {
        if (p[1] === 'auto') return 'grid-row: auto;';
        if (p[1] === 'span') {
            if (p[2] === 'full') return 'grid-row: 1 / -1;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-row: span ${p[2]} / span ${p[2]};`;
        }
        if (p[1] === 'start') {
            if (p[2] === 'auto') return 'grid-row-start: auto;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-row-start: ${p[2]};`;
        }
        if (p[1] === 'end') {
            if (p[2] === 'auto') return 'grid-row-end: auto;';
            if (p[2] !== undefined && !isNaN(Number(p[2]))) return `grid-row-end: ${p[2]};`;
        }
        return undefined;
    },

    isolation: (p) => {
        if (p[1] === 'auto') return 'isolation: auto;';
        return undefined;
    },

    accent: (p) => {
        if (p[1] === 'auto') return 'accent-color: auto;';
        const c = getColor(joinRest(p, 1)); return c ? `accent-color: ${c};` : undefined;
    },

    appearance: (p) => {
        if (p[1] === 'none') return 'appearance: none;';
        if (p[1] === 'auto') return 'appearance: auto;';
        return undefined;
    },

    caret: (p) => {
        if (p[1] === 'auto') return 'caret-color: auto;';
        const c = getColor(joinRest(p, 1)); return c ? `caret-color: ${c};` : undefined;
    },

    caption: (p) => {
        if (p[1] === 'top') return 'caption-side: top;';
        if (p[1] === 'bottom') return 'caption-side: bottom;';
        return undefined;
    },

    empty: (p) => {
        if (p[1] !== 'cells') return undefined;
        if (p[2] === 'show') return 'empty-cells: show;';
        if (p[2] === 'hide') return 'empty-cells: hide;';
        return undefined;
    },

    flow: (p) => {
        if (p[1] === 'root') return 'display: flow-root;';
        return undefined;
    },

    print: (p) => {
        if (p[1] === 'visible') return 'print-color-adjust: economy;';
        if (p[1] === 'exact') return 'print-color-adjust: exact;';
        return undefined;
    },

    'not': (p) => {
        if (p[1] === 'sr' && p[2] === 'only') return 'position: static;\nwidth: auto;\nheight: auto;\npadding: 0;\nmargin: 0;\noverflow: visible;\nclip: auto;\nwhite-space: normal;';
        if (p[1] === 'allowed') return undefined;
        return undefined;
    },

    sr: (p) => {
        if (p[1] === 'only') return 'position: absolute;\nwidth: 1px;\nheight: 1px;\npadding: 0;\nmargin: -1px;\noverflow: hidden;\nclip: rect(0, 0, 0, 0);\nwhite-space: nowrap;\nborder-width: 0;';
        return undefined;
    },

    'subpixel': (p) => {
        if (p[1] === 'antialiased') return '-webkit-font-smoothing: auto;\n-moz-osx-font-smoothing: auto;';
        return undefined;
    },
};

const SCROLL_MARGIN_PROPS: Record<string, string> = {
    'scroll-m': 'scroll-margin', 'scroll-mx': 'scroll-margin-left,scroll-margin-right',
    'scroll-my': 'scroll-margin-top,scroll-margin-bottom', 'scroll-mt': 'scroll-margin-top',
    'scroll-mr': 'scroll-margin-right', 'scroll-mb': 'scroll-margin-bottom',
    'scroll-ml': 'scroll-margin-left', 'scroll-ms': 'scroll-margin-inline-start',
    'scroll-me': 'scroll-margin-inline-end',
};
const SCROLL_PADDING_PROPS: Record<string, string> = {
    'scroll-p': 'scroll-padding', 'scroll-px': 'scroll-padding-left,scroll-padding-right',
    'scroll-py': 'scroll-padding-top,scroll-padding-bottom', 'scroll-pt': 'scroll-padding-top',
    'scroll-pr': 'scroll-padding-right', 'scroll-pb': 'scroll-padding-bottom',
    'scroll-pl': 'scroll-padding-left', 'scroll-ps': 'scroll-padding-inline-start',
    'scroll-pe': 'scroll-padding-inline-end',
};

function decodeUtility(cls: string): string | undefined {
    if (!cls) return undefined;
    const parts = cls.split('-');
    const first = parts[0];

    // Handle scroll-m*/scroll-p* prefixes (scroll-m, scroll-mx, etc.)
    if (first === 'scroll' && parts[1]) {
        const compound = `scroll-${parts[1]}`;
        const props = SCROLL_MARGIN_PROPS[compound] || SCROLL_PADDING_PROPS[compound];
        if (props) {
            const v = getSpacing(joinRest(parts, 2));
            if (v) return multiProp(props, v);
        }
    }

    const handler = handlers[first];
    if (handler) return handler(parts);

    return undefined;
}

// ---------------------------------------------------------------------------
// Theme tokens (Tailwind v4 `@theme { --color-brand: …; }` blocks in the project)
// ---------------------------------------------------------------------------

export interface ThemeTokens {
    colors: Record<string, string>;
    spacing: Record<string, string>;
    breakpoints: Record<string, string>;
    containers: Record<string, string>;
}

const themeTokens: ThemeTokens = { colors: {}, spacing: {}, breakpoints: {}, containers: {} };

/** Replace the project-specific theme tokens used when decoding. */
export function setThemeTokens(tokens: Partial<ThemeTokens>): void {
    themeTokens.colors = { ...(tokens.colors ?? {}) };
    themeTokens.spacing = { ...(tokens.spacing ?? {}) };
    themeTokens.breakpoints = { ...(tokens.breakpoints ?? {}) };
    themeTokens.containers = { ...(tokens.containers ?? {}) };
}

/**
 * Turn `--color-brand-500: #123` style custom properties (as declared inside a
 * Tailwind v4 `@theme` block) into decoder tokens.
 */
export function themeTokensFromCustomProperties(props: Record<string, string>): ThemeTokens {
    const tokens: ThemeTokens = { colors: {}, spacing: {}, breakpoints: {}, containers: {} };
    for (const [name, value] of Object.entries(props)) {
        const m = name.match(/^--(color|spacing|breakpoint|container)-(.+)$/);
        if (!m) continue;
        const key = m[2];
        switch (m[1]) {
            case 'color': tokens.colors[key] = value; break;
            case 'spacing': tokens.spacing[key] = value; break;
            case 'breakpoint': tokens.breakpoints[key] = value; break;
            case 'container': tokens.containers[key] = value; break;
        }
    }
    return tokens;
}

// ---------------------------------------------------------------------------
// Variants (hover:, md:, dark:, group-hover:, aria-*, data-*, [&>*]: …)
// ---------------------------------------------------------------------------

const BREAKPOINTS: Record<string, string> = {
    'sm': '640px', 'md': '768px', 'lg': '1024px', 'xl': '1280px', '2xl': '1536px',
};

const CONTAINER_SIZES: Record<string, string> = {
    '3xs': '16rem', '2xs': '18rem', 'xs': '20rem', 'sm': '24rem', 'md': '28rem',
    'lg': '32rem', 'xl': '36rem', '2xl': '42rem', '3xl': '48rem', '4xl': '56rem',
    '5xl': '64rem', '6xl': '72rem', '7xl': '80rem',
};

const PSEUDO_CLASSES: Record<string, string> = {
    'hover': ':hover', 'focus': ':focus', 'focus-within': ':focus-within',
    'focus-visible': ':focus-visible', 'active': ':active', 'visited': ':visited',
    'target': ':target', 'first': ':first-child', 'last': ':last-child',
    'only': ':only-child', 'odd': ':nth-child(odd)', 'even': ':nth-child(even)',
    'first-of-type': ':first-of-type', 'last-of-type': ':last-of-type',
    'only-of-type': ':only-of-type', 'empty': ':empty', 'disabled': ':disabled',
    'enabled': ':enabled', 'checked': ':checked', 'indeterminate': ':indeterminate',
    'default': ':default', 'required': ':required', 'optional': ':optional',
    'valid': ':valid', 'invalid': ':invalid', 'user-valid': ':user-valid',
    'user-invalid': ':user-invalid', 'in-range': ':in-range', 'out-of-range': ':out-of-range',
    'placeholder-shown': ':placeholder-shown', 'autofill': ':autofill',
    'read-only': ':read-only', 'open': ':is([open], :popover-open)',
    'inert': ':is([inert], [inert] *)',
};

const PSEUDO_ELEMENTS: Record<string, string> = {
    'before': '::before', 'after': '::after', 'placeholder': '::placeholder',
    'file': '::file-selector-button', 'marker': '::marker', 'selection': '::selection',
    'first-line': '::first-line', 'first-letter': '::first-letter', 'backdrop': '::backdrop',
    'details-content': '::details-content',
};

const MEDIA_VARIANTS: Record<string, string> = {
    'dark': '@media (prefers-color-scheme: dark)',
    'motion-safe': '@media (prefers-reduced-motion: no-preference)',
    'motion-reduce': '@media (prefers-reduced-motion: reduce)',
    'contrast-more': '@media (prefers-contrast: more)',
    'contrast-less': '@media (prefers-contrast: less)',
    'print': '@media print',
    'portrait': '@media (orientation: portrait)',
    'landscape': '@media (orientation: landscape)',
    'forced-colors': '@media (forced-colors: active)',
    'pointer-fine': '@media (pointer: fine)',
    'pointer-coarse': '@media (pointer: coarse)',
    'noscript': '@media (scripting: none)',
};

const SELECTOR_VARIANTS: Record<string, string> = {
    'ltr': '&:where(:dir(ltr), [dir="ltr"], [dir="ltr"] *)',
    'rtl': '&:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)',
    '*': ':is(& > *)',
    '**': ':is(& *)',
    'starting': '@starting-style',
};

const ARIA_BOOLEANS = new Set([
    'busy', 'checked', 'disabled', 'expanded', 'hidden', 'pressed', 'readonly',
    'required', 'selected',
]);

/** Either an at-rule prelude ("@media …") or a selector containing "&". */
type Wrapper = string;

function stripBrackets(value: string): string | undefined {
    if (value.startsWith('[') && value.endsWith(']') && value.length > 2) {
        return value.slice(1, -1).replace(/_/g, ' ');
    }
    return undefined;
}

/** Selector fragment for a state like "hover", "aria-checked", "data-[x]" (no leading &). */
function stateSelector(state: string): string | undefined {
    if (PSEUDO_CLASSES[state]) return PSEUDO_CLASSES[state];

    if (state.startsWith('aria-')) {
        const rest = state.slice(5);
        const arb = stripBrackets(rest);
        if (arb) return `[aria-${arb}]`;
        if (ARIA_BOOLEANS.has(rest)) return `[aria-${rest}="true"]`;
        return undefined;
    }
    if (state.startsWith('data-')) {
        const rest = state.slice(5);
        const arb = stripBrackets(rest);
        if (arb) return `[data-${arb}]`;
        if (/^[a-zA-Z0-9_-]+$/.test(rest)) return `[data-${rest}]`;
        return undefined;
    }
    const arb = stripBrackets(state);
    if (arb) return arb.replace(/&/g, '');
    return undefined;
}

function resolveVariant(variant: string): Wrapper | undefined {
    if (PSEUDO_CLASSES[variant]) return `&${PSEUDO_CLASSES[variant]}`;
    if (PSEUDO_ELEMENTS[variant]) return `&${PSEUDO_ELEMENTS[variant]}`;
    if (MEDIA_VARIANTS[variant]) return MEDIA_VARIANTS[variant];
    if (SELECTOR_VARIANTS[variant]) return SELECTOR_VARIANTS[variant];

    // Responsive: md:, max-md:, min-[900px]:, max-[600px]:
    const bp = themeTokens.breakpoints[variant] ?? BREAKPOINTS[variant];
    if (bp) return `@media (width >= ${bp})`;
    if (variant.startsWith('max-')) {
        const key = variant.slice(4);
        const v = themeTokens.breakpoints[key] ?? BREAKPOINTS[key] ?? stripBrackets(key);
        if (v) return `@media (width < ${v})`;
    }
    if (variant.startsWith('min-')) {
        const v = stripBrackets(variant.slice(4));
        if (v) return `@media (width >= ${v})`;
    }

    // Container queries: @md:, @max-md:, @[500px]:, @lg/sidebar:
    if (variant.startsWith('@')) {
        let body = variant.slice(1);
        let name = '';
        const slash = body.indexOf('/');
        if (slash !== -1) {
            name = body.slice(slash + 1) + ' ';
            body = body.slice(0, slash);
        }
        const isMax = body.startsWith('max-');
        const key = isMax || body.startsWith('min-') ? body.slice(4) : body;
        const v = themeTokens.containers[key] ?? CONTAINER_SIZES[key] ?? stripBrackets(key);
        if (v) return `@container ${name}(width ${isMax ? '<' : '>='} ${v})`;
        return undefined;
    }

    // group-*, peer-* (optionally named: group-hover/card), in-*, has-*, not-*
    const rel = variant.match(/^(group|peer|in|has|not)-(.+?)(?:\/([a-zA-Z0-9_-]+))?$/);
    if (rel) {
        const [, kind, state, groupName] = rel;
        const sel = stateSelector(state);
        if (!sel) return undefined;
        switch (kind) {
            case 'has': return `&:has(${sel.startsWith(':') || sel.startsWith('[') ? `*${sel}` : sel})`;
            case 'not': return `&:not(${sel})`;
            case 'in': return `:where(*${sel}) &`;
        }
        const cls = `.${kind}${groupName ? `\\/${groupName}` : ''}`;
        return kind === 'group'
            ? `&:is(:where(${cls})${sel} *)`
            : `&:is(:where(${cls})${sel} ~ *)`;
    }

    // aria-*, data-* directly on the element
    if (variant.startsWith('aria-') || variant.startsWith('data-')) {
        const sel = stateSelector(variant);
        return sel ? `&${sel}` : undefined;
    }

    // supports-[display:grid]:, supports-grid:
    if (variant.startsWith('supports-')) {
        const rest = variant.slice(9);
        const cond = stripBrackets(rest) ?? rest;
        return `@supports (${cond.includes(':') ? cond : `${cond}: var(--tw)`})`;
    }

    // Arbitrary variants: [&>*]:, [&:nth-child(3)]:, [@media(min-width:900px)]:
    const arb = stripBrackets(variant);
    if (arb) {
        if (arb.startsWith('@')) return arb.replace(/^(@[\w-]+)\(/, '$1 (');
        return arb.includes('&') ? arb : `& ${arb}`;
    }

    return undefined;
}

/** Split on ":" that are not inside [...] or (...), e.g. "md:[&>*]:bg-[url(a:b)]". */
function splitVariants(cls: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (const ch of cls) {
        if (ch === '[' || ch === '(') depth++;
        else if ((ch === ']' || ch === ')') && depth > 0) depth--;
        if (ch === ':' && depth === 0) {
            parts.push(current);
            current = '';
            continue;
        }
        current += ch;
    }
    parts.push(current);
    return parts;
}

/** Find a top-level "/modifier" (outside brackets) in a utility. */
function splitModifier(utility: string): [string, string] | undefined {
    let depth = 0;
    for (let i = utility.length - 1; i >= 0; i--) {
        const ch = utility[i];
        if (ch === ']' || ch === ')') depth++;
        else if (ch === '[' || ch === '(') depth--;
        else if (ch === '/' && depth === 0) {
            return [utility.slice(0, i), utility.slice(i + 1)];
        }
    }
    return undefined;
}

function hexToRgbChannels(hex: string): string | undefined {
    let h = hex.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return undefined;
    const n = parseInt(h.slice(0, 6), 16);
    if (Number.isNaN(n)) return undefined;
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

const COLOR_PROPERTY = /^(color|background-color|border(?:-[a-z]+)?-color|outline-color|fill|stroke|caret-color|accent-color|text-decoration-color|--tw-[a-z-]+-color)\s*:\s*([^;]+);/m;

function applyOpacity(css: string, modifier: string): string | undefined {
    let alpha: string | undefined;
    const arb = stripBrackets(modifier);
    if (arb) alpha = arb;
    else if (modifier.startsWith('(') && modifier.endsWith(')')) alpha = `var(${modifier.slice(1, -1)})`;
    else if (/^\d+(\.\d+)?$/.test(modifier)) alpha = `${Number(modifier) / 100}`;
    if (!alpha || !COLOR_PROPERTY.test(css)) return undefined;

    let changed = false;
    const out = css.replace(/#[0-9a-fA-F]{3,8}\b/g, hex => {
        const rgb = hexToRgbChannels(hex);
        if (!rgb) return hex;
        changed = true;
        return `rgb(${rgb} / ${alpha})`;
    });
    if (changed) return out;

    // Non-hex colours (currentColor, var(--x), oklch…) → color-mix
    const pct = /^\d+(\.\d+)?$/.test(modifier) ? `${modifier}%` : `calc(${alpha} * 100%)`;
    return css.replace(COLOR_PROPERTY, (_m, prop: string, value: string) =>
        `${prop}: color-mix(in oklab, ${value.trim()} ${pct}, transparent);`);
}

function applyLineHeight(css: string, modifier: string): string | undefined {
    if (!/font-size\s*:/.test(css)) return undefined;
    const lh = stripBrackets(modifier) ?? getSpacing(modifier);
    if (!lh) return undefined;
    const withoutLh = css.replace(/\nline-height:[^;]*;/, '');
    return `${withoutLh}\nline-height: ${lh};`;
}

/** Negate every value (-mt-4, -translate-x-2 …); undefined if a value cannot be negative. */
function negate(css: string): string | undefined {
    let ok = true;
    const out = css.replace(/:\s*([^;]+);/g, (_m, value: string) => {
        const v = value.trim();
        if (/^\d/.test(v)) return `: -${v};`;
        if (/^(var|calc|min|max|clamp)\(/.test(v)) return `: calc(${v} * -1);`;
        ok = false;
        return _m;
    });
    return ok ? out : undefined;
}

function makeImportant(css: string): string {
    return css.replace(/;/g, ' !important;');
}

/** Arbitrary properties: [mask-type:luminance] → mask-type: luminance; */
function decodeArbitraryProperty(utility: string): string | undefined {
    const m = utility.match(/^\[(--[a-zA-Z0-9_-]+|[a-zA-Z-]+):(.+)\]$/);
    if (!m) return undefined;
    return `${m[1]}: ${m[2].replace(/_/g, ' ')};`;
}

function decodeWithModifiers(utility: string): string | undefined {
    const arbitrary = decodeArbitraryProperty(utility);
    if (arbitrary) return arbitrary;

    // Fractions like w-1/2 belong to the utility itself, so try it whole first.
    const whole = decodeUtility(utility);
    if (whole) return whole;

    const split = splitModifier(utility);
    if (!split) return undefined;
    const [base, modifier] = split;
    const decoded = decodeUtility(base);
    if (!decoded) return undefined;
    return applyOpacity(decoded, modifier) ?? applyLineHeight(decoded, modifier);
}

function indent(css: string): string {
    return css.split('\n').map(l => (l ? `  ${l}` : l)).join('\n');
}

function wrap(css: string, wrapper: Wrapper): string {
    return `${wrapper} {\n${indent(css)}\n}`;
}

/**
 * Decode a Tailwind class (including variants such as `md:hover:`, opacity
 * modifiers like `/50`, negative values and `!important`) into the CSS it
 * generates. Returns undefined when the class is not a Tailwind utility.
 */
export function decodeTailwindClass(cls: string): string | undefined {
    if (!cls) return undefined;

    const segments = splitVariants(cls);
    let utility = segments.pop() ?? '';
    if (segments.some(v => v.length === 0)) return undefined;

    let important = false;
    if (utility.startsWith('!')) {
        important = true;
        utility = utility.slice(1);
    } else if (utility.endsWith('!')) {
        important = true;
        utility = utility.slice(0, -1);
    }

    let negative = false;
    if (utility.startsWith('-') && utility.length > 1) {
        negative = true;
        utility = utility.slice(1);
    }

    let css = decodeWithModifiers(utility);
    if (!css) return undefined;
    if (negative) {
        css = negate(css);
        if (!css) return undefined;
    }
    if (important) css = makeImportant(css);

    const wrappers: Wrapper[] = [];
    for (const variant of segments) {
        const w = resolveVariant(variant);
        if (!w) return undefined;
        wrappers.push(w);
    }

    // Outermost variant first: md:hover:x → @media { &:hover { … } }
    for (let i = wrappers.length - 1; i >= 0; i--) {
        css = wrap(css, wrappers[i]);
    }
    return css;
}

/** Extract a representative colour (hex/rgb/var) from a decoded class, for swatches. */
export function tailwindColorOf(cls: string): string | undefined {
    const css = decodeTailwindClass(cls);
    if (!css) return undefined;
    const m = css.match(/(?:^|\s)(?:color|background-color|border(?:-[a-z]+)?-color|outline-color|fill|stroke|text-decoration-color|accent-color|caret-color|--tw-[a-z-]+-color|--tw-gradient-(?:from|via|to))\s*:\s*(#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\))/);
    return m ? m[1] : undefined;
}
