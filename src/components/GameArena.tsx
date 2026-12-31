import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  Flame,
  Heart,
  Images,
  Loader2,
  RotateCcw,
  ScanFace,
  Sparkles,
  X,
} from 'lucide-react';
import { DeckCard, Decision, JudgmentEntry } from '../types';
import {
  fetchExtraCharacterImages,
  getCachedCharacterImages,
} from '../services/characterImages';
import { formatDexNumber, POKEMON_TYPE_COLORS } from '../utils/pokemon';
import {
  playPassFeedback,
  playSmashFeedback,
  playTapFeedback,
} from '../utils/feedback';

interface GameArenaProps {
  deck: DeckCard[];
  currentIndex: number;
  history: JudgmentEntry[];
  onJudge: (decision: Decision) => void;
  onUndo: () => void;
  onFinishEarly: () => void;
}

const SWIPE_THRESHOLD = 105;

const POKEMON_SLIDE_LABELS = [
  'Official Art',
  'Shiny Art',
  '3D HOME',
  'Shiny 3D',
  'Animated',
];

export function GameArena({
  deck,
  currentIndex,
  history,
  onJudge,
  onUndo,
  onFinishEarly,
}: GameArenaProps) {
  const card = deck[currentIndex];
  const nextCard = deck[currentIndex + 1];
  const isPokemon = card?.kind === 'pokemon' && Boolean(card.pokemon);

  // Face-first / default vs expanded gallery mode
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [loadingImages, setLoadingImages] = useState(false);
  const [primaryImageSrc, setPrimaryImageSrc] = useState<string>('');

  // Drag / swipe + exit animation state
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [exitDir, setExitDir] = useState<Decision | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number; id: number } | null>(
    null
  );
  const animatingRef = useRef(false);

  // Reset card view whenever the active character / Pokémon changes
  useEffect(() => {
    if (!card) return;
    setGalleryOpen(false);
    setPhotoIndex(0);
    setLoadingImages(false);
    setPrimaryImageSrc(card.character.image);
    setDrag({ x: 0, y: 0, active: false });
    setExitDir(null);
    animatingRef.current = false;

    if (card.kind === 'pokemon' && card.pokemon) {
      setGalleryImages(card.pokemon.galleryImages);
      return;
    }

    const cached = getCachedCharacterImages(card.character.id);
    if (cached) {
      setGalleryImages(cached.images);
    } else {
      setGalleryImages([card.character.image]);
    }
  }, [card]);

  const openMoreImages = useCallback(async () => {
    if (!card) return;
    playTapFeedback();
    if (galleryOpen) {
      setGalleryOpen(false);
      setPhotoIndex(0);
      return;
    }

    setGalleryOpen(true);

    // Pokémon mode already has instant official Shiny / 3D HOME / Animated views!
    if (card.kind === 'pokemon' && card.pokemon) {
      setGalleryImages((prev) => {
        const list = prev.length > 0 ? prev : card.pokemon!.galleryImages;
        setPhotoIndex(list.length > 1 ? 1 : 0);
        return list;
      });
      return;
    }

    const cached = getCachedCharacterImages(card.character.id);
    if (cached) {
      setGalleryImages(cached.images);
      setPhotoIndex(cached.images.length > 1 ? 1 : 0);
      return;
    }

    setLoadingImages(true);
    try {
      const result = await fetchExtraCharacterImages({
        characterId: card.character.id,
        malCharId: card.character.malCharId,
        name: card.character.name,
        animeTitle: card.anime.title,
        romajiTitle: card.anime.romajiTitle,
        primaryImage: primaryImageSrc || card.character.image,
      });
      setGalleryImages(result.images);
      if (result.images.length > 1) {
        setPhotoIndex(1);
      }
    } finally {
      setLoadingImages(false);
    }
  }, [card, galleryOpen, primaryImageSrc]);

  const triggerDecision = useCallback(
    (decision: Decision) => {
      if (!card || animatingRef.current) return;
      animatingRef.current = true;
      if (decision === 'smash') {
        playSmashFeedback();
      } else {
        playPassFeedback();
      }
      setExitDir(decision);
      window.setTimeout(() => {
        onJudge(decision);
      }, 240);
    },
    [card, onJudge]
  );

  const cyclePhoto = useCallback(
    (delta: number) => {
      if (galleryImages.length <= 1) return;
      setPhotoIndex(
        (prev) => (prev + delta + galleryImages.length) % galleryImages.length
      );
    },
    [galleryImages.length]
  );

  const handleImageError = (failedUrl: string) => {
    if (!card) return;
    if (
      !isPokemon &&
      failedUrl === primaryImageSrc &&
      card.character.anilistImage &&
      card.character.anilistImage !== failedUrl
    ) {
      setPrimaryImageSrc(card.character.anilistImage);
      setGalleryImages((prev) =>
        prev.map((u) => (u === failedUrl ? card.character.anilistImage! : u))
      );
      return;
    }

    if (failedUrl === primaryImageSrc) return;
    setGalleryImages((prev) => {
      const filtered = prev.filter((u) => u !== failedUrl);
      const safe = filtered.length > 0 ? filtered : [primaryImageSrc];
      setPhotoIndex((idx) => Math.min(idx, safe.length - 1));
      return safe;
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        triggerDecision('pass');
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        triggerDecision('smash');
      } else if (
        e.key === ' ' ||
        e.key.toLowerCase() === 'm' ||
        e.key === 'ArrowUp'
      ) {
        e.preventDefault();
        void openMoreImages();
      } else if ((e.key === '[' || e.key.toLowerCase() === 'q') && galleryOpen) {
        e.preventDefault();
        cyclePhoto(-1);
      } else if ((e.key === ']' || e.key.toLowerCase() === 'e') && galleryOpen) {
        e.preventDefault();
        cyclePhoto(1);
      } else if (e.key.toLowerCase() === 'z' || e.key === 'Backspace') {
        if (history.length > 0 && !animatingRef.current) {
          e.preventDefault();
          onUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    triggerDecision,
    openMoreImages,
    galleryOpen,
    cyclePhoto,
    history.length,
    onUndo,
  ]);

  // Pointer drag/swipe handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current) return;
    if ((e.target as HTMLElement).closest('button')) return;
    pointerStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: 0, y: 0, active: true });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = (e.clientY - start.y) * 0.28;
    setDrag({ x: dx, y: dy, active: true });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId) return;
    pointerStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (drag.x >= SWIPE_THRESHOLD) {
      triggerDecision('smash');
    } else if (drag.x <= -SWIPE_THRESHOLD) {
      triggerDecision('pass');
    } else {
      setDrag({ x: 0, y: 0, active: false });
    }
  };

  if (!card) return null;

  const smashCount = history.filter((h) => h.decision === 'smash').length;
  const passCount = history.filter((h) => h.decision === 'pass').length;
  const progressPct = Math.round((currentIndex / deck.length) * 100);

  const activePhotoUrl = galleryOpen
    ? galleryImages[photoIndex] || primaryImageSrc || card.character.image
    : primaryImageSrc || card.character.image;

  let cardTransform = `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${drag.x * 0.045}deg)`;
  let cardOpacity = 1;
  let cardTransition = drag.active
    ? 'none'
    : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease';

  if (exitDir === 'smash') {
    cardTransform = 'translate3d(440px, -24px, 0) rotate(20deg)';
    cardOpacity = 0;
    cardTransition = 'transform 0.24s ease-in, opacity 0.22s ease-in';
  } else if (exitDir === 'pass') {
    cardTransform = 'translate3d(-440px, -24px, 0) rotate(-20deg)';
    cardOpacity = 0;
    cardTransition = 'transform 0.24s ease-in, opacity 0.22s ease-in';
  }

  const smashStampOpacity =
    exitDir === 'smash' ? 1 : Math.min(1, Math.max(0, (drag.x - 24) / 90));
  const passStampOpacity =
    exitDir === 'pass' ? 1 : Math.min(1, Math.max(0, (-drag.x - 24) / 90));

  const pokemonSlideLabel = isPokemon
    ? POKEMON_SLIDE_LABELS[
        card.pokemon!.galleryImages.indexOf(activePhotoUrl)
      ] || `View ${photoIndex + 1}`
    : null;

  return (
    <main className="arena-page">
      <section className="arena-hud">
        <div className="hud-row">
          <div className="hud-counters">
            <span className="mini-stat smash">
              <Flame size={14} /> {smashCount} Smash
            </span>
            <span className="mini-stat pass">
              <X size={14} /> {passCount} Pass
            </span>
          </div>
          <div className="hud-counters">
            <span className="hud-progress-label">
              {currentIndex + 1} / {deck.length}
            </span>
            {history.length > 0 && (
              <button
                type="button"
                className="chip-btn"
                onClick={onFinishEarly}
              >
                Finish &amp; See Results
              </button>
            )}
          </div>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      <section className="card-stage">
        {nextCard?.character.image && (
          <div className="card-behind" aria-hidden="true">
            <img src={nextCard.character.image} alt="" />
          </div>
        )}

        <div
          className="swipe-card"
          style={{
            transform: cardTransform,
            opacity: cardOpacity,
            transition: cardTransition,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <div
            className={`card-media ${isPokemon ? 'pokemon-stage' : ''}`}
            style={
              isPokemon
                ? ({
                    '--poke-accent': card.anime.accentColor,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {galleryOpen && galleryImages.length > 1 && (
              <div className="gallery-bars">
                {galleryImages.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    className={`gallery-bar ${idx === photoIndex ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoIndex(idx);
                    }}
                    aria-label={`View photo ${idx + 1}`}
                  />
                ))}
              </div>
            )}

            <div className="media-top-badges">
              {isPokemon ? (
                <span className="view-mode-pill">
                  {formatDexNumber(card.pokemon!.dexId)} ·{' '}
                  {galleryOpen ? pokemonSlideLabel : 'Official Art'}
                </span>
              ) : !galleryOpen ? (
                <span className="view-mode-pill">
                  <ScanFace size={14} /> Face View
                </span>
              ) : (
                <button
                  type="button"
                  className="view-mode-pill interactive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setGalleryOpen(false);
                    setPhotoIndex(0);
                  }}
                >
                  <ScanFace size={14} /> Back to Face View
                </button>
              )}

              {galleryOpen && (
                <span className="view-mode-pill">
                  {loadingImages ? (
                    <>
                      <Loader2 size={13} className="spin" /> Loading more...
                    </>
                  ) : (
                    <>
                      <Images size={13} /> {photoIndex + 1} /{' '}
                      {galleryImages.length}
                    </>
                  )}
                </span>
              )}
            </div>

            {smashStampOpacity > 0.02 && (
              <div
                className="decision-stamp smash"
                style={{ opacity: smashStampOpacity }}
              >
                SMASH
              </div>
            )}

            {passStampOpacity > 0.02 && (
              <div
                className="decision-stamp pass"
                style={{ opacity: passStampOpacity }}
              >
                PASS
              </div>
            )}

            <img
              key={`${card.id}-${galleryOpen ? photoIndex : 'main'}`}
              src={activePhotoUrl}
              alt={card.character.name}
              className={`card-photo ${
                isPokemon
                  ? 'pokemon-artwork'
                  : galleryOpen
                    ? 'gallery-full'
                    : 'face-only'
              }`}
              draggable={false}
              onError={() => handleImageError(activePhotoUrl)}
            />

            {!galleryOpen && !isPokemon && (
              <div className="card-media-vignette" />
            )}

            {galleryOpen && galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-arrow prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    cyclePhoto(-1);
                  }}
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="gallery-arrow next"
                  onClick={(e) => {
                    e.stopPropagation();
                    cyclePhoto(1);
                  }}
                  aria-label="Next photo"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
          </div>

          <div className="card-body">
            <div className="char-header">
              <div>
                <h2 className="char-name">{card.character.name}</h2>
                <div className="char-anime-row">
                  <span className="anime-pill">
                    <Sparkles size={12} /> {card.anime.title}
                  </span>

                  {isPokemon && card.pokemon ? (
                    <>
                      {card.pokemon.types.map((t) => (
                        <span
                          key={t}
                          className="poke-type-pill"
                          style={{
                            backgroundColor: `${POKEMON_TYPE_COLORS[t] || '#64748b'}28`,
                            borderColor: `${POKEMON_TYPE_COLORS[t] || '#64748b'}99`,
                            color: '#fff',
                          }}
                        >
                          {t}
                        </span>
                      ))}
                      {(card.pokemon.isLegendary || card.pokemon.isMythical) && (
                        <span className="age-pill">
                          <Crown
                            size={11}
                            style={{ display: 'inline', marginRight: 3 }}
                          />
                          {card.pokemon.isMythical ? 'Mythical' : 'Legendary'}
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="role-pill">{card.character.role}</span>
                      {card.character.ageLabel && (
                        <span className="age-pill">
                          {card.character.ageLabel === 'Adult'
                            ? '18+'
                            : `Age ${card.character.ageLabel}`}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              className={`more-images-btn ${galleryOpen ? 'expanded' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                void openMoreImages();
              }}
            >
              {loadingImages ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Finding more anime images of {card.character.name}...
                </>
              ) : galleryOpen ? (
                <>
                  <Eye size={16} />
                  {isPokemon
                    ? 'Return to Official Art'
                    : 'Return to Face View'}
                </>
              ) : (
                <>
                  <Images size={16} />
                  {isPokemon
                    ? 'Undecided? See Shiny, 3D & Animated'
                    : 'Undecided? See more images'}
                </>
              )}
            </button>

            {galleryOpen && (
              <>
                {galleryImages.length > 1 ? (
                  <div className="thumb-strip">
                    {galleryImages.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        className={`thumb-item ${idx === photoIndex ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhotoIndex(idx);
                        }}
                        aria-label={`Photo ${idx + 1}`}
                      >
                        <img
                          src={url}
                          alt={`${card.character.name} photo ${idx + 1}`}
                          loading="lazy"
                          style={
                            isPokemon
                              ? { objectFit: 'contain', padding: 3 }
                              : undefined
                          }
                          onError={() => handleImageError(url)}
                        />
                      </button>
                    ))}
                  </div>
                ) : (
                  !loadingImages && (
                    <div className="gallery-status-note">
                      <span>
                        Showing official portrait (no additional gallery images
                        found).
                      </span>
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <section className="action-bar" aria-label="Smash or Pass controls">
        <button
          type="button"
          className="decision-btn pass"
          onClick={() => triggerDecision('pass')}
        >
          <X size={24} strokeWidth={3} />
          Pass
        </button>

        <button
          type="button"
          className="undo-btn"
          onClick={onUndo}
          disabled={history.length === 0}
          title="Undo last decision (Z)"
          aria-label="Undo last decision"
        >
          <RotateCcw size={20} />
        </button>

        <button
          type="button"
          className="decision-btn smash"
          onClick={() => triggerDecision('smash')}
        >
          <Heart size={22} fill="currentColor" />
          Smash
        </button>
      </section>

      <p className="controls-hint">
        <span>Click, tap, or swipe cards</span>
        <span>•</span>
        <span>
          <span className="kbd">←</span> Pass
        </span>
        <span>
          <span className="kbd">→</span> Smash
        </span>
        <span>
          <span className="kbd">Space</span> More Images
        </span>
        <span>
          <span className="kbd">Z</span> Undo
        </span>
      </p>
    </main>
  );
}
