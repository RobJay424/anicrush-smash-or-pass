import { useMemo } from 'react';
import {
  Check,
  Crown,
  Flame,
  Play,
  Shuffle,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { PokemonEntry } from '../types';
import {
  filterPokemon,
  getPokemonArtworkUrl,
  POKEMON_GENERATIONS,
  POKEMON_TYPES,
} from '../utils/pokemon';

interface PokemonPickerProps {
  allPokemon: PokemonEntry[];
  selectedGens: number[];
  onChangeSelectedGens: (gens: number[]) => void;
  typeFilter: string;
  onChangeTypeFilter: (t: string) => void;
  finalOnly: boolean;
  onChangeFinalOnly: (val: boolean) => void;
  legendaryOnly: boolean;
  onChangeLegendaryOnly: (val: boolean) => void;
  shuffle: boolean;
  onChangeShuffle: (val: boolean) => void;
  onStartGame: () => void;
}

export function PokemonPicker({
  allPokemon,
  selectedGens,
  onChangeSelectedGens,
  typeFilter,
  onChangeTypeFilter,
  finalOnly,
  onChangeFinalOnly,
  legendaryOnly,
  onChangeLegendaryOnly,
  shuffle,
  onChangeShuffle,
  onStartGame,
}: PokemonPickerProps) {
  const selectedSet = useMemo(() => new Set(selectedGens), [selectedGens]);

  const totalReady = useMemo(
    () =>
      filterPokemon(
        allPokemon,
        selectedGens,
        typeFilter,
        finalOnly,
        legendaryOnly
      ).length,
    [allPokemon, selectedGens, typeFilter, finalOnly, legendaryOnly]
  );

  const toggleGen = (gen: number) => {
    if (selectedSet.has(gen)) {
      onChangeSelectedGens(selectedGens.filter((g) => g !== gen));
    } else {
      onChangeSelectedGens([...selectedGens, gen].sort((a, b) => a - b));
    }
  };

  const selectAllGens = () => {
    onChangeSelectedGens(POKEMON_GENERATIONS.map((g) => g.gen));
  };

  return (
    <main className="picker-page">
      <section className="picker-hero">
        <div className="hero-badge pokemon-badge">
          <Zap size={14} /> Pokémon Mod · All 1,025 Pokémon
        </div>
        <h1>
          Pick the Regions <span className="gradient-text">You Know</span>
        </h1>
        <p>
          Choose from <strong>Gen 1 (Kanto)</strong> all the way to{' '}
          <strong>Gen 9 (Paldea)</strong>—or run the full{' '}
          <strong>1,025 Pokémon gauntlet</strong>. Every card uses official
          artwork with Shiny, 3D HOME, and animated views on tap.
        </p>
      </section>

      <section className="picker-controls">
        <div className="controls-row">
          <div className="quick-actions">
            <button
              type="button"
              className="chip-btn"
              onClick={() => onChangeSelectedGens([1])}
            >
              <Flame size={14} /> Gen 1 (OG 151)
            </button>
            <button
              type="button"
              className="chip-btn"
              onClick={() => onChangeSelectedGens([1, 2, 3])}
            >
              Classics (Gen 1–3)
            </button>
            <button
              type="button"
              className="chip-btn active"
              onClick={selectAllGens}
            >
              <Sparkles size={14} /> All 1,025 Pokémon
            </button>
            {selectedGens.length > 0 && (
              <button
                type="button"
                className="chip-btn"
                onClick={() => onChangeSelectedGens([])}
              >
                <Trash2 size={14} /> Clear
              </button>
            )}
          </div>

          <div className="filter-group">
            <span className="filter-label">Type</span>
            <select
              className="anime-filter-select"
              value={typeFilter}
              onChange={(e) => onChangeTypeFilter(e.target.value)}
              aria-label="Filter Pokémon by type"
            >
              <option value="all">All 18 Types</option>
              {POKEMON_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="controls-row">
          <div className="filter-group">
            <span className="filter-label">Filters</span>
            <button
              type="button"
              className={`chip-btn ${finalOnly ? 'active' : ''}`}
              onClick={() => onChangeFinalOnly(!finalOnly)}
              aria-pressed={finalOnly}
              title="Skip pre-evolutions and only include fully evolved or standalone Pokémon"
            >
              <Sparkles size={14} /> Fully Evolved Only{' '}
              {finalOnly ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`chip-btn adult-toggle ${legendaryOnly ? 'active' : ''}`}
              onClick={() => onChangeLegendaryOnly(!legendaryOnly)}
              aria-pressed={legendaryOnly}
            >
              <Crown size={14} /> Legendaries &amp; Mythicals{' '}
              {legendaryOnly ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="filter-group">
            <button
              type="button"
              className={`chip-btn ${shuffle ? 'active' : ''}`}
              onClick={() => onChangeShuffle(!shuffle)}
            >
              <Shuffle size={14} />{' '}
              {shuffle ? 'Shuffled Order' : 'Pokédex Order (#1→#1025)'}
            </button>
          </div>
        </div>
      </section>

      <section className="region-grid" aria-label="Pokémon Generations">
        {POKEMON_GENERATIONS.map((info) => {
          const isSelected = selectedSet.has(info.gen);
          const count = filterPokemon(
            allPokemon,
            [info.gen],
            typeFilter,
            finalOnly,
            legendaryOnly
          ).length;

          return (
            <button
              key={info.gen}
              type="button"
              className={`region-card ${isSelected ? 'selected' : ''} ${
                count === 0 ? 'empty-match' : ''
              }`}
              style={
                { '--region-accent': info.accent } as React.CSSProperties
              }
              onClick={() => toggleGen(info.gen)}
              aria-pressed={isSelected}
            >
              <div className="region-card-top">
                <div>
                  <span className="region-gen-tag">Generation {info.gen}</span>
                  <h2 className="region-name">{info.region}</h2>
                  <p className="region-sub">{info.subtitle}</p>
                </div>
                <span className="select-indicator static" aria-hidden="true">
                  <Check size={16} strokeWidth={3} />
                </span>
              </div>

              <div className="region-mascots" aria-hidden="true">
                {info.mascots.map((dexId) => (
                  <img
                    key={dexId}
                    src={getPokemonArtworkUrl(dexId)}
                    alt=""
                    loading="lazy"
                  />
                ))}
              </div>

              <div className="region-card-footer">
                <span className="region-range">{info.range}</span>
                <span className="region-count">{count} Pokémon</span>
              </div>
            </button>
          );
        })}
      </section>

      <div className="sticky-dock">
        <div className="sticky-dock-inner">
          <div className="dock-stats">
            <div className="dock-count-badge pokemon">
              {selectedGens.length}
            </div>
            <div>
              <div className="dock-title">
                {selectedGens.length === 0
                  ? 'Pick one or more Pokémon regions above'
                  : selectedGens.length === 9
                    ? 'All 9 Generations selected!'
                    : `${selectedGens.length} ${selectedGens.length === 1 ? 'generation' : 'generations'} selected`}
              </div>
              <div className="dock-sub">
                {totalReady > 0
                  ? `${totalReady.toLocaleString()} Pokémon ready in your Smash or Pass deck`
                  : 'No Pokémon match your current filters'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="start-btn pokemon"
            disabled={totalReady === 0}
            onClick={onStartGame}
          >
            <Play size={18} fill="currentColor" />
            Start Pokémon Mode ({totalReady.toLocaleString()})
          </button>
        </div>
      </div>
    </main>
  );
}
