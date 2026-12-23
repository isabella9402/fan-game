// Shape and cross-references of the stage files. Imported by tests only, so zod stays out of the build.
import { z } from 'zod';
import { NAME_MAX } from '../engine/balance';
import {
  CARD_IDS, ITEMS, MEMBERS, PEOPLE, SPEAKERS, TRADERS,
  type Pack, type Scene,
} from '../engine/content';
import { PARTICLES, parts, TOKEN, VARS, type Lang, type Text } from '../engine/text';
import type { AreaData } from '../world/types';

const MAX = { en: 90, ko: 45 };
const BRITISH = /\b(colou?rful|colour|favourite|humour|neighbour|cancelled|queueing|realise|organise|apologise|centre|theatre|grey|programme|mum|cosy|travelled)s?\b/i;

const id = z.string().regex(/^[a-z0-9.-]+$/);
const said = z.string().trim().min(1);
const text = z.strictObject({ en: said, ko: said });
const when = z.record(
  z.string().regex(/^(quest\.[a-z0-9.-]+|item\.[a-z0-9.-]+|flag\.[a-z0-9.-]+|bias|pull|result|money)$/),
  z.string().min(1),
);
const WHEN_VALUE: Record<string, RegExp> = {
  quest: /^(todo|active|done)$/,
  item: /^(>=|<)\d+$/,
  flag: /^(>=|<)\d+$/,
  money: /^(>=|<)\d+$/,
  bias: new RegExp(`^(${MEMBERS.join('|')})$`),
  pull: /^(bias|other)$/,
  result: /^(won|missed)$/,
};
const effect = z.record(
  z.string().regex(/^(money|memory|bond\.(jo|tess|leti)|item\.[a-z0-9.-]+|flag\.[a-z0-9.-]+|quest\.[a-z0-9.-]+)$/),
  z.union([z.int(), id]),
);

const line = z.strictObject({ id, who: z.enum(SPEAKERS), text, when: when.optional() });
const choiceLine = z.strictObject({
  id,
  choices: z
    .array(z.strictObject({ id, text, when: when.optional(), effect: effect.optional(), reply: z.array(line).max(4).optional() }))
    .min(2)
    .max(3),
});
const anyLine = z.union([line, choiceLine]);

export const scenesSchema = z.array(
  z.strictObject({ id, tone: z.enum(['touching', 'funny', 'plain']), source: said, lines: z.array(anyLine).min(1) }),
);

const coins = z.int().nonnegative();
const step = z.strictObject({
  id,
  do: z.enum(['go', 'talk', 'use', 'carry', 'phone']),
  target: id,
  item: id.optional(),
  scene: id.optional(),
  after: id.optional(),
  cost: z.int().positive().optional(),
  short: id.optional(),
  give: z.record(id, z.int().positive()).optional(),
  open: z.enum(['album', 'swap']).optional(),
});

export const stageSchema = z.strictObject({
  id,
  status: z.enum(['draft', 'released']),
  title: text,
  coins,
  start: z.tuple([id, id]),
  members: z.array(z.strictObject({ id: z.enum(MEMBERS), name: text, pick: id, pull: id, hit: id })).length(MEMBERS.length),
  items: z.array(z.strictObject({ id: z.enum(ITEMS), name: text })),
  intro: z.strictObject({ askName: id, named: id, askBias: id, wake: id }),
  cast: z.array(
    z.strictObject({
      who: z.enum(PEOPLE),
      area: id,
      spot: id.optional(),
      route: id.optional(),
      from: id.optional(),
      facing: z.enum(['up', 'down', 'left', 'right']).optional(),
      when: when.optional(),
      talk: id.optional(),
    }),
  ),
  crowd: z.array(z.strictObject({ area: id, route: id, count: z.int().positive() })),
  things: z.array(z.strictObject({ id, name: text, scene: id, when: when.optional() })),
  enter: z.array(z.strictObject({ area: id, scene: id, when: when.optional() })),
  quests: z
    .array(
      z.strictObject({
        id,
        kind: z.enum(['main', 'side']),
        title: text,
        titlePob: text.optional(),
        source: said,
        offer: id.optional(),
        reward: z.strictObject({ money: coins }).optional(),
        steps: z.array(step).min(1),
      }),
    )
    .min(1),
  album: z.strictObject({ same: id, hit: id }),
  challenge: z.strictObject({
    id,
    kind: z.literal('swap'),
    swaps: z.int().positive(),
    intro: id,
    introPob: id,
    confirm: id,
    won: id,
    missed: id,
    leave: id.optional(),
    traders: z.array(z.strictObject({ who: z.enum(TRADERS), talk: id })).length(TRADERS.length),
  }),
  clear: z.strictObject({ won: text, wonPob: text.optional(), missed: text, next: text }),
  opens: z.array(id),
});

export const phoneSchema = z.strictObject({
  posts: z.array(
    z.strictObject({
      id,
      kind: z.enum(['trade', 'feed']),
      account: z.string().regex(/^(me|@[a-z0-9_.]+)$/),
      text,
      textPob: text.optional(),
      button: text.optional(),
      replies: z.array(z.strictObject({ account: z.string().regex(/^@[a-z0-9_.]+$/), text })).optional(),
      when: when.optional(),
    }),
  ),
  chats: z.array(z.strictObject({ id, with: z.enum(PEOPLE), when: when.optional(), messages: z.array(anyLine).min(1) })),
});

export const uiSchema = z.record(z.string().regex(/^(ui|name)\.[a-z0-9.-]+$/), text);
export const termsSchema = z.record(id, z.strictObject({ word: text, def: text }));

/** Everything wrong with a stage's files, one sentence each; empty when they are good. */
export function problems(pack: Pack, areas: readonly AreaData[]): string[] {
  const out: string[] = [];
  const shapes = { stage: stageSchema, scenes: scenesSchema, phone: phoneSchema, ui: uiSchema, terms: termsSchema };
  for (const [file, shape] of Object.entries(shapes)) {
    for (const issue of shape.safeParse(pack[file as keyof Pack]).error?.issues ?? []) {
      out.push(`${file}.json ${issue.path.join('.')}: ${issue.message}`);
    }
  }
  // References make no sense until the shapes are right.
  if (out.length) return out;
  const { stage, scenes, phone, ui, terms } = pack;

  const unique = (what: string, ids: string[]) =>
    ids.forEach((x, i) => ids.indexOf(x) !== i && out.push(`${what}: id ${x} is used twice`));
  unique('scenes', scenes.map((s) => s.id));
  unique('posts', phone.posts.map((p) => p.id));
  unique('chats', phone.chats.map((c) => c.id));
  unique('quests', stage.quests.map((q) => q.id));
  unique('members', stage.members.map((m) => m.id));
  unique('traders', stage.challenge.traders.map((t) => t.who));

  const byId = new Map(scenes.map((s) => [s.id, s]));
  const scene = (where: string, ref: string | undefined) => {
    if (ref !== undefined && !byId.has(ref)) out.push(`${where}: no scene ${ref}`);
    return ref === undefined ? undefined : byId.get(ref);
  };
  const area = new Map(areas.map((a) => [a.id, a]));
  const things = new Set(areas.flatMap((a) => a.props.map((p) => p.id)));
  const posts = new Set(phone.posts.map((p) => p.id));
  const questKeys = new Set(stage.quests.map((q) => `quest.${q.id.slice(stage.id.length + 1)}`));
  const itemIds = new Set<string>([...ITEMS, ...CARD_IDS]);

  const spot = (where: string, areaId: string, name: string | undefined) => {
    if (name !== undefined && !area.get(areaId)?.spots[name]) out.push(`${where}: no spot ${name} in ${areaId}`);
  };
  spot('stage.start', stage.start[0], stage.start[1]);
  for (const [i, c] of stage.cast.entries()) {
    const where = `cast ${i} (${c.who})`;
    if (!area.has(c.area)) out.push(`${where}: no area ${c.area}`);
    if ((c.spot === undefined) === (c.route === undefined)) out.push(`${where}: needs a spot or a route, not both`);
    spot(where, c.area, c.spot);
    spot(where, c.area, c.from);
    if (c.route !== undefined && !area.get(c.area)?.routes[c.route]) out.push(`${where}: no route ${c.route}`);
    scene(where, c.talk);
  }
  for (const c of stage.crowd) {
    if (!area.get(c.area)?.routes[c.route]) out.push(`crowd: no route ${c.route} in ${c.area}`);
  }
  for (const t of stage.things) {
    if (!things.has(t.id)) out.push(`things: no prop ${t.id} in any area`);
    scene(`things ${t.id}`, t.scene);
  }
  for (const e of stage.enter) {
    if (!area.has(e.area)) out.push(`enter: no area ${e.area}`);
    scene(`enter ${e.area}`, e.scene);
  }
  for (const ref of Object.values(stage.intro)) scene('intro', ref);
  for (const m of stage.members) {
    scene(`member ${m.id}`, m.pick);
    for (const ref of [m.pull, m.hit]) {
      const found = scene(`member ${m.id}`, ref);
      if (found && found.lines.length !== 3) out.push(`${ref}: needs 3 lines, one for each card`);
    }
  }
  scene('album', stage.album.same);
  scene('album', stage.album.hit);

  for (const quest of stage.quests) {
    if (!quest.id.startsWith(`${stage.id}.`)) out.push(`quest ${quest.id}: id must start with ${stage.id}.`);
    scene(quest.id, quest.offer);
    unique(quest.id, quest.steps.map((s) => s.id));
    for (const s of quest.steps) {
      const where = `${quest.id} step ${s.id}`;
      for (const ref of [s.scene, s.after, s.short]) scene(where, ref);
      const known = {
        go: () => area.has(s.target),
        talk: () => stage.cast.some((c) => c.who === s.target),
        use: () => things.has(s.target),
        carry: () => things.has(s.target) || stage.cast.some((c) => c.who === s.target),
        phone: () => posts.has(s.target),
      }[s.do]();
      if (!known) out.push(`${where}: nothing to ${s.do} called ${s.target}`);
      for (const item of [s.item, ...Object.keys(s.give ?? {})]) {
        if (item !== undefined && !itemIds.has(item)) out.push(`${where}: no item ${item}`);
      }
      if ((s.cost === undefined) !== (s.short === undefined)) out.push(`${where}: cost and short go together`);
      // A step taken by walking in would repeat its `short` scene for ever.
      if (s.cost !== undefined && s.do === 'go') out.push(`${where}: a go step cannot cost coins`);
    }
  }

  const challenge = stage.challenge;
  for (const key of ['intro', 'introPob', 'confirm', 'won', 'missed', 'leave'] as const) scene('challenge', challenge[key]);
  for (const t of challenge.traders) {
    const found = scene(t.who, t.talk);
    if (!found) continue;
    const ids = found.lines.map((l) => l.id);
    for (const need of ['sign', 'yes', 'no', 'bye']) if (!ids.includes(need)) out.push(`${t.talk}: no line ${need}`);
    const sign = found.lines.find((l) => l.id === 'sign');
    if (sign && 'text' in sign && !(sign.text.en.includes('{have}') && sign.text.en.includes('{want}'))) {
      out.push(`${t.talk}: the sign must show {have} and {want}`);
    }
  }

  // Conditions, effects and speakers, wherever they are.
  const conditions = (where: string, w: Record<string, string> | undefined) => {
    for (const [key, value] of Object.entries(w ?? {})) {
      const kind = key.split('.')[0]!;
      if (!WHEN_VALUE[kind]!.test(value)) out.push(`${where}: when ${key} cannot be "${value}"`);
      if (kind === 'quest' && !questKeys.has(key)) out.push(`${where}: no ${key}`);
      if (kind === 'item' && !itemIds.has(key.slice(5))) out.push(`${where}: no ${key}`);
    }
  };
  const speakers = new Set<string>(stage.cast.map((c) => c.who));
  const lines = (where: string, list: Scene['lines']) => {
    unique(where, list.map((l) => l.id));
    for (const l of list) {
      if ('who' in l) {
        speakers.add(l.who);
        conditions(where, l.when);
        continue;
      }
      unique(where, l.choices.map((c) => c.id));
      if (!l.choices.some((c) => !c.when && !(Number(c.effect?.money) < 0))) out.push(`${where}: one choice must always be open and free`);
      for (const c of l.choices) {
        conditions(where, c.when);
        for (const [key, value] of Object.entries(c.effect ?? {})) {
          const word = key === 'memory' || key.startsWith('quest.');
          if (word !== (typeof value === 'string')) out.push(`${where}: effect ${key} has the wrong kind of value`);
          if (key.startsWith('quest.') && (!questKeys.has(key) || value !== 'start')) out.push(`${where}: effect ${key} can only be "start" for a quest`);
          if (key.startsWith('item.') && !itemIds.has(key.slice(5))) out.push(`${where}: no ${key}`);
        }
        if (c.reply) lines(`${where} ${c.id}`, c.reply);
      }
    }
  };
  for (const s of scenes) {
    lines(s.id, s.lines);
    const most = s.tone === 'touching' ? 12 : 6;
    if (s.lines.length > most) out.push(`${s.id}: ${s.lines.length} boxes, at most ${most} for a ${s.tone} scene`);
  }
  for (const chat of phone.chats) {
    lines(chat.id, chat.messages);
    conditions(chat.id, chat.when);
  }
  for (const [where, list] of [['cast', stage.cast], ['things', stage.things], ['enter', stage.enter], ['posts', phone.posts]] as const) {
    for (const x of list) conditions(where, x.when);
  }
  for (const who of speakers) {
    if (who !== 'narr' && who !== 'you' && !ui[`name.${who}`]) out.push(`ui.json: no name.${who}`);
  }

  // Every {en, ko} pair in every file: variables, particles, terms, length, spelling.
  const worst: Record<Lang, Record<string, string>> = { en: {}, ko: {} };
  for (const lang of ['en', 'ko'] as const) {
    const names = stage.members.map((m) => m.name[lang]).sort((a, b) => b.length - a.length);
    worst[lang] = { name: 'x'.repeat(NAME_MAX), bias: names[0]!, price: '00', n: '00' };
    for (const card of ['have', 'want', 'give', 'get']) worst[lang][card] = names[0]!;
  }
  const visit = (where: string, value: unknown) => {
    if (typeof value !== 'object' || value === null) return;
    const pair = value as Partial<Text>;
    if (typeof pair.en === 'string' && typeof pair.ko === 'string') return check(where, pair as Text);
    for (const [key, v] of Object.entries(value)) {
      const name = typeof v === 'object' && v !== null && 'id' in v ? String((v as { id: unknown }).id) : key;
      visit(`${where} ${name}`, v);
    }
  };
  function check(where: string, pair: Text) {
    const used: Record<Lang, string> = { en: '', ko: '' };
    for (const lang of ['en', 'ko'] as const) {
      const found = [...pair[lang].matchAll(TOKEN)];
      used[lang] = [...new Set(found.flatMap((m) => (m[1] ? [m[1]] : [])))].sort().join();
      for (const [, name, particle, term] of found) {
        if (name && !(VARS as readonly string[]).includes(name)) out.push(`${where}: unknown {${name}}`);
        if (particle !== undefined && (lang === 'en' || !PARTICLES.includes(particle))) out.push(`${where}: particle "${particle}" is not allowed here`);
        if (term && !terms[term]) out.push(`${where}: no term ${term}`);
      }
      if (/[{}]|\[\[|\]\]/.test(pair[lang].replace(TOKEN, ''))) out.push(`${where}: broken markup in "${pair[lang]}"`);
      const shown = parts(pair[lang], worst[lang], (t) => terms[t]?.word[lang] ?? t).map((p) => p.text).join('');
      if (shown.length > MAX[lang] && !where.startsWith('terms')) out.push(`${where}: ${lang} is ${shown.length} characters, at most ${MAX[lang]}`);
    }
    if (used.en !== used.ko) out.push(`${where}: en has {${used.en}}, ko has {${used.ko}}`);
    if (/[\uac00-\ud7a3]/.test(pair.en)) out.push(`${where}: Korean in the English text`);
    if (BRITISH.test(pair.en)) out.push(`${where}: not US spelling in "${pair.en}"`);
  }
  for (const [file, value] of Object.entries(pack)) visit(file, value);
  return out;
}
