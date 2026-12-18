import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    kind: z.enum(['personal', 'company']),
    order: z.number(),
    category: z.string(),
    stack: z.array(z.string()),
    summary: z.string(),
    featured: z.boolean().default(false),
    cover: z.string().optional(),
    images: z.array(z.string()).default([]),
    demoUrl: z.string().optional(),
    highlights: z.array(z.string()).default([]),
    abstract: z.boolean().default(false),
  }),
});

export const collections = { blog, projects };
