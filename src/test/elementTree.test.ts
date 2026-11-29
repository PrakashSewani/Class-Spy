import * as assert from 'assert';
import { ElementNode, classesFromExpression, findElementAt, parseElementTree } from '../elementTree';

/** Compact outline of a tree: `div.a.b(span,p)`. */
function outline(nodes: ElementNode[]): string {
    return nodes.map(n => {
        const name = (n.tag || '<>') + n.classes.map(c => '.' + c).join('');
        return n.children.length ? `${name}(${outline(n.children)})` : name;
    }).join(',');
}

suite('element tree', () => {
    test('nested JSX with className strings', () => {
        const src = `
export function Card() {
  return (
    <div className="card flex">
      <h2 className="card-title">Don't panic</h2>
      <img src="x.png" />
    </div>
  );
}`;
        assert.strictEqual(outline(parseElementTree(src, 'jsx')), 'div.card.flex(h2.card-title,img)');
    });

    test('JSX inside expressions, map and conditionals become children', () => {
        const src = `
const List = ({ items, open }) => (
  <ul className="list">
    {items.map(i => <li key={i} className={cn("item", open && "item--open")}>{i}</li>)}
    {open ? <Footer /> : null}
  </ul>
);`;
        assert.strictEqual(outline(parseElementTree(src, 'jsx')), 'ul.list(li.item.item--open,Footer)');
    });

    test('fragments, components and member tags', () => {
        const src = `return <><motion.div className={styles.wrapper}><Button variant="x" /></motion.div></>;`;
        assert.strictEqual(outline(parseElementTree(src, 'jsx')), '<>(motion.div.wrapper(Button))');
    });

    test('generics and comparisons are not elements', () => {
        const src = `
const [v, setV] = useState<string>("");
const ok = a < b && c > d;
function id<T,>(x: T) { return x; }
function f<T extends object>(x: T) { return x; }
const el = <section className="s" />;`;
        assert.strictEqual(outline(parseElementTree(src, 'jsx')), 'section.s');
    });

    test('strings, comments and template literals do not confuse it', () => {
        const src = `
// <div className="nope">
const s = "<span className='nope'>";
const t = \`<p className="nope">\${x}\`;
/* <b/> */
const real = <i className={\`icon \${big ? "icon--big" : ""}\`} />;`;
        assert.strictEqual(outline(parseElementTree(src, 'jsx')), 'i.icon.icon--big');
    });

    test('HTML void elements, comments and scripts', () => {
        const src = `<!DOCTYPE html>
<html><body class="page">
  <!-- <div class="nope"></div> -->
  <input class="field"><br>
  <script>if (a < b) document.write("<div class='nope'>");</script>
  <main class="content"><p>Hi</p></main>
</body></html>`;
        assert.strictEqual(outline(parseElementTree(src, 'html')), 'html(body.page(input.field,br,script,main.content(p)))');
    });

    test('Vue and Angular class bindings', () => {
        const src = `<template>
  <div class="box" :class="{ active: isActive, 'is-big': big }">
    <span [ngClass]="['tag', cond ? 'tag--on' : '']">{{ a < b }}</span>
  </div>
</template>
<script setup>const x = 1 < 2;</script>`;
        assert.strictEqual(
            outline(parseElementTree(src, 'html')),
            'template(div.box.is-big.active(span.tag.tag--on)),script'
        );
    });

    test('Astro frontmatter is skipped', () => {
        const src = `---\nconst a = 1 < 2 ? "<b>" : "";\n---\n<div class="astro"></div>`;
        assert.strictEqual(outline(parseElementTree(src, 'html')), 'div.astro');
    });

    test('parents, keys and class ranges', () => {
        const src = `<div className="outer"><span className="inner">x</span></div>`;
        const roots = parseElementTree(src, 'jsx');
        const span = roots[0].children[0];
        assert.strictEqual(span.parent, roots[0]);
        assert.notStrictEqual(span.key, roots[0].key);
        assert.strictEqual(src.slice(span.classRange!.start, span.classRange!.end), 'inner');
        assert.strictEqual(findElementAt(roots, src.indexOf('x</span>')), span);
        assert.strictEqual(findElementAt(roots, 1), roots[0]);
    });

    test('classesFromExpression', () => {
        assert.deepStrictEqual(classesFromExpression(`clsx("a b", on && 'c', { d: x, 'e-f': y })`), ['a', 'b', 'c', 'e-f', 'd']);
        assert.deepStrictEqual(classesFromExpression('styles.card'), ['card']);
        assert.deepStrictEqual(classesFromExpression('`x ${on ? "y" : "z"}`'), ['x', 'y', 'z']);
    });
});
