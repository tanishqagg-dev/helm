// extract: the page's data as JSON in one call. Tables become rows keyed by
// header, repeated items (search results, products, posts) become a list,
// plus links, forms and page metadata (including JSON-LD).
import { z } from 'zod'
import { tool, tabArg, refArg, selectorArg, targetArg, onTab, lines, compactJson } from './registry.js'
import { resolveTarget } from '../page/locate.js'

const EXTRACT = `function(opts) {
  const scope = this && this.nodeType === 1 ? this : document;
  const clean = s => (s || '').replace(/\\s+/g, ' ').trim();
  const abs = u => { try { return new URL(u, document.baseURI).href } catch { return u } };
  const visible = el => { try { return el.checkVisibility ? el.checkVisibility({ checkVisibilityCSS: true }) : !!(el.offsetWidth || el.offsetHeight) } catch { return true } };
  const lim = opts.limit || 100;
  const out = {};
  const want = k => opts.kinds.includes(k) || opts.kinds.includes('auto');

  if (want('meta') && scope === document) {
    const m = n => document.querySelector('meta[name="' + n + '"], meta[property="' + n + '"]')?.content;
    const og = {};
    document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]').forEach(e => { og[e.getAttribute('property') || e.getAttribute('name')] = e.content });
    const ld = [];
    document.querySelectorAll('script[type="application/ld+json"]').forEach(s => { try { ld.push(JSON.parse(s.textContent)) } catch {} });
    out.meta = { title: document.title, url: location.href, lang: document.documentElement.lang || undefined, description: m('description'), canonical: document.querySelector('link[rel=canonical]')?.href, headings: [...document.querySelectorAll('h1, h2')].filter(visible).slice(0, 20).map(h => (h.tagName === 'H1' ? '# ' : '## ') + clean(h.innerText)), social: Object.keys(og).length ? og : undefined, jsonld: ld.length ? ld.slice(0, 5) : undefined };
  }

  if (want('tables')) {
    const tables = [...scope.querySelectorAll('table')].filter(t => visible(t) && t.rows.length >= 2).slice(0, 10);
    out.tables = tables.map(t => {
      const rows = [...t.rows].filter(visible);
      const first = rows[0];
      const hasHead = !!t.tHead || [...first.cells].every(c => c.tagName === 'TH');
      let headers = hasHead ? [...first.cells].map((c, i) => clean(c.innerText) || 'col' + (i + 1)) : null;
      if (headers) { const seen = {}; headers = headers.map(h => seen[h] ? h + '_' + (++seen[h]) : (seen[h] = 1, h)) }
      const body = (hasHead ? rows.slice(1) : rows).slice(0, opts.limit || 200);
      const data = body.map(r => {
        const cells = [...r.cells].map(c => { const a = c.querySelector('a[href]'); const v = clean(c.innerText); return a && v ? v + ' <' + abs(a.getAttribute('href')) + '>' : v });
        return headers ? Object.fromEntries(headers.map((h, i) => [h, cells[i] ?? ''])) : cells;
      });
      return { caption: clean(t.caption?.innerText) || undefined, headers: headers || undefined, rows: data, totalRows: rows.length - (hasHead ? 1 : 0) };
    });
    if (!out.tables.length) delete out.tables;
  }

  if (want('list')) {
    // The container whose children repeat the same shape and carry text.
    const sig = el => el.tagName + '.' + [...el.classList].filter(c => !/\\d{3,}|active|selected|odd|even/.test(c)).sort().slice(0, 2).join('.');
    let best = null, bestScore = 0;
    const pool = [...(scope.nodeType === 1 ? [scope] : []), ...scope.querySelectorAll('ul, ol, div, section, main, tbody, [role=list], [role=feed], [role=grid]')];
    for (const c of pool) {
      const kids = [...c.children].filter(visible);
      if (kids.length < 3 || kids.length > 500) continue;
      const counts = {};
      for (const k of kids) counts[sig(k)] = (counts[sig(k)] || 0) + 1;
      const [topSig, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (n < 3) continue;
      const items = kids.filter(k => sig(k) === topSig);
      const avg = items.reduce((s, k) => s + Math.min(400, clean(k.innerText).length), 0) / items.length;
      if (avg < 12) continue;
      const links = items.filter(k => k.querySelector('a[href]') || k.matches('a[href]')).length / items.length;
      const score = n * Math.log(avg) * (0.5 + links);
      if (score > bestScore) { bestScore = score; best = items }
    }
    if (best) {
      const price = /(?:[$€£¥₹]|\\b(?:USD|EUR|GBP|INR|Rs\\.?))\\s?\\d[\\d,.]*|\\d[\\d,.]*\\s?(?:[$€£¥₹]|USD|EUR|GBP|INR)/;
      out.list = best.slice(0, lim).map(k => {
        const a = k.matches('a[href]') ? k : k.querySelector('a[href]');
        const img = k.querySelector('img');
        const title = clean(k.querySelector('h1,h2,h3,h4,[role=heading]')?.innerText) || clean(a?.innerText).slice(0, 150) || undefined;
        const text = clean(k.innerText);
        return { title, text: text.length > 300 ? text.slice(0, 300) + '…' : text, link: a ? abs(a.getAttribute('href')) : undefined, image: img ? (img.alt ? img.alt + ' <' + abs(img.currentSrc || img.src) + '>' : abs(img.currentSrc || img.src)) : undefined, price: (text.match(price) || [])[0] };
      });
      out.listTotal = best.length;
    }
  }

  if (want('links') && !opts.kinds.includes('auto')) {
    const seen = new Set();
    out.links = [...scope.querySelectorAll('a[href]')].filter(visible).map(a => ({ text: clean(a.innerText || a.getAttribute('aria-label') || a.title).slice(0, 120), href: abs(a.getAttribute('href')) }))
      .filter(l => l.href && !l.href.startsWith('javascript:') && !seen.has(l.href + l.text) && seen.add(l.href + l.text)).slice(0, opts.limit || 300);
  }

  if (want('forms')) {
    const labelOf = el => clean((el.labels && el.labels[0] && el.labels[0].innerText) || el.getAttribute('aria-label') || el.placeholder || el.name || el.id);
    const fieldsIn = root => [...root.querySelectorAll('input, select, textarea')].filter(e => e.type !== 'hidden' && visible(e)).map(e => {
      const f = { label: labelOf(e), type: e.tagName === 'SELECT' ? 'select' : e.tagName === 'TEXTAREA' ? 'textarea' : (e.type || 'text'), name: e.name || undefined, required: e.required || undefined };
      if (e.tagName === 'SELECT') { f.value = e.selectedOptions[0]?.label; f.options = [...e.options].map(o => o.label).slice(0, 40) }
      else if (e.type === 'checkbox' || e.type === 'radio') f.checked = e.checked;
      else if (e.type === 'password') f.value = e.value ? '••••' : '';
      else f.value = e.value;
      return f;
    });
    const forms = [...scope.querySelectorAll('form')].filter(visible);
    out.forms = forms.length
      ? forms.slice(0, 10).map(f => ({ name: f.getAttribute('aria-label') || f.name || f.id || undefined, action: f.action || undefined, method: (f.method || 'get').toUpperCase(), fields: fieldsIn(f), buttons: [...f.querySelectorAll('button, input[type=submit]')].filter(visible).map(b => clean(b.innerText || b.value)).filter(Boolean) }))
      : (fieldsIn(scope).length ? [{ fields: fieldsIn(scope) }] : []);
    if (!out.forms.length) delete out.forms;
  }
  if (opts.kinds.includes('auto')) {
    out.counts = { links: scope.querySelectorAll('a[href]').length, forms: scope.querySelectorAll('form').length, images: scope.querySelectorAll('img').length, tables: scope.querySelectorAll('table').length };
  }
  return out;
}`

// Tables print one row per line.
function expandTables(d: any) {
  if (!d?.tables) return d
  const { tables, ...rest } = d
  const out: Record<string, unknown> = {}
  if (rest.meta) out.meta = rest.meta
  tables.forEach((t: any, i: number) => { out[`table${tables.length > 1 ? ' ' + (i + 1) : ''}${t.caption ? ': ' + t.caption : ''} (${t.totalRows} rows)`] = t.rows })
  for (const [k, v] of Object.entries(rest)) if (k !== 'meta') out[k] = v
  return out
}

tool({
  name: 'extract',
  title: 'Extract data',
  toolset: 'core',
  description: 'Returns the page\'s data as JSON in one call: tables (rows keyed by column header), repeated items such as search results or products (title, text, link, image, price), links, forms (fields, values, options) and metadata (title, description, headings, JSON-LD). auto gives metadata, tables and the main list. Faster and more exact than reading a snapshot for data jobs.',
  annotations: { readOnlyHint: true },
  schema: {
    tab: tabArg,
    kinds: z.array(z.enum(['auto', 'tables', 'list', 'links', 'forms', 'meta'])).optional().describe('What to extract (default auto).'),
    target: targetArg, ref: refArg, selector: selectorArg,
    limit: z.number().int().min(1).max(1000).optional().describe('Most items or rows per section (default 100).'),
  },
  async handler(a, ctx) {
    return onTab(ctx, a.tab, async t => {
      const opts = { kinds: a.kinds ?? ['auto'], limit: a.limit }
      let data: any
      if (a.ref || a.selector || a.target) {
        const r = await resolveTarget(t, a)
        data = await t.callOn(r.session, r.objectId, EXTRACT, [opts])
      } else {
        data = await t.evaluate(`(${EXTRACT}).call(document, ${JSON.stringify(opts)})`, { world: 'isolated' })
      }
      const empty = !data || Object.keys(data).filter(k => k !== 'counts').length === 0
      return lines(`Data from ${t.handle} (${t.url}):`, empty ? 'Nothing of that kind found. Try kinds: ["links"] or ["forms"], or page_markdown.' : t.redact(compactJson(expandTables(data))))
    })
  },
})
