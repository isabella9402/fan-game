// The phone in her hand: the timeline and the messages.
import { useEffect, useState } from 'react';
import { STAGE3 as game } from '../content/stage';
import { chatState, postVisible, pullOf } from '../engine/stage';
import { speakerName } from '../engine/stage-view';
import { useText } from '../game/text';

export function unreadOf(save: Parameters<typeof postVisible>[0]) {
  const { posts, chats } = game.pack.phone;
  return {
    feed: posts.some((p) => !save.seen.includes(p.id) && postVisible(save, game, p.id)),
    chat: chats.some((c) => !save.seen.includes(c.id) && !!chatState(save, game, c.id)),
  };
}

export function Phone({ close }: { close: () => void }) {
  const { lang, save, ui, rich, dispatch } = useText();
  const unread = unreadOf(save);
  const posts = game.pack.phone.posts.filter((p) => postVisible(save, game, p.id));
  const waitingPost = posts.some((p) => p.account === 'me' && !save.seen.includes(p.id));
  const [tab, setTab] = useState<'feed' | 'chat'>(() => (!waitingPost && unread.chat ? 'chat' : 'feed'));
  const chats = game.pack.phone.chats.flatMap((c) => chatState(save, game, c.id) ?? []);

  // Reading is opening the tab.
  useEffect(() => {
    if (tab === 'feed') for (const p of posts) dispatch({ type: 'phone/seen', id: p.id });
    else for (const c of chats) dispatch({ type: 'phone/seen', id: c.chat.id });
  }, [tab, posts.length, chats.length]);

  const me = `@${save.player.name}`;
  return (
    <div className="sheet full phonewrap" data-screen="phone" data-tab={tab}>
      <div className="phone">
        <nav>
          {(['feed', 'chat'] as const).map((name) => (
            <button key={name} aria-pressed={tab === name} data-tab-button={name} onClick={() => setTab(name)}>
              {ui(`ui.${name}`)}
              {unread[name] && tab !== name && <i className="dot" />}
            </button>
          ))}
        </nav>
        <div className="scroll body">
          {tab === 'feed' &&
            // Her own post first: it is the one with something to do.
            [...posts].sort((a, b) => Number(b.account === 'me') - Number(a.account === 'me')).map((post) => {
              const mine = post.account === 'me';
              const sent = save.seen.includes(post.id);
              const text = post.textPob && pullOf(save) === 'bias' ? post.textPob : post.text;
              return (
                <article key={post.id} className={mine ? 'mine' : ''} data-post={post.id}>
                  <b>{mine ? me : post.account}</b>
                  <p>{rich(text)}</p>
                  {mine && !sent && post.button && (
                    <button className="wide primary" data-do="post" onClick={() => dispatch({ type: 'phone/post', id: post.id })}>
                      {rich(post.button)}
                    </button>
                  )}
                  {mine &&
                    sent &&
                    post.replies?.map((r, i) => (
                      <div key={i} className="answer">
                        <b>{r.account}</b>
                        <p>{rich(r.text)}</p>
                      </div>
                    ))}
                </article>
              );
            })}
          {tab === 'chat' && chats.length === 0 && <p className="empty">{ui('ui.chat')}</p>}
          {tab === 'chat' &&
            chats.map(({ chat, messages, waiting }) => (
              <section key={chat.id}>
                <h3>{speakerName(save, game, chat.with)?.[lang]}</h3>
                {messages.map((m, i) => (
                  <p key={i} className={`bubbleline ${m.who === 'you' ? 'you' : 'them'}`}>
                    {rich(m.text)}
                  </p>
                ))}
                {waiting?.choices.map((c) => (
                  <button key={c.id} className="wide" onClick={() => dispatch({ type: 'phone/choose', chat: chat.id, line: waiting.id, choice: c.id })}>
                    {rich(c.text)}
                  </button>
                ))}
              </section>
            ))}
        </div>
        <button className="wide homebar" data-do="close" onClick={close}>
          {ui('ui.close')}
        </button>
      </div>
    </div>
  );
}
