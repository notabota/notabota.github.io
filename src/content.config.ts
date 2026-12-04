import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const figureNames = [
  'dial',
  'veract',
  'traffix',
  's2s',
  'detect',
  'wildfire',
  'landslide',
  'telepath',
  'gts',
] as const;

export const kinds = ['research', 'system', 'early'] as const;

/* Files served from public/media; the path is checked against the folder at build time in the page. */
const publicMedia = (extension: string) => z.string().regex(new RegExp(`^/media/[a-z0-9-]+/[a-z0-9-]+\\.${extension}$`));
const caption = z.string().min(1);

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    year: z.string().min(1),
    kind: z.enum(kinds),
    role: z.string().min(1).optional(),
    team: z.array(z.string().min(1)).optional(),
    keywords: z.array(z.string().min(1)).min(1),
    stack: z.array(z.string().min(1)),
    figure: z.enum(figureNames),
    // a link goes to another site or to a PDF the site hosts in public/media
    links: z.array(z.object({ label: z.string().min(1), url: z.union([z.url(), publicMedia('pdf')]) })),
    note: z.string().min(1).optional(),
    underReview: z.boolean(),
    order: z.number(),
    media: z
      .array(
        z.discriminatedUnion('type', [
          // size is the figure's weight on the page: full spans the column, half sits beside another half
          z.object({ type: z.literal('image'), src: image(), alt: z.string().min(1), size: z.enum(['full', 'half']), caption }),
          z.object({
            type: z.literal('post'),
            platform: z.string().min(1),
            url: z.url(),
            published: z.coerce.date(),
            paragraphs: z.array(z.string().min(1)).min(1),
            // the photo mosaic has exactly seven places (grid areas a to g in global.css)
            images: z.array(z.object({ src: image(), alt: z.string().min(1) })).length(7),
            caption,
          }),
          z.object({
            type: z.literal('gallery'),
            images: z.array(z.object({ src: image(), alt: z.string().min(1) })).min(2).max(4),
            caption,
          }),
          z.object({ type: z.literal('video'), src: publicMedia('mp4'), poster: publicMedia('jpg'), alt: z.string().min(1), caption }),
          z
            .object({
              type: z.literal('table'),
              columns: z.array(z.string().min(1)).min(2),
              rows: z.array(z.array(z.string().min(1))).min(1),
              emphasis: z.number().int().nonnegative().optional(),
              caption,
            })
            .refine((t) => t.rows.every((row) => row.length === t.columns.length), 'every table row needs one cell per column')
            .refine((t) => t.emphasis === undefined || t.emphasis < t.rows.length, 'emphasis names a row that does not exist'),
          z.object({ type: z.literal('file'), href: publicMedia('pdf'), label: z.string().min(1), caption }),
          z.object({
            type: z.literal('slides'),
            pages: z.array(image()).min(2).max(80),
            deck: publicMedia('pdf'),
            alt: z.string().min(1),
            caption,
          }),
        ]),
      )
      .max(8),
  }),
});

export const collections = { projects };
