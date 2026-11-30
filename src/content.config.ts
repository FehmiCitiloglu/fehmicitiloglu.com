import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const bilingualText = z.object({
  en: z.string(),
  tr: z.string(),
});

const bilingualList = z.object({
  en: z.array(z.string()),
  tr: z.array(z.string()),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: bilingualText,
    summary: bilingualText,
    description: bilingualText,
    highlights: bilingualList,
    category: z.enum(['mobile-app', 'game', 'developer-tool', 'open-source', 'web']),
    platforms: z.array(z.string()),
    stack: z.array(z.string()),
    year: z.string(),
    status: z.enum(['live', 'active', 'open-source']),
    featured: z.boolean().default(false),
    order: z.number().default(99),
    icon: z.string().optional(),
    monogram: z.string().max(4).optional(),
    accent: z.string().default('#C4491D'),
    schemaType: z
      .enum(['MobileApplication', 'VideoGame', 'SoftwareApplication', 'SoftwareSourceCode'])
      .default('SoftwareApplication'),
    operatingSystem: z.string().optional(),
    applicationCategory: z.string().optional(),
    links: z.object({
      appStore: z.string().url().optional(),
      googlePlay: z.string().url().optional(),
      github: z.string().url().optional(),
      live: z.string().url().optional(),
      marketplace: z.string().url().optional(),
      privacy: z.string().url().optional(),
    }),
  }),
});

export const collections = { projects };
