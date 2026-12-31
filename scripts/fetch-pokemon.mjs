import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/data/pokemon.json');

const QUERY = `
{
  pokemonspecies(order_by: {id: asc}, where: {id: {_lte: 1025}}) {
    id
    name
    generation_id
    is_legendary
    is_mythical
    evolves_from_species_id
    pokemonspeciesnames(where: {language_id: {_eq: 9}}, limit: 1) {
      name
    }
    pokemons(limit: 1, order_by: {id: asc}) {
      pokemontypes(order_by: {slot: asc}) {
        type {
          name
        }
      }
    }
  }
}
`;

function titleCaseSlug(slug) {
  return slug
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

async function main() {
  console.log('Fetching all 1,025 Pokémon from PokéAPI GraphQL v1beta2...');
  const res = await fetch('https://graphql.pokeapi.co/v1beta2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: QUERY }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));

  const rawList = json.data?.pokemonspecies || [];
  const parentIds = new Set(
    rawList.map((p) => p.evolves_from_species_id).filter(Boolean)
  );

  const pokemon = rawList.map((p) => {
    const displayName =
      p.pokemonspeciesnames?.[0]?.name || titleCaseSlug(p.name);
    const types = (p.pokemons?.[0]?.pokemontypes || []).map(
      (t) => t.type.name
    );
    return {
      id: p.id,
      slug: p.name,
      name: displayName,
      gen: p.generation_id,
      types,
      isLegendary: Boolean(p.is_legendary),
      isMythical: Boolean(p.is_mythical),
      isFinal: !parentIds.has(p.id),
    };
  });

  await fs.mkdir(path.dirname(OUT_PATH), { recursive: true });
  await fs.writeFile(
    OUT_PATH,
    JSON.stringify({ generatedAt: new Date().toISOString(), pokemon }),
    'utf-8'
  );

  const finalCount = pokemon.filter((p) => p.isFinal).length;
  console.log(
    `Saved ${pokemon.length} Pokémon (${finalCount} fully evolved / standalone) to ${OUT_PATH}`
  );
  console.log(
    'Samples:',
    pokemon[0],
    pokemon[121],
    pokemon[281],
    pokemon[447],
    pokemon[1024]
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
