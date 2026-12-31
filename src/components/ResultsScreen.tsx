import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  Images,
  ListFilter,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { AppMode, DeckCard, Decision, JudgmentEntry } from '../types';
import { fetchExtraCharacterImages } from '../services/characterImages';
import { formatDexNumber } from '../utils/pokemon';

interface ResultsScreenProps {
  mode: AppMode;
  history: JudgmentEntry[];
  onFlipDecision: (cardId: string) => void;
  onPlayAgain: () => void;
  onBackToPicker: () => void;
}

function getPersona(smashRate: number, total: number, mode: AppMode): string {
  if (total === 0) return 'Fresh Start';
  if (mode === 'pokemon') {
    if (smashRate >= 75) return 'Pokémon Master of Love';
    if (smashRate >= 50) return 'Certified Poké-Fan';
    if (smashRate >= 25) return 'Selective Trainer';
    if (smashRate >= 10) return 'Elite Four Standards';
    return 'Strict Professor Oak';
  }
  if (smashRate >= 80) return 'Hopeless Anime Romantic';
  if (smashRate >= 60) return 'Generous Connoisseur';
  if (smashRate >= 40) return 'Balanced Critic';
  if (smashRate >= 20) return 'High Standards Only';
  return 'Ruthless Gatekeeper';
}

export function ResultsScreen({
  mode,
  history,
  onFlipDecision,
  onPlayAgain,
  onBackToPicker,
}: ResultsScreenProps) {
  const isPokemon = mode === 'pokemon';
  const [activeTab, setActiveTab] = useState<Decision>('smash');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [modalCard, setModalCard] = useState<DeckCard | null>(null);
  const [modalImages, setModalImages] = useState<string[]>([]);
  const [modalPhotoIdx, setModalPhotoIdx] = useState(0);
  const [modalLoading, setModalLoading] = useState(false);

  const smashed = useMemo(
    () => history.filter((h) => h.decision === 'smash'),
    [history]
  );
  const passed = useMemo(
    () => history.filter((h) => h.decision === 'pass'),
    [history]
  );

  const smashRate =
    history.length > 0 ? Math.round((smashed.length / history.length) * 100) : 0;

  const groupBreakdown = useMemo(() => {
    const map = new Map<
      number,
      { id: number; title: string; smash: number; total: number }
    >();
    for (const entry of history) {
      const cur = map.get(entry.card.anime.id) || {
        id: entry.card.anime.id,
        title: entry.card.anime.title,
        smash: 0,
        total: 0,
      };
      cur.total += 1;
      if (entry.decision === 'smash') cur.smash += 1;
      map.set(entry.card.anime.id, cur);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.smash / b.total - a.smash / a.total
    );
  }, [history]);

  const visibleEntries = useMemo(() => {
    const list = activeTab === 'smash' ? smashed : passed;
    if (groupFilter === 'all') return list;
    return list.filter((e) => String(e.card.anime.id) === groupFilter);
  }, [activeTab, smashed, passed, groupFilter]);

  const openModalGallery = async (card: DeckCard) => {
    setModalCard(card);
    setModalPhotoIdx(0);

    if (card.kind === 'pokemon' && card.pokemon) {
      setModalImages(card.pokemon.galleryImages);
      setModalLoading(false);
      return;
    }

    setModalImages([card.character.image]);
    setModalLoading(true);
    try {
      const res = await fetchExtraCharacterImages({
        characterId: card.character.id,
        malCharId: card.character.malCharId,
        name: card.character.name,
        animeTitle: card.anime.title,
        romajiTitle: card.anime.romajiTitle,
        primaryImage: card.character.image,
      });
      setModalImages(res.images);
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <main className="results-page">
      <section className="results-hero">
        <div>
          <span className="persona-tag">
            <Sparkles size={13} /> {getPersona(smashRate, history.length, mode)}
          </span>
          <h1>
            {isPokemon
              ? 'Your Pokémon Smash or Pass Results'
              : 'Your Smash or Pass Results'}
          </h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
            You judged <strong>{history.length}</strong>{' '}
            {isPokemon ? 'Pokémon' : 'characters'} across{' '}
            <strong>{groupBreakdown.length}</strong>{' '}
            {isPokemon
              ? groupBreakdown.length === 1
                ? 'region'
                : 'regions'
              : 'anime from the Top 50'}
            .
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="nav-pill primary"
              onClick={onPlayAgain}
            >
              <RotateCcw size={15} /> Play Again
            </button>
            <button
              type="button"
              className="nav-pill"
              onClick={onBackToPicker}
            >
              <ListFilter size={15} />{' '}
              {isPokemon ? 'Pick Different Regions' : 'Pick Different Anime'}
            </button>
          </div>
        </div>

        <div className="results-stat-grid">
          <div className="stat-box">
            <div className="stat-num smash">{smashed.length}</div>
            <div className="stat-label">Smashed</div>
          </div>
          <div className="stat-box">
            <div className="stat-num pass">{passed.length}</div>
            <div className="stat-label">Passed</div>
          </div>
          <div className="stat-box">
            <div className="stat-num rate">{smashRate}%</div>
            <div className="stat-label">Smash Rate</div>
          </div>
        </div>
      </section>

      {groupBreakdown.length > 1 && (
        <section className="breakdown-card">
          <h2>{isPokemon ? 'Smash Rate by Region' : 'Smash Rate by Anime'}</h2>
          <div className="breakdown-list">
            {groupBreakdown.map((item) => {
              const pct = Math.round((item.smash / item.total) * 100);
              return (
                <div key={item.id} className="breakdown-item">
                  <div className="breakdown-top">
                    <span>{item.title}</span>
                    <span style={{ color: '#6ee7b7' }}>
                      {pct}% ({item.smash}/{item.total})
                    </span>
                  </div>
                  <div className="breakdown-bar">
                    <div
                      className="breakdown-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="results-tabs-bar">
        <div className="tab-group">
          <button
            type="button"
            className={`tab-btn smash ${activeTab === 'smash' ? 'active' : ''}`}
            onClick={() => setActiveTab('smash')}
          >
            <Heart size={16} fill="currentColor" /> Smashed ({smashed.length})
          </button>
          <button
            type="button"
            className={`tab-btn pass ${activeTab === 'pass' ? 'active' : ''}`}
            onClick={() => setActiveTab('pass')}
          >
            <X size={16} /> Passed ({passed.length})
          </button>
        </div>

        <select
          className="anime-filter-select"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          aria-label={
            isPokemon ? 'Filter results by region' : 'Filter results by anime'
          }
        >
          <option value="all">
            {isPokemon ? 'All Selected Regions' : 'All Selected Anime'}
          </option>
          {groupBreakdown.map((a) => (
            <option key={a.id} value={String(a.id)}>
              {a.title} ({a.total})
            </option>
          ))}
        </select>
      </section>

      {visibleEntries.length === 0 ? (
        <div className="empty-state">
          <Flame size={28} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
          <p>
            No {isPokemon ? 'Pokémon' : 'characters'} in your{' '}
            {activeTab === 'smash' ? 'Smashed' : 'Passed'} list for this filter.
          </p>
        </div>
      ) : (
        <section className="results-grid">
          {visibleEntries.map(({ card, decision }) => (
            <article key={card.id} className="result-char-card">
              <div
                className={`result-char-photo-wrap ${
                  card.kind === 'pokemon' ? 'pokemon-thumb' : ''
                }`}
              >
                <img
                  src={card.character.image}
                  alt={card.character.name}
                  loading="lazy"
                />
              </div>
              <div className="result-char-info">
                <div className="result-char-name">
                  {card.pokemon
                    ? `${formatDexNumber(card.pokemon.dexId)} ${card.character.name}`
                    : card.character.name}
                </div>
                <div className="result-char-anime">{card.anime.title}</div>
                <div className="result-char-actions">
                  <button
                    type="button"
                    className="tiny-action"
                    onClick={() => void openModalGallery(card)}
                  >
                    <Images size={13} /> {card.pokemon ? 'Views' : 'Photos'}
                  </button>
                  <button
                    type="button"
                    className="tiny-action"
                    onClick={() => onFlipDecision(card.id)}
                    title={`Move to ${decision === 'smash' ? 'Passed' : 'Smashed'}`}
                  >
                    <ArrowLeftRight size={13} />{' '}
                    {decision === 'smash' ? 'Pass' : 'Smash'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {modalCard && (
        <div
          className="modal-backdrop"
          onClick={() => setModalCard(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  {modalCard.pokemon
                    ? `${formatDexNumber(modalCard.pokemon.dexId)} ${modalCard.character.name}`
                    : modalCard.character.name}
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {modalCard.anime.title} · Image {modalPhotoIdx + 1} of{' '}
                  {modalImages.length}
                </p>
              </div>
              <button
                type="button"
                className="nav-pill"
                onClick={() => setModalCard(null)}
              >
                <X size={16} /> Close
              </button>
            </div>

            <div className="modal-photo-stage">
              <img
                src={modalImages[modalPhotoIdx] || modalCard.character.image}
                alt={modalCard.character.name}
                onError={() => {
                  const bad = modalImages[modalPhotoIdx];
                  if (!bad || bad === modalCard.character.image) return;
                  setModalImages((prev) => {
                    const next = prev.filter((u) => u !== bad);
                    setModalPhotoIdx((i) => Math.min(i, Math.max(0, next.length - 1)));
                    return next.length > 0 ? next : [modalCard.character.image];
                  });
                }}
              />
              {modalImages.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-arrow prev"
                    onClick={() =>
                      setModalPhotoIdx(
                        (i) => (i - 1 + modalImages.length) % modalImages.length
                      )
                    }
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    className="gallery-arrow next"
                    onClick={() =>
                      setModalPhotoIdx((i) => (i + 1) % modalImages.length)
                    }
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {modalLoading ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                }}
              >
                <Loader2 size={15} className="spin" /> Loading extra photos...
              </div>
            ) : (
              modalImages.length > 1 && (
                <div className="thumb-strip">
                  {modalImages.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      className={`thumb-item ${idx === modalPhotoIdx ? 'active' : ''}`}
                      onClick={() => setModalPhotoIdx(idx)}
                    >
                      <img
                        src={url}
                        alt=""
                        loading="lazy"
                        style={
                          modalCard.pokemon
                            ? { objectFit: 'contain', padding: 3 }
                            : undefined
                        }
                      />
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </main>
  );
}
