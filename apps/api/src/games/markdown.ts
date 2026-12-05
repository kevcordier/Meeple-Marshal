import type { RuleSection } from '@meeple-marshal/shared';

export function slugify(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Splits a markdown file into sections, one per heading (#, ##, ###…). */
export function splitSections(chapter: string, markdown: string): RuleSection[] {
  const sections: RuleSection[] = [];
  const used = new Set<string>();
  let current: RuleSection | undefined;
  let inFence = false;

  const push = () => {
    if (!current) return;
    current.markdown = current.markdown.trim();
    sections.push(current);
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    const heading = !inFence && /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      push();
      const title = heading[2];
      let id = `${chapter}--${slugify(title)}`;
      for (let n = 2; used.has(id); n++) id = `${chapter}--${slugify(title)}-${n}`;
      used.add(id);
      current = { id, chapter, title, level: heading[1].length, markdown: '' };
    } else {
      // Text before the first heading: a section without its own title
      current ??= { id: `${chapter}--intro`, chapter, title: chapter, level: 1, markdown: '' };
      current.markdown += line + '\n';
    }
  }
  push();
  return sections;
}
