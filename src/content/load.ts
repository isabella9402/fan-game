// Prototype content is small, so it is bundled. The real game will fetch packs (tech.md).
import type { Content } from '../engine/types';

const files = import.meta.glob('../../content/proto/*.json', { eager: true, import: 'default' });
const list = (name: string) => (files[`../../content/proto/${name}.json`] ?? []) as never[];

export const content: Content = {
  events: list('events'),
  posts: list('posts'),
  chats: list('chats'),
};
