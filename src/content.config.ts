import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    title_ar: z.string().optional(),
    description: z.string().optional(),
    description_ar: z.string().optional(),
    date: z.coerce.date().optional(),
    category: z.string().optional(),
    category_ar: z.string().optional(),
    cover: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    title_ar: z.string().optional(),
    summary: z.string().optional(),
    summary_ar: z.string().optional(),
    category: z.string().optional(),
    category_ar: z.string().optional(),
    year: z.number().optional(),
    tools: z.string().optional(),
    tools_ar: z.string().optional(),
    cover: z.string().optional(),
    github: z.string().url().optional(),
    featured: z.boolean().default(false),
  }),
});

export const collections = { blog, projects };
