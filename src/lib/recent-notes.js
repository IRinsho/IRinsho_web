import { notes, coverOf } from './notes.js';
import { photos } from './photos.js';
import { asset } from './url.js';
import { fmtSlash } from './format.js';

function plain(value) {
  return String(value || '')
    .replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/`([^`]*)`/g, '$1')
    .replace(/[#>*_|~]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function recentNotes(limit) {
  return notes.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
    .slice(0, limit).map((note, index) => {
      const summary = plain(note.summary) || plain(note.content);
      const fallbackCover = photos[index % Math.max(1, photos.length)]?.src;
      return {
        id: note.id,
        title: note.title,
        image: asset(coverOf(note.cover) || fallbackCover || `assets/holo/poster-fill-${index % 3}.svg`),
        href: asset(`notes/${note.id}/`),
        category: note.category || '未分类',
        date: note.date,
        dateLabel: fmtSlash(note.date),
        summary: summary.length > 110 ? summary.slice(0, 110) + '…' : summary
      };
    });
}
