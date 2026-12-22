import { content } from '../content/load';
import * as B from '../engine/balance';
import { unreadPosts } from '../engine/step';
import type { Post, SaveV1 } from '../engine/types';
import { Screen } from '../ui/Screen';
import { useGame } from '../store';

const KIND = { official: 'Official', fan: 'Fan', trans: 'Updates', friend: 'Friend' };

export function Posts({ posts }: { posts: Post[] }) {
  return (
    <ul className="posts">
      {posts.map((p) => (
        <li key={p.id} className="card">
          <div className="meta">
            <b>{p.account}</b>
            <span className="tag">{KIND[p.kind]}</span>
          </div>
          <p>{p.text.en}</p>
          {p.likes !== undefined && <div className="meta">♥ {p.likes.toLocaleString('en-US')}</div>}
        </li>
      ))}
    </ul>
  );
}

export function News({ save }: { save: SaveV1 }) {
  const dispatch = useGame((s) => s.dispatch);
  const posts = unreadPosts(save, content);
  return (
    <Screen
      name="news"
      actions={
        <button className="primary" onClick={() => dispatch({ type: 'continue' })}>
          {save.at.week === B.CONCERT_WEEK ? 'Open the chat' : 'Plan the week'}
        </button>
      }
    >
      <h2>New on your timeline</h2>
      {posts.length ? <Posts posts={posts} /> : <p className="muted">Nothing new.</p>}
    </Screen>
  );
}
