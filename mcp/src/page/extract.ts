// Functions that run inside the page (isolated world) to pull out readable
// content. They are plain JS strings so they can be sent over CDP as-is.

/** Markdown conversion. `this` is the root element. */
export const TO_MARKDOWN = `function(opts) {
  const root = this && this.nodeType === 1 ? this : document.body || document.documentElement;
  const base = document.baseURI;
  const abs = u => { try { return new URL(u, base).href } catch { return u } };
  const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','TEMPLATE','SVG','CANVAS','IFRAME','HEAD','META','LINK','OBJECT','EMBED','DIALOG']);
  const CHROME = new Set(['NAV','FOOTER','ASIDE']);
  const BLOCK = new Set(['P','DIV','SECTION','ARTICLE','HEADER','FOOTER','MAIN','ASIDE','NAV','FORM','FIGURE','FIGCAPTION','DETAILS','SUMMARY','ADDRESS','DL','DT','DD','FIELDSET','CENTER']);
  const visible = el => { try { if (el.checkVisibility && !el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return false } catch {} return true };
  const esc = s => s.replace(/([\\\\*_\`\\[\\]])/g, '\\\\$1');
  const inline = (n, pre) => walk(n, { pre, list: 0 }).replace(/\\s*\\n\\s*/g, pre ? '\\n' : ' ').trim();
  function walk(node, ctx) {
    let out = '';
    for (const n of node.childNodes) {
      if (n.nodeType === 3) {
        const t = n.nodeValue;
        out += ctx.pre ? t : esc(t.replace(/\\s+/g, ' '));
        continue;
      }
      if (n.nodeType !== 1) continue;
      const tag = n.tagName;
      if (SKIP.has(tag)) continue;
      if (opts.mainOnly && CHROME.has(tag)) continue;
      if (n.getAttribute('aria-hidden') === 'true' || n.hidden || !visible(n)) continue;
      if (n.shadowRoot) { out += walk(n.shadowRoot, ctx); continue; }
      switch (tag) {
        case 'H1': case 'H2': case 'H3': case 'H4': case 'H5': case 'H6': {
          const t = inline(n); if (t) out += '\\n\\n' + '#'.repeat(+tag[1]) + ' ' + t + '\\n\\n'; break;
        }
        case 'BR': out += ctx.pre ? '\\n' : '  \\n'; break;
        case 'HR': out += '\\n\\n---\\n\\n'; break;
        case 'A': {
          const t = inline(n); const href = n.getAttribute('href');
          if (!t) break;
          if (!href || href.startsWith('javascript:') || href === '#' || !opts.links) { out += t; break; }
          out += '[' + t + '](' + abs(href) + ')'; break;
        }
        case 'IMG': {
          const alt = (n.getAttribute('alt') || '').trim();
          if (opts.images && alt) out += '![' + esc(alt) + '](' + abs(n.currentSrc || n.src) + ')';
          else if (alt && !opts.images) out += '';
          break;
        }
        case 'STRONG': case 'B': { const t = inline(n); if (t) out += '**' + t + '**'; break; }
        case 'EM': case 'I': { const t = inline(n); if (t) out += '*' + t + '*'; break; }
        case 'DEL': case 'S': { const t = inline(n); if (t) out += '~~' + t + '~~'; break; }
        case 'CODE': {
          if (ctx.pre) { out += n.textContent; break; }
          const t = n.textContent.replace(/\\s+/g, ' ').trim(); if (t) out += '\`' + t + '\`'; break;
        }
        case 'PRE': {
          const lang = ((n.querySelector('code') || n).className.match(/language-(\\w+)/) || [])[1] || '';
          out += '\\n\\n\`\`\`' + lang + '\\n' + n.innerText.replace(/\\n+$/, '') + '\\n\`\`\`\\n\\n'; break;
        }
        case 'UL': case 'OL': {
          let i = 1; const pad = '  '.repeat(ctx.list);
          let items = '';
          for (const li of n.children) {
            if (li.tagName !== 'LI' || !visible(li)) continue;
            const body = walk(li, { ...ctx, list: ctx.list + 1 }).trim().replace(/\\n{2,}/g, '\\n');
            if (!body) continue;
            items += pad + (tag === 'OL' ? (i++) + '. ' : '- ') + body.replace(/\\n/g, '\\n' + pad + '  ') + '\\n';
          }
          out += '\\n' + items + '\\n'; break;
        }
        case 'BLOCKQUOTE': { const t = walk(n, ctx).trim(); if (t) out += '\\n\\n' + t.split('\\n').map(l => '> ' + l).join('\\n') + '\\n\\n'; break; }
        case 'TABLE': {
          const rows = [...n.rows].filter(visible).slice(0, 200).map(r => [...r.cells].map(c => inline(c).replace(/\\|/g, '\\\\|')));
          if (!rows.length) break;
          const w = Math.max(...rows.map(r => r.length));
          const line = r => '| ' + Array.from({ length: w }, (_, i) => r[i] || '').join(' | ') + ' |';
          out += '\\n\\n' + line(rows[0]) + '\\n|' + ' --- |'.repeat(w) + '\\n' + rows.slice(1).map(line).join('\\n') + '\\n\\n'; break;
        }
        case 'INPUT': case 'TEXTAREA': case 'SELECT': case 'BUTTON': {
          if (opts.forms) { const t = (n.value || n.innerText || n.getAttribute('aria-label') || '').trim(); if (t) out += ' [' + tag.toLowerCase() + ': ' + t + '] '; }
          else if (tag === 'BUTTON') out += inline(n);
          break;
        }
        default: {
          const inner = walk(n, { ...ctx, pre: ctx.pre || tag === 'PRE' });
          out += BLOCK.has(tag) || tag === 'LI' || tag === 'TR' ? '\\n\\n' + inner + '\\n\\n' : inner;
        }
      }
    }
    return out;
  }
  let start = root;
  if (opts.mainOnly && root === document.body) start = document.querySelector('main, [role=main], article') || root;
  let md = walk(start, { pre: false, list: 0 });
  md = md.replace(/[ \\t]+\\n/g, '\\n').replace(/\\n{3,}/g, '\\n\\n').trim();
  const title = document.title ? '# ' + document.title + '\\n\\n' : '';
  return (opts.title && start === document.body ? title : '') + md;
}`

/** Visible text (layout-aware, like copying the page). `this` is the root element. */
export const VISIBLE_TEXT = `function() {
  const root = this && this.nodeType === 1 ? this : document.body || document.documentElement;
  return (root.innerText || root.textContent || '').replace(/\\n{3,}/g, '\\n\\n').trim();
}`
