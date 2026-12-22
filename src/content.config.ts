import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

// Same base fields as kenbrownsecurity.com, so posts move between the repos
// unchanged. The filename is the URL slug and is permanent once published.
const baseSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  heroImage: z.string().optional(),
});

// Trips: trip reports, many with a ```trip route-replay map (see CLAUDE.md).
const trips = defineCollection({
  loader: glob({ base: "./src/content/trips", pattern: "**/*.{md,mdx}" }),
  schema: baseSchema.extend({
    location: z.string(),
    country: z.string().optional(),
    coordinates: z.object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }).optional(),
    duration: z.string().optional(), // e.g., "5 days"
    highlights: z.array(z.string()).optional(),
  }),
});

// References: write-ups of study tools and links (Flourishing Flashcards).
const references = defineCollection({
  loader: glob({ base: "./src/content/references", pattern: "**/*.{md,mdx}" }),
  schema: baseSchema.extend({
    // Leave out when the post is the whole thing: no Link box or end button.
    referenceUrl: z.string().url().optional(),
    // Text of the large button at the end of the post (default "Open it").
    linkLabel: z.string().optional(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = { trips, references };
