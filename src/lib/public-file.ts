import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/* A media path served from public/ fails the build when the file is missing; the build runs from the project root. */
export const publicFile = (path: string) => {
  if (!existsSync(resolve('public', `.${path}`))) {
    throw new Error(`Project media points at ${path}, which is not in public/`);
  }
  return path;
};

/* Chrome's PDF viewer stores the zoom it applies (fitting a large page shrinks it) for the whole site, so every
   page of the site would shrink with it; opening at 100% leaves the site's zoom unchanged. */
export const pdfLink = (path: string) => `${publicFile(path)}#zoom=100`;
