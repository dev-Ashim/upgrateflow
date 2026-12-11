import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { num } from '../../utils/format';

export const PAGE_SIZES = [10, 25, 50, 100];

/**
 * Pagination state for any list. Page numbers are 0-based internally.
 * resetKey: anything that should send the user back to page 1 when it changes (search text, filters, sort).
 * No effect is needed: the page is remembered together with the key it was chosen for.
 */
export function usePagination(rows, { resetKey = '', initialSize = 10 } = {}) {
  const key = typeof resetKey === 'string' ? resetKey : JSON.stringify(resetKey);
  const [st, setSt] = useState({ page: 0, key });
  const [size, setSizeRaw] = useState(initialSize);
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = st.key === key ? Math.min(st.page, pages - 1) : 0;
  const start = page * size;
  const pageRows = useMemo(() => rows.slice(start, start + size), [rows, start, size]);
  return {
    page, size, pages, total, pageRows,
    from: total ? start + 1 : 0,
    to: start + pageRows.length,
    setPage: p => setSt({ page: Math.max(0, Math.min(p, pages - 1)), key }),
    setSize: s => { setSizeRaw(s); setSt({ page: 0, key }); },
  };
}

/** Page numbers with gaps: 1 … 4 5 6 … 13 */
function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i);
  const out = new Set([0, pages - 1, page - 1, page, page + 1]);
  if (page <= 2) [1, 2, 3].forEach(p => out.add(p));
  if (page >= pages - 3) [pages - 4, pages - 3, pages - 2].forEach(p => out.add(p));
  const list = [...out].filter(p => p >= 0 && p < pages).sort((a, b) => a - b);
  return list.flatMap((p, i) => (i && p - list[i - 1] > 1 ? ['gap' + p, p] : [p]));
}

/**
 * Table footer: record range, rows-per-page segmented control (no dropdown), and page buttons.
 * p: the object returned by usePagination. noun: what the rows are ("records", "leads").
 */
export function Pagination({ p, noun = 'records' }) {
  return (
    <div className="pager">
      <span className="pager-info">Showing <b className="num">{num(p.from)}–{num(p.to)}</b> of <b className="num">{num(p.total)}</b> {noun}</span>
      <div className="seg seg-sm" role="group" aria-label="Rows per page">
        {PAGE_SIZES.map(s => <button key={s} type="button" className={s === p.size ? 'on' : ''} aria-pressed={s === p.size} onClick={() => p.setSize(s)}>{s}</button>)}
      </div>
      <nav className="pager-pages" aria-label="Pagination">
        <button type="button" className="pg" disabled={p.page === 0} onClick={() => p.setPage(p.page - 1)}><ChevronLeft size={15} /><span className="only-d">Previous</span></button>
        {pageList(p.page, p.pages).map(x => (typeof x === 'string'
          ? <span key={x} className="pg-gap" aria-hidden="true">…</span>
          : <button key={x} type="button" className={`pg num ${x === p.page ? 'on' : ''}`} aria-current={x === p.page ? 'page' : undefined} aria-label={`Page ${x + 1}`} onClick={() => p.setPage(x)}>{x + 1}</button>))}
        <button type="button" className="pg" disabled={p.page >= p.pages - 1} onClick={() => p.setPage(p.page + 1)}><span className="only-d">Next</span><ChevronRight size={15} /></button>
      </nav>
      <span className="pager-info only-d">Page {num(p.page + 1)} of {num(p.pages)}</span>
    </div>
  );
}

/**
 * Adds pagination to an existing hand-written table without rewriting it:
 * <Paged rows={rows} noun="invoices">{page => <table>…{page.map(…)}…</table>}</Paged>
 * resetKey: filters or search that should send the user back to page 1.
 */
export function Paged({ rows, resetKey = '', noun = 'records', children }) {
  // Without an explicit key, a change in the visible set (count or first row, i.e. a new search or filter) resets to page 1.
  const auto = `${rows.length}:${rows[0]?.id ?? rows[0]?.key ?? ''}`;
  const p = usePagination(rows, { resetKey: [resetKey, auto] });
  return <>{children(p.pageRows)}<Pagination p={p} noun={noun} /></>;
}

const textOf = v => (v == null ? '' : typeof v === 'object' ? '' : String(v));

/**
 * Reusable data table with search, sorting, pagination and an empty state.
 *
 * columns: [{ key, label, render?(row), sortValue?(row), sortable?: true, className?, width?, search?(row) }]
 * rows: the full (already filtered) dataset. Search, sort and paging all run over every row, not just the visible page.
 * search: text to match. Each column's search(row) or sortValue(row) or row[key] is matched, plus searchText(row) if given.
 * resetKey: extra state (filters) that sends the table back to page 1.
 * onRowClick(row), rowClass(row), selection: { picked:Set, onChange(Set) } for checkboxes.
 */
export default function DataTable({
  columns, rows, rowKey = r => r.id, search = '', searchText, resetKey = '', initialSort = null,
  onRowClick, rowClass, selection, empty, noun = 'records', actions, mobile, className = '',
}) {
  const [sort, setSort] = useState(initialSort);
  const term = search.trim().toLowerCase();
  const valueOf = (c, r) => (c.sortValue ? c.sortValue(r) : r[c.key]);

  const searched = useMemo(() => {
    if (!term) return rows;
    return rows.filter(r => {
      const parts = columns.map(c => textOf(c.search ? c.search(r) : valueOf(c, r)));
      if (searchText) parts.push(searchText(r));
      return parts.join(' ').toLowerCase().includes(term);
    });
    // valueOf only reads columns.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, term, columns, searchText]);

  const sorted = useMemo(() => {
    if (!sort) return searched;
    const col = columns.find(c => c.key === sort.key);
    if (!col) return searched;
    const m = sort.dir === 'asc' ? 1 : -1;
    return [...searched].sort((a, b) => {
      const x = valueOf(col, a);
      const y = valueOf(col, b);
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * m;
      return String(x ?? '').localeCompare(String(y ?? ''), 'en', { numeric: true }) * m;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searched, sort, columns]);

  const p = usePagination(sorted, { resetKey: [term, resetKey, sort] });
  const ids = p.pageRows.map(rowKey);
  const allOn = selection && ids.length > 0 && ids.every(id => selection.picked.has(id));
  const flip = id => { const n = new Set(selection.picked); if (!n.delete(id)) n.add(id); selection.onChange(n); };
  const flipPage = () => { const n = new Set(selection.picked); ids.forEach(id => (allOn ? n.delete(id) : n.add(id))); selection.onChange(n); };
  const toggleSort = k => setSort(s => (s?.key === k ? (s.dir === 'desc' ? { key: k, dir: 'asc' } : null) : { key: k, dir: 'desc' }));

  if (!sorted.length) {
    return empty ?? (
      <div className="empty"><span className="empty-ic"><Inbox size={22} /></span><h3>{term ? 'No matching records' : 'Nothing here yet'}</h3><p>{term ? `Nothing matches “${search.trim()}”.` : 'Records will appear here.'}</p></div>
    );
  }

  return (
    <>
      <div className={`tbl-wrap ${mobile ? 'only-d' : ''}`}>
        <table className={`tbl ${className}`}>
          <thead><tr>
            {selection ? <th style={{ width: 44 }}><input type="checkbox" aria-label="Select this page" checked={allOn} onChange={flipPage} /></th> : null}
            {columns.map(c => {
              const on = sort?.key === c.key;
              const canSort = c.sortable !== false && !c.action;
              return (
                <th key={c.key} className={c.className} style={c.width ? { width: c.width } : undefined} aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {canSort ? <button type="button" className={`th-sort ${on ? 'on' : ''}`} onClick={() => toggleSort(c.key)}>{c.label}{on ? (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="faint" />}</button> : c.label}
                </th>
              );
            })}
            {actions ? <th className="r" aria-label="Actions" /> : null}
          </tr></thead>
          <tbody>
            {p.pageRows.map(r => {
              const id = rowKey(r);
              return (
                <tr key={id} className={`${onRowClick ? 'click' : ''} ${selection?.picked.has(id) ? 'sel' : ''} ${rowClass ? rowClass(r) : ''}`} onClick={onRowClick ? () => onRowClick(r) : undefined}>
                  {selection ? <td onClick={e => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={selection.picked.has(id)} onChange={() => flip(id)} /></td> : null}
                  {columns.map(c => <td key={c.key} className={c.className} title={typeof c.render === 'function' ? undefined : textOf(r[c.key])}>{c.render ? c.render(r) : textOf(r[c.key]) || '—'}</td>)}
                  {actions ? <td className="r" style={{ overflow: 'visible', padding: '4px 14px' }} onClick={e => e.stopPropagation()}>{actions(r)}</td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {mobile ? <div className="only-m">{p.pageRows.map(r => <div key={rowKey(r)}>{mobile(r)}</div>)}</div> : null}
      <Pagination p={p} noun={noun} />
    </>
  );
}
