import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import newsJson from '../data/aiNews.json';
import type { NewsData } from '../types';
import { LIFECYCLE_LABELS, deprecationNotices, fmtDate, replacementFor } from '../utils/modelLifecycle';

const news: NewsData = newsJson;
const PAGE = 24;
const NOTICES = deprecationNotices();
const TOP_DEPRECATIONS = 5;
// Collapsed view: the soonest deprecations plus anything retired in the last 14 days.
const COLLAPSED = [
  ...NOTICES.filter((n) => n.status === 'deprecated').slice(0, TOP_DEPRECATIONS),
  ...NOTICES.filter((n) => n.status === 'retired' && n.recent),
];

const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export default function AiNewsSection() {
  const [outlet, setOutlet] = useState('all');
  const [shown, setShown] = useState(PAGE);
  const [allNotices, setAllNotices] = useState(false);

  const articles = useMemo(
    () => (outlet === 'all' ? news.articles : news.articles.filter((a) => a.domain === outlet)),
    [outlet],
  );

  const pick = (domain: string) => { setOutlet(domain); setShown(PAGE); };

  return (
    <section className="section" id="ai-news">
      <motion.div
        className="section-header"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
      >
        <span className="section-badge">In the News</span>
        <h2>AI in the News</h2>
        <p>
          AI headlines from the past 30 days at AP News, CNN, Fox News, Bloomberg, The Verge and Gizmodo,
          refreshed every two days. Each headline links to the original story.
        </p>
      </motion.div>

      {news.summary?.text && (
        <aside className="news-summary" aria-labelledby="news-summary-title">
          <h3 id="news-summary-title">Recent AI news, summarized</h3>
          {news.summary.text.split(/\n+/).map((para, i) => <p key={i}>{para}</p>)}
          {news.summary.sources.length > 0 && (
            <p className="news-summary-sources">
              Sources:{' '}
              {news.summary.sources.map((src, i) => (
                <span key={src.url}>
                  {i > 0 && ' · '}
                  <a href={src.url} target="_blank" rel="noopener noreferrer">{src.outlet}</a>
                </span>
              ))}
            </p>
          )}
          <p className="news-summary-note">
            Summary written by Tavily from the last two weeks of coverage, generated {fmtDay(news.summary.generatedAt)}. Check the linked stories for details.
          </p>
        </aside>
      )}

      {NOTICES.length > 0 && (
        <aside className="news-deprecations" aria-labelledby="news-deprecations-title">
          <h3 id="news-deprecations-title">Model deprecation notices</h3>
          <ul>
            {(allNotices ? NOTICES : COLLAPSED).map(({ model: m, status }) => {
              const lc = m.lifecycle!;
              const repl = replacementFor(m);
              return (
                <li key={m.id}>
                  <span className={`dep-status dep-${status}`}>{LIFECYCLE_LABELS[status]}</span>
                  <span className="dep-name">{m.name}</span>
                  <span className="dep-meta">
                    {m.provider}
                    {lc.retiresOn && ` · ${status === 'retired' ? 'retired' : 'retires'} ${fmtDate(lc.retiresOn)}`}
                    {repl && ` · use ${repl.name}`}
                  </span>
                  <a href={lc.source} target="_blank" rel="noopener noreferrer">Notice</a>
                </li>
              );
            })}
          </ul>
          {NOTICES.length > COLLAPSED.length && (
            <button className="news-more" aria-expanded={allNotices} onClick={() => setAllNotices((v) => !v)}>
              {allNotices ? 'Show fewer' : `Show all (${NOTICES.length - COLLAPSED.length} more)`}
            </button>
          )}
          <p className="news-summary-note">From each provider's official deprecation page, checked weekly.</p>
        </aside>
      )}

      <div className="filter-bar" role="group" aria-label="Filter by outlet">
        <button className={`filter-chip ${outlet === 'all' ? 'active' : ''}`} aria-pressed={outlet === 'all'} onClick={() => pick('all')}>
          All outlets ({news.articles.length})
        </button>
        {news.outlets.map((o) => (
          <button
            key={o.domain}
            className={`filter-chip ${outlet === o.domain ? 'active' : ''}`}
            aria-pressed={outlet === o.domain}
            onClick={() => pick(o.domain)}
            disabled={o.count === 0}
            title={o.error ? 'Not available in the last update' : undefined}
          >
            {o.name} ({o.count})
          </button>
        ))}
      </div>

      <p className="filter-count">
        {news.updatedAt
          ? <>Updated {fmtDay(news.updatedAt)} · stories from {fmtDay(news.from!)} to {fmtDay(news.to!)}</>
          : 'Headlines appear after the first update runs.'}
      </p>

      {articles.length > 0 && (
        <ol className="news-list">
          {articles.slice(0, shown).map((a) => (
            <li key={a.url} className="news-item">
              <div className="news-meta">
                <span className="news-outlet">{a.outlet}</span>
                <time dateTime={a.publishedAt}>{fmtDay(a.publishedAt)}</time>
              </div>
              <a className="news-title" href={a.url} target="_blank" rel="noopener noreferrer">
                {a.title}
              </a>
              {a.description && <p className="news-desc">{a.description}</p>}
            </li>
          ))}
        </ol>
      )}

      {shown < articles.length && (
        <button className="news-more" onClick={() => setShown((n) => n + PAGE)}>
          Show more ({articles.length - shown} left)
        </button>
      )}

      <p className="news-credit">
        Headlines via <a href="https://tavily.com" target="_blank" rel="noopener noreferrer">Tavily</a>.
        Stories belong to their publishers.
      </p>
    </section>
  );
}
