import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Icon } from "../components/Icons";
import type { BibleIndex, BookMeta } from "../lib/bible";
import type { Store } from "../lib/storage";
import { t, type Lang } from "../lib/i18n";

type Props = {
  index: BibleIndex | null;
  store: Store;
  onRead: (slug: string, bookName: string, chapter: number) => void;
};

export function Library({ index, store, onRead }: Props) {
  const lang = (store.settings.language ?? "en") as Lang;
  const [query, setQuery] = useState("");
  const [testament, setTestament] = useState<"old" | "new">("old");
  const [open, setOpen] = useState<BookMeta | null>(null);

  const books = useMemo(() => {
    const all = index?.books ?? [];
    const q = query.trim().toLowerCase();
    if (q) return all.filter((b) => b.name.toLowerCase().includes(q));
    return all.filter((b) => b.testament === testament);
  }, [index, query, testament]);

  if (open) {
    return (
      <>
        <div className="navrow">
          <button className="back" onClick={() => setOpen(null)}>
            <Icon name="chevronLeft" size={20} color="var(--primary)" />
            {t(lang, "library.back")}
          </button>
          <span className="caption">{open.chapters} {t(lang, "library.chapters")}</span>
        </div>
        <div className="scroll">
          <h1 className="h2" style={{ margin: "6px 0 18px" }}>
            {open.name}
          </h1>
          <div className="chapter-grid">
            {Array.from({ length: open.chapters }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                data-current={
                  store.progress?.book === open.slug && store.progress.chapter === n
                }
                onClick={() => onRead(open.slug, open.name, n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="navrow">
        <span className="caption">{store.settings.language === "sw" ? t(lang, "library.versionSw") : t(lang, "library.version")}</span>
        <button className="icon-btn" aria-label="More">
          <Icon name="more" size={19} />
        </button>
      </div>

      <div className="scroll">
        <h1 className="h1" style={{ margin: "4px 0 16px" }}>
          {t(lang, "library.title")}
        </h1>

        <label className="search">
          <Icon name="search" size={18} color="var(--muted)" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(lang, "library.search")}
            aria-label={t(lang, "library.search")}
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label={t(lang, "library.clear")}>
              <Icon name="x" size={16} color="var(--muted)" />
            </button>
          )}
        </label>

        {!query && (
          <div className="segment" style={{ marginTop: 12 }}>
            <button data-on={testament === "old"} onClick={() => setTestament("old")}>
              {t(lang, "library.oldTestament")}
            </button>
            <button data-on={testament === "new"} onClick={() => setTestament("new")}>
              {t(lang, "library.newTestament")}
            </button>
          </div>
        )}

        {store.progress && !query && (
          <>
            <p className="caption section-label">{t(lang, "library.recentlyRead")}</p>
            <button
              className="row"
              style={{ paddingTop: 4 }}
              onClick={() =>
                onRead(
                  store.progress!.book,
                  store.progress!.bookName,
                  store.progress!.chapter,
                )
              }
            >
              <span>
                {store.progress.bookName} {store.progress.chapter}
              </span>
              <span className="value">
                {t(lang, "library.verse", { n: store.progress.verse })}
                <Icon name="chevronRight" size={16} color="var(--muted)" />
              </span>
            </button>
          </>
        )}

        <p className="caption section-label">
          {query ? t(lang, "library.results", { n: books.length }) : t(lang, "library.books")}
        </p>

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={query + testament}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="list"
          >
            {books.map((book) => (
              <button key={book.slug} className="row" onClick={() => setOpen(book)}>
                <span style={{ fontFamily: "var(--display)", fontSize: 17 }}>
                  {book.name}
                </span>
                <span className="row-between" style={{ gap: 8 }}>
                  <span className="value">{book.chapters} {t(lang, "library.chapters")}</span>
                  <Icon name="chevronRight" size={16} color="var(--muted)" />
                </span>
              </button>
            ))}
            {books.length === 0 && (
              <p className="empty">{t(lang, "library.noMatch", { q: query })}</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}
