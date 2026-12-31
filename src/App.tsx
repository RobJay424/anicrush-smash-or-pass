import { useEffect, useState } from 'react';
import {
  Flame,
  Grid2X2,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import rawAnimeDataset from './data/top50.json';
import rawPokemonDataset from './data/pokemon.json';
import {
  AppMode,
  CastDepth,
  DeckCard,
  Decision,
  GenderFilter,
  JudgmentEntry,
  PokemonDataset,
  Top50Dataset,
} from './types';
import { buildCharacterDeck } from './utils/deck';
import { buildPokemonDeck, POKEMON_GENERATIONS } from './utils/pokemon';
import {
  isSoundEnabled,
  playTapFeedback,
  setSoundEnabled,
} from './utils/feedback';
import { AnimePicker } from './components/AnimePicker';
import { PokemonPicker } from './components/PokemonPicker';
import { GameArena } from './components/GameArena';
import { ResultsScreen } from './components/ResultsScreen';
import { InstallAppButton } from './components/InstallAppButton';

const animeDataset = rawAnimeDataset as Top50Dataset;
const pokemonDataset = rawPokemonDataset as PokemonDataset;

const PREFS_KEY = 'anicrush_prefs_v3';
const SESSION_KEY = 'anicrush_sessions_v1';

interface SavedPrefs {
  mode: AppMode;
  selectedIds: number[];
  castDepth: CastDepth;
  genderFilter: GenderFilter;
  adultsOnly: boolean;
  animeShuffle: boolean;
  selectedGens: number[];
  pokeTypeFilter: string;
  pokeFinalOnly: boolean;
  pokeLegendaryOnly: boolean;
  pokeShuffle: boolean;
}

interface SavedRun {
  deck: DeckCard[];
  currentIndex: number;
  history: JudgmentEntry[];
  updatedAt: number;
}

type SavedSessions = Partial<Record<AppMode, SavedRun>>;

const ALL_GENS = POKEMON_GENERATIONS.map((g) => g.gen);

function getUrlShortcutMode(): AppMode | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    if (m === 'anime' || m === 'pokemon') return m;
  } catch {
    // ignore
  }
  return null;
}

function loadPrefs(): SavedPrefs {
  const shortcutMode = getUrlShortcutMode();
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
      const validIds = new Set(animeDataset.anime.map((a) => a.id));
      return {
        mode:
          shortcutMode || (parsed.mode === 'pokemon' ? 'pokemon' : 'anime'),
        selectedIds: Array.isArray(parsed.selectedIds)
          ? parsed.selectedIds.filter((id) => validIds.has(id))
          : [],
        castDepth: parsed.castDepth || 'popular',
        genderFilter: parsed.genderFilter || 'all',
        adultsOnly: parsed.adultsOnly ?? false,
        animeShuffle: parsed.animeShuffle ?? true,
        selectedGens: Array.isArray(parsed.selectedGens)
          ? parsed.selectedGens.filter((g) => g >= 1 && g <= 9)
          : ALL_GENS,
        pokeTypeFilter: parsed.pokeTypeFilter || 'all',
        pokeFinalOnly: parsed.pokeFinalOnly ?? false,
        pokeLegendaryOnly: parsed.pokeLegendaryOnly ?? false,
        pokeShuffle: parsed.pokeShuffle ?? false,
      };
    }
  } catch {
    // ignore
  }
  return {
    mode: shortcutMode || 'anime',
    selectedIds: [],
    castDepth: 'popular',
    genderFilter: 'all',
    adultsOnly: false,
    animeShuffle: true,
    selectedGens: ALL_GENS,
    pokeTypeFilter: 'all',
    pokeFinalOnly: false,
    pokeLegendaryOnly: false,
    pokeShuffle: false,
  };
}

function loadSessions(): SavedSessions {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      return JSON.parse(raw) as SavedSessions;
    }
  } catch {
    // ignore
  }
  return {};
}

type Screen = 'picker' | 'play' | 'results';

export function App() {
  const initial = loadPrefs();
  const [mode, setMode] = useState<AppMode>(initial.mode);
  const [screen, setScreen] = useState<Screen>('picker');
  const [soundOn, setSoundOn] = useState<boolean>(isSoundEnabled);

  // Anime mode state
  const [selectedIds, setSelectedIds] = useState<number[]>(initial.selectedIds);
  const [castDepth, setCastDepth] = useState<CastDepth>(initial.castDepth);
  const [genderFilter, setGenderFilter] = useState<GenderFilter>(
    initial.genderFilter
  );
  const [adultsOnly, setAdultsOnly] = useState<boolean>(initial.adultsOnly);
  const [animeShuffle, setAnimeShuffle] = useState<boolean>(
    initial.animeShuffle
  );

  // Pokémon mode state
  const [selectedGens, setSelectedGens] = useState<number[]>(
    initial.selectedGens
  );
  const [pokeTypeFilter, setPokeTypeFilter] = useState<string>(
    initial.pokeTypeFilter
  );
  const [pokeFinalOnly, setPokeFinalOnly] = useState<boolean>(
    initial.pokeFinalOnly
  );
  const [pokeLegendaryOnly, setPokeLegendaryOnly] = useState<boolean>(
    initial.pokeLegendaryOnly
  );
  const [pokeShuffle, setPokeShuffle] = useState<boolean>(initial.pokeShuffle);

  // Saved sessions per mode (enables closing & resuming mid-run like a real app!)
  const [sessions, setSessions] = useState<SavedSessions>(loadSessions);

  const activeSession = sessions[mode];
  const canResume =
    Boolean(activeSession) &&
    activeSession!.deck.length > 0 &&
    activeSession!.currentIndex < activeSession!.deck.length &&
    activeSession!.history.length > 0;
  const hasResults = Boolean(activeSession && activeSession.history.length > 0);

  useEffect(() => {
    try {
      const prefs: SavedPrefs = {
        mode,
        selectedIds,
        castDepth,
        genderFilter,
        adultsOnly,
        animeShuffle,
        selectedGens,
        pokeTypeFilter,
        pokeFinalOnly,
        pokeLegendaryOnly,
        pokeShuffle,
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [
    mode,
    selectedIds,
    castDepth,
    genderFilter,
    adultsOnly,
    animeShuffle,
    selectedGens,
    pokeTypeFilter,
    pokeFinalOnly,
    pokeLegendaryOnly,
    pokeShuffle,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessions));
    } catch {
      // ignore quota errors
    }
  }, [sessions]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTapFeedback();
  };

  const switchMode = (nextMode: AppMode) => {
    playTapFeedback();
    setMode(nextMode);
    setScreen('picker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startNewGame = () => {
    playTapFeedback();
    const cards =
      mode === 'pokemon'
        ? buildPokemonDeck(
            pokemonDataset.pokemon,
            selectedGens,
            pokeTypeFilter,
            pokeFinalOnly,
            pokeLegendaryOnly,
            pokeShuffle
          )
        : buildCharacterDeck(
            animeDataset.anime,
            selectedIds,
            castDepth,
            genderFilter,
            adultsOnly,
            animeShuffle
          );

    if (cards.length === 0) return;
    setSessions((prev) => ({
      ...prev,
      [mode]: {
        deck: cards,
        currentIndex: 0,
        history: [],
        updatedAt: Date.now(),
      },
    }));
    setScreen('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resumeGame = () => {
    if (!canResume) return;
    playTapFeedback();
    setScreen('play');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJudge = (decision: Decision) => {
    const cur = sessions[mode];
    if (!cur) return;
    const card = cur.deck[cur.currentIndex];
    if (!card) return;

    const nextHistory: JudgmentEntry[] = [
      ...cur.history,
      { card, decision, timestamp: Date.now() },
    ];
    const nextIndex = cur.currentIndex + 1;

    setSessions((prev) => ({
      ...prev,
      [mode]: {
        ...cur,
        currentIndex: nextIndex,
        history: nextHistory,
        updatedAt: Date.now(),
      },
    }));

    if (nextIndex >= cur.deck.length) {
      setScreen('results');
    }
  };

  const handleUndo = () => {
    const cur = sessions[mode];
    if (!cur || cur.history.length === 0 || cur.currentIndex === 0) return;
    playTapFeedback();
    setSessions((prev) => ({
      ...prev,
      [mode]: {
        ...cur,
        currentIndex: Math.max(0, cur.currentIndex - 1),
        history: cur.history.slice(0, -1),
        updatedAt: Date.now(),
      },
    }));
  };

  const handleFlipDecision = (cardId: string) => {
    const cur = sessions[mode];
    if (!cur) return;
    playTapFeedback();
    setSessions((prev) => ({
      ...prev,
      [mode]: {
        ...cur,
        history: cur.history.map((item) =>
          item.card.id === cardId
            ? {
                ...item,
                decision: item.decision === 'smash' ? 'pass' : 'smash',
              }
            : item
        ),
        updatedAt: Date.now(),
      },
    }));
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setScreen('picker')}
          >
            <span className={`brand-mark ${mode === 'pokemon' ? 'pokemon' : ''}`}>
              {mode === 'pokemon' ? (
                <Zap size={20} fill="currentColor" />
              ) : (
                <Flame size={20} fill="currentColor" />
              )}
            </span>
            <span>
              <div className="brand-title">AniCrush</div>
              <div className="brand-sub">
                {mode === 'pokemon'
                  ? 'Pokémon 1,025'
                  : 'Top 50 Anime'}
              </div>
            </span>
          </button>

          <div className="mode-switcher" role="tablist" aria-label="Game Mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'anime'}
              className={`mode-tab ${mode === 'anime' ? 'active anime' : ''}`}
              onClick={() => switchMode('anime')}
            >
              <Sparkles size={14} /> Anime Top 50
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'pokemon'}
              className={`mode-tab ${mode === 'pokemon' ? 'active pokemon' : ''}`}
              onClick={() => switchMode('pokemon')}
            >
              <Zap size={14} /> Pokémon 1,025
            </button>
          </div>

          <nav className="topbar-actions">
            {screen !== 'picker' && (
              <button
                type="button"
                className="nav-pill"
                onClick={() => setScreen('picker')}
              >
                <Grid2X2 size={15} />{' '}
                <span className="hide-xs">
                  {mode === 'pokemon' ? 'Regions' : 'Anime'}
                </span>
              </button>
            )}
            {screen === 'picker' && hasResults && (
              <button
                type="button"
                className="nav-pill"
                onClick={() => setScreen('results')}
              >
                <Trophy size={15} />{' '}
                <span className="hide-xs">Results</span> (
                {activeSession!.history.length})
              </button>
            )}
            <button
              type="button"
              className="nav-pill icon-only"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
              title={soundOn ? 'Sound ON' : 'Sound OFF'}
            >
              {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <InstallAppButton />
          </nav>
        </div>
      </header>

      {screen === 'picker' && canResume && activeSession && (
        <div className="resume-banner-wrap">
          <div className="resume-banner">
            <div>
              <strong>
                Saved {mode === 'pokemon' ? 'Pokémon' : 'Anime'} Run in Progress
              </strong>
              <span>
                {activeSession.currentIndex} of {activeSession.deck.length}{' '}
                judged · picks auto-saved
              </span>
            </div>
            <button
              type="button"
              className="nav-pill primary"
              onClick={resumeGame}
            >
              <Play size={14} fill="currentColor" /> Resume
            </button>
          </div>
        </div>
      )}

      {screen === 'picker' && mode === 'anime' && (
        <AnimePicker
          allAnime={animeDataset.anime}
          selectedIds={selectedIds}
          onChangeSelected={setSelectedIds}
          castDepth={castDepth}
          onChangeCastDepth={setCastDepth}
          genderFilter={genderFilter}
          onChangeGenderFilter={setGenderFilter}
          adultsOnly={adultsOnly}
          onChangeAdultsOnly={setAdultsOnly}
          shuffle={animeShuffle}
          onChangeShuffle={setAnimeShuffle}
          onStartGame={startNewGame}
        />
      )}

      {screen === 'picker' && mode === 'pokemon' && (
        <PokemonPicker
          allPokemon={pokemonDataset.pokemon}
          selectedGens={selectedGens}
          onChangeSelectedGens={setSelectedGens}
          typeFilter={pokeTypeFilter}
          onChangeTypeFilter={setPokeTypeFilter}
          finalOnly={pokeFinalOnly}
          onChangeFinalOnly={setPokeFinalOnly}
          legendaryOnly={pokeLegendaryOnly}
          onChangeLegendaryOnly={setPokeLegendaryOnly}
          shuffle={pokeShuffle}
          onChangeShuffle={setPokeShuffle}
          onStartGame={startNewGame}
        />
      )}

      {screen === 'play' && activeSession && (
        <GameArena
          deck={activeSession.deck}
          currentIndex={activeSession.currentIndex}
          history={activeSession.history}
          onJudge={handleJudge}
          onUndo={handleUndo}
          onFinishEarly={() => setScreen('results')}
        />
      )}

      {screen === 'results' && activeSession && (
        <ResultsScreen
          mode={mode}
          history={activeSession.history}
          onFlipDecision={handleFlipDecision}
          onPlayAgain={startNewGame}
          onBackToPicker={() => setScreen('picker')}
        />
      )}

      {/* Native-style bottom app bar on mobile when not obstructed by picker sticky dock */}
      {screen !== 'picker' && (
        <nav className="mobile-app-bar" aria-label="App navigation">
          <button
            type="button"
            className="app-tab"
            onClick={() => switchMode('anime')}
          >
            <Sparkles size={18} />
            <span>Anime</span>
          </button>
          <button
            type="button"
            className="app-tab"
            onClick={() => switchMode('pokemon')}
          >
            <Zap size={18} />
            <span>Pokémon</span>
          </button>
          <button
            type="button"
            className={`app-tab ${screen === 'play' ? 'active' : ''}`}
            disabled={!canResume && screen !== 'play'}
            onClick={() => setScreen('play')}
          >
            <Flame size={18} />
            <span>Play</span>
          </button>
          <button
            type="button"
            className={`app-tab ${screen === 'results' ? 'active' : ''}`}
            disabled={!hasResults}
            onClick={() => setScreen('results')}
          >
            <Trophy size={18} />
            <span>Results</span>
          </button>
        </nav>
      )}
    </div>
  );
}
export default App;
