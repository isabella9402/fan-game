// Stage 3 as the game loads it. Bundled: a few tens of kilobytes.
import phone from '../../content/kpop/y1/s3/phone.json';
import scenes from '../../content/kpop/y1/s3/scenes.json';
import stage from '../../content/kpop/y1/s3/stage.json';
import terms from '../../content/terms.json';
import ui from '../../content/ui.json';
import room from '../../content/areas/home.room.json';
import shop from '../../content/areas/town.shop.json';
import street from '../../content/areas/town.street.json';
import type { Pack } from '../engine/content';
import { gameOf } from '../engine/stage';
import type { AreaData } from '../world/types';

export const STAGE3 = gameOf({ stage, scenes, phone, ui, terms } as unknown as Pack, [room, shop, street] as unknown as AreaData[]);
