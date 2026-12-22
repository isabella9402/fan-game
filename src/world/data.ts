// The files the walk test is made of. Bundled: they are a few kilobytes.
import street from '../../content/areas/town.street.json';
import cast from '../../content/walk/cast.json';
import type { AreaData, BubbleLine, CastData } from './types';

// The writer's file may not be there yet.
const bubbles = import.meta.glob('../../content/walk/bubbles.json', { eager: true, import: 'default' });

export const STREET = street as unknown as AreaData;
export const CAST = cast as unknown as CastData;
export const BUBBLES = (Object.values(bubbles)[0] ?? []) as BubbleLine[];
