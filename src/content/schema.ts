// Shape of content/proto/*.json. Imported by tests only, so zod stays out of the build.
import { z } from 'zod';
import { ACTION_IDS } from '../engine/types';

const text = z.strictObject({ en: z.string().min(1), ko: z.string() });

const when = z.strictObject({
  did: z.enum(ACTION_IDS).optional(),
  'bond.c': z.string().regex(/^(>=|<=|==|=|>|<)\s*\d+$/).optional(),
  ticket: z.enum(['pending', 'won', 'lost']).optional(),
  path: z.enum(['concert', 'home']).optional(),
  tier: z.enum(['normal', 'near']).optional(),
});

const choice = z.strictObject({
  id: z.string().min(1),
  text,
  effect: z
    .strictObject({
      energy: z.int().optional(),
      money: z.int().optional(),
      'bond.c': z.int().nonnegative().optional(),
    })
    .optional(),
  reply: text.optional(),
});

const choices = z.array(choice).min(2).max(3);

export const eventSchema = z.strictObject({
  id: z.string().min(1),
  weeks: z.tuple([z.int().min(1), z.int().min(1)]),
  fixed: z.boolean(),
  when: when.optional(),
  tone: z.enum(['touching', 'funny', 'plain']),
  source: z.string().min(1),
  steps: z
    .array(z.union([z.strictObject({ id: z.string().min(1), text }), z.strictObject({ id: z.string().min(1), choices })]))
    .min(1),
});

export const postSchema = z.strictObject({
  id: z.string().min(1),
  week: z.int().min(1),
  account: z.string().min(1),
  kind: z.enum(['official', 'fan', 'trans', 'friend']),
  text,
  tags: z.array(z.string()).optional(),
  likes: z.int().nonnegative().optional(),
  when: when.optional(),
});

export const chatSchema = z.strictObject({
  id: z.string().min(1),
  week: z.int().min(1),
  room: z.enum(['group', 'dm.c']),
  when: when.optional(),
  messages: z.array(z.union([z.strictObject({ from: z.string().min(1), text }), z.strictObject({ choices })])).min(1),
});

export const contentSchema = z.strictObject({
  events: z.array(eventSchema),
  posts: z.array(postSchema),
  chats: z.array(chatSchema),
});
