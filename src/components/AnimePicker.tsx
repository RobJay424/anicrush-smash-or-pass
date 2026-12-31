import { useMemo, useState } from 'react';
import {
  Check,
  Flame,
  Play,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AnimeSeries, CastDepth, GenderFilter } from '../types';
import { countDeckCharacters, filterCharacters } from '../utils/deck';

interface AnimePickerProps {
  allAnime: AnimeSeries[];
  selectedIds: number[];
  onChangeSelected: (ids: number[]) => void;
  castDepth: CastDepth;
  onChangeCastDepth: (depth: CastDepth) => void;
  genderFilter: GenderFilter;
  onChangeGenderFilter: (filter: GenderFilter) => void;
  adultsOnly: boolean;
  onChangeAdultsOnly: (val: boolean) => void;
  shuffle: boolean;
  onChangeShuffle: (val: boolean) => void;
  onStartGame: () => void;
}

const SHONEN_KEYS = new Set([
  'fullmetal-alchemist',
  'attack-on-titan',
  'hunter-x-hunter',
  'jujutsu-kaisen',
  'demon-slayer',
  'one-piece',
  'bleach',
  'chainsaw-man',
  'my-hero-academia',
  'black-clover',
  'haikyuu',
  'mob-psycho',
]);

export function AnimePicker({
  allAnime,
  selectedIds,
  onChangeSelected,
  castDepth,
  onChangeCastDepth,
  genderFilter,
  onChangeGenderFilter,
  adultsOnly,
  onChangeAdultsOnly,
  shuffle,
  onChangeShuffle,
  onStartGame,
}: AnimePickerProps) {
  const [query, setQuery] = useState('');

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredAnime = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allAnime;
    return allAnime.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.romajiTitle.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q)) ||
        `#${a.rank}`.includes(q)
    );
  }, [allAnime, query]);

  const totalCharsReady = useMemo(
    () =>
      countDeckCharacters(
        allAnime,
        selectedIds,
        castDepth,
        genderFilter,
        adultsOnly
      ),
    [allAnime, selectedIds, castDepth, genderFilter, adultsOnly]
  );

  const toggleAnime = (id: number) => {
    if (selectedSet.has(id)) {
      onChangeSelected(selectedIds.filter((x) => x !== id));
    } else {
      onChangeSelected([...selectedIds, id]);
    }
  };

  const selectTop10 = () => {
    onChangeSelected(allAnime.slice(0, 10).map((a) => a.id));
  };

  const selectShonen = () => {
    const ids = allAnime
      .filter((a) => SHONEN_KEYS.has(a.franchiseKey))
      .map((a) => a.id);
    onChangeSelected(ids);
  };

  const selectAll = () => {
    onChangeSelected(allAnime.map((a) => a.id));
  };

  const clearAll = () => {
    onChangeSelected([]);
  };

  return (
    <main className="picker-page">
      <section className="picker-hero">
        <div className="hero-badge">
          <Sparkles size={14} /> Top 50 Anime of All Time
        </div>
        <h1>
          Pick the Anime <span className="gradient-text">You Know</span>
        </h1>
        <p>
          Select the shows you&apos;ve watched so you only judge characters you
          actually recognize. Cards start with an{' '}
          <strong>official anime face portrait</strong>—and you can reveal more
          images anytime if you&apos;re undecided.
        </p>
      </section>

      <section className="picker-controls">
        <div className="controls-row">
          <div className="search-wrap">
            <Search size={17} className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search top 50 anime by title or genre (e.g. Jujutsu, Action)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="quick-actions">
            <button type="button" className="chip-btn" onClick={selectTop10}>
              <Star size={14} /> Top 10
            </button>
            <button type="button" className="chip-btn" onClick={selectShonen}>
              <Flame size={14} /> Shonen Hits
            </button>
            <button type="button" className="chip-btn" onClick={selectAll}>
              Select All (50)
            </button>
            {selectedIds.length > 0 && (
              <button type="button" className="chip-btn" onClick={clearAll}>
                <Trash2 size={14} /> Clear
              </button>
            )}
          </div>
        </div>

        <div className="controls-row">
          <div className="filter-group">
            <span className="filter-label">Cast</span>
            <div className="segmented" role="group" aria-label="Cast size">
              <button
                type="button"
                className={castDepth === 'main' ? 'active' : ''}
                onClick={() => onChangeCastDepth('main')}
              >
                Main Only
              </button>
              <button
                type="button"
                className={castDepth === 'popular' ? 'active' : ''}
                onClick={() => onChangeCastDepth('popular')}
              >
                Main + Fan Favs
              </button>
              <button
                type="button"
                className={castDepth === 'all' ? 'active' : ''}
                onClick={() => onChangeCastDepth('all')}
              >
                Full Top Cast
              </button>
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">Filters</span>
            <div className="segmented" role="group" aria-label="Gender filter">
              <button
                type="button"
                className={genderFilter === 'all' ? 'active' : ''}
                onClick={() => onChangeGenderFilter('all')}
              >
                All
              </button>
              <button
                type="button"
                className={genderFilter === 'Female' ? 'active' : ''}
                onClick={() => onChangeGenderFilter('Female')}
              >
                Female
              </button>
              <button
                type="button"
                className={genderFilter === 'Male' ? 'active' : ''}
                onClick={() => onChangeGenderFilter('Male')}
              >
                Male
              </button>
            </div>

            <button
              type="button"
              className={`chip-btn adult-toggle ${adultsOnly ? 'active' : ''}`}
              onClick={() => onChangeAdultsOnly(!adultsOnly)}
              aria-pressed={adultsOnly}
              title="Only include characters canonically confirmed to be 18 or older"
            >
              <ShieldCheck size={15} /> 18+ Only {adultsOnly ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              className={`chip-btn ${shuffle ? 'active' : ''}`}
              onClick={() => onChangeShuffle(!shuffle)}
              title="Shuffle characters across your selected anime"
            >
              <Shuffle size={14} /> {shuffle ? 'Shuffled' : 'In Order'}
            </button>
          </div>
        </div>
      </section>

      {filteredAnime.length === 0 ? (
        <div className="empty-state">
          <p>No anime in the Top 50 matched &ldquo;{query}&rdquo;.</p>
        </div>
      ) : (
        <section className="anime-grid" aria-label="Top 50 Anime">
          {filteredAnime.map((anime) => {
            const isSelected = selectedSet.has(anime.id);
            const matchingCount = filterCharacters(
              anime,
              castDepth,
              genderFilter,
              adultsOnly
            ).length;

            return (
              <button
                key={anime.id}
                type="button"
                className={`anime-card ${isSelected ? 'selected' : ''} ${
                  matchingCount === 0 ? 'empty-match' : ''
                }`}
                onClick={() => toggleAnime(anime.id)}
                aria-pressed={isSelected}
              >
                <div className="anime-poster-wrap">
                  <img
                    src={anime.poster}
                    alt={anime.title}
                    className="anime-poster"
                    loading="lazy"
                  />
                  <div className="anime-poster-gradient" />

                  <span
                    className={`rank-badge ${anime.rank <= 3 ? 'top3' : ''}`}
                  >
                    #{anime.rank}
                  </span>

                  <span className="select-indicator" aria-hidden="true">
                    <Check size={16} strokeWidth={3} />
                  </span>

                  <div className="anime-card-overlay-info">
                    <div className="anime-title">{anime.title}</div>
                    <div className="anime-meta-row">
                      <span className="score-pill">
                        <Star size={12} fill="currentColor" />
                        {anime.score?.toFixed(1) ?? '—'}
                      </span>
                      <span>
                        {matchingCount}{' '}
                        {adultsOnly
                          ? '18+'
                          : matchingCount === 1
                            ? 'char'
                            : 'chars'}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}

      <div className="sticky-dock">
        <div className="sticky-dock-inner">
          <div className="dock-stats">
            <div className="dock-count-badge">{selectedIds.length}</div>
            <div>
              <div className="dock-title">
                {selectedIds.length === 0
                  ? 'Tap any anime posters above to start'
                  : `${selectedIds.length} anime selected${adultsOnly ? ' (18+ Only)' : ''}`}
              </div>
              <div className="dock-sub">
                {totalCharsReady > 0
                  ? `${totalCharsReady} characters ready in your Smash or Pass deck`
                  : selectedIds.length > 0
                    ? 'No characters match your current filters — try selecting more anime or adjusting filters'
                    : 'Only characters from your picks will appear'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="start-btn"
            disabled={totalCharsReady === 0}
            onClick={onStartGame}
          >
            <Play size={18} fill="currentColor" />
            Start Playing ({totalCharsReady})
          </button>
        </div>
      </div>
    </main>
  );
}
