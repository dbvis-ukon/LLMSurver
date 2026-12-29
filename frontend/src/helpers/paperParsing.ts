

import * as Types from "Types";

import { Cite } from '@citation-js/core';
import '@citation-js/plugin-bibtex';
import '@citation-js/plugin-csl';
import '@citation-js/plugin-doi';

import { storePapersInDB } from "./db";


/** Format the author list of citation-js as "First Last, First2 Last2" */
function formatAuthorsFromCite(authors: any[]): string {
  if (!Array.isArray(authors) || authors.length === 0) return 'No authors available';
  const names = authors.map(a => {
    // Particles are parts like "van der", organizations only have a literal name
    const parts = [a.given, a['dropping-particle'], a['non-dropping-particle'], a.family, a.suffix];
    return parts.map(p => (p || '').trim()).filter(Boolean).join(' ') || (a.literal || '').trim();
  }).filter(Boolean);
  return names.length ? names.join(', ') : 'No authors available';
}

export async function parseCiteToPapers(cite: Cite): Promise<Types.PaperDB[]> {
  const data = cite.data || [];
  const entries: Types.PaperDB[] = data.map((item: any) => {

    const entry: Types.PaperDB = {
      document_title: item.title || '',
      year: (item.issued?.['date-parts']?.[0]?.[0] || item.year || '') + '',
      abstract: item.abstract || '',
      doi: item.DOI || item.doi || '',
      authors: formatAuthorsFromCite(item.author),
      //bibtex: JSON.stringify(item)
    };
    return entry;
  });
  return entries;
}

/** Try to obtain metadata for a DOI using citation-js */
export async function fetchFromDOIOrBibtex(doi: string): Promise<Cite> {
  const cleaned = doi.trim().replace(/^https?:\/\//i, '').replace(/^doi\.org\//i, '');
  // 1) citation-js with plugin-doi (returns internal data)
  try {
    const c = await Cite.async(cleaned); // either use doi resolve or bibtex directly
    return c;
  } catch {}
  throw new Error('Unable to resolve DOI metadata');
}


export async function insertPapersFromDOIOrBibtex(doi: string): Promise<number[]> {
  const cite = await fetchFromDOIOrBibtex(doi);
  const papers = await parseCiteToPapers(cite);
  return storePapersInDB(papers);
}
