// Shared by the React explorer and regression tests; no browser globals.
export function readNoteFilters(search, categories) {
  const params = new URLSearchParams(search);
  const category = params.get('cat') || '全部';
  return {
    query: params.get('q') || '',
    category: categories.includes(category) ? category : '全部'
  };
}

export function filterNotes(items, { query = '', category = '全部' }) {
  const needle = query.trim().toLocaleLowerCase();
  return items.filter(item =>
    (category === '全部' || item.category === category) &&
    (!needle || item.search.toLocaleLowerCase().includes(needle))
  );
}

export function noteFilterUrl(href, { query, category }) {
  const url = new URL(href);
  const value = query.trim();
  if (value) url.searchParams.set('q', value);
  else url.searchParams.delete('q');
  if (category && category !== '全部') url.searchParams.set('cat', category);
  else url.searchParams.delete('cat');
  return url.pathname + url.search + url.hash;
}
