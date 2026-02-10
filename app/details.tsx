import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

type PokemonApi = {
  id: number;
  name: string;
  height: number; // decimeters
  weight: number; // hectograms
  base_experience: number;
  sprites: {
    front_default: string | null;
    back_default: string | null;
    other?: {
      ["official-artwork"]?: {
        front_default: string | null;
      };
    };
  };
  types: { slot: number; type: { name: string; url: string } }[];
  abilities: {
    is_hidden: boolean;
    slot: number;
    ability: { name: string; url: string };
  }[];
  stats: {
    base_stat: number;
    effort: number;
    stat: { name: string; url: string };
  }[];
};

const colorsByType: Record<string, string> = {
  normal: "#A8A77A",
  fire: "#EE8130",
  water: "#6390F0",
  electric: "#F7D02C",
  grass: "#7AC74C",
  ice: "#96D9D6",
  fighting: "#C22E28",
  poison: "#A33EA1",
  ground: "#E2BF65",
  flying: "#A98FF3",
  psychic: "#F95587",
  bug: "#A6B91A",
  rock: "#B6A136",
  ghost: "#735797",
  dragon: "#6F35FC",
  dark: "#705746",
  steel: "#B7B7CE",
  fairy: "#D685AD",
};

function cap(s: string) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function prettyStatName(s: string) {
  // "special-attack" -> "Sp. Atk"
  if (s === "hp") return "HP";
  if (s === "attack") return "Attack";
  if (s === "defense") return "Defense";
  if (s === "special-attack") return "Sp. Atk";
  if (s === "special-defense") return "Sp. Def";
  if (s === "speed") return "Speed";
  return cap(s.replaceAll("-", " "));
}

export default function Details() {
  const params = useLocalSearchParams<{ name?: string }>();
  const pokemonName = (params.name ?? "").toString().trim().toLowerCase();

  const [pokemon, setPokemon] = useState<PokemonApi | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!pokemonName) return;
    fetchPokemonByName(pokemonName);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pokemonName]);

  async function fetchPokemonByName(name: string) {
    try {
      setLoading(true);
      setErrorMsg(null);

      const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${name}`);
      if (!res.ok) {
        throw new Error(`Pokemon not found: ${name} (HTTP ${res.status})`);
      }
      const data: PokemonApi = await res.json();
      setPokemon(data);
    } catch (e: any) {
      setPokemon(null);
      setErrorMsg(e?.message ?? "Something went wrong.");
      console.log(e);
    } finally {
      setLoading(false);
    }
  }

  const primaryType = pokemon?.types?.[0]?.type?.name ?? "normal";
  const accent = colorsByType[primaryType] ?? "#888";

  const heroImage = useMemo(() => {
    if (!pokemon) return null;
    return (
      pokemon.sprites.other?.["official-artwork"]?.front_default ??
      pokemon.sprites.front_default ??
      pokemon.sprites.back_default ??
      null
    );
  }, [pokemon]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {!pokemonName ? (
        <View style={styles.centerBox}>
          <Text style={styles.title}>No Pokémon selected</Text>
          <Text style={styles.subtitle}>
            Go back and tap a Pokémon from the list.
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" />
          <Text style={[styles.subtitle, { marginTop: 10 }]}>
            Loading {pokemonName}...
          </Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.centerBox}>
          <Text style={styles.title}>Oops</Text>
          <Text style={styles.subtitle}>{errorMsg}</Text>
        </View>
      ) : pokemon ? (
        <>
          {/* HERO CARD */}
          <View style={[styles.heroCard, { borderColor: accent }]}>
            <View style={styles.heroTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.pokeId}>
                  #{String(pokemon.id).padStart(3, "0")}
                </Text>
                <Text style={styles.pokeName}>{cap(pokemon.name)}</Text>

                <View style={styles.typeRow}>
                  {pokemon.types.map((t) => {
                    const tName = t.type.name;
                    const bg = colorsByType[tName] ?? "#888";
                    return (
                      <View
                        key={tName}
                        style={[styles.typeChip, { borderColor: bg }]}
                      >
                        <View
                          style={[styles.typeDot, { backgroundColor: bg }]}
                        />
                        <Text style={styles.typeText}>{cap(tName)}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>

              {heroImage ? (
                <Image source={{ uri: heroImage }} style={styles.heroImage} />
              ) : null}
            </View>

            <View style={styles.metaRow}>
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>Height</Text>
                <Text style={styles.metaValue}>
                  {(pokemon.height / 10).toFixed(1)} m
                </Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>Weight</Text>
                <Text style={styles.metaValue}>
                  {(pokemon.weight / 10).toFixed(1)} kg
                </Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>Base EXP</Text>
                <Text style={styles.metaValue}>{pokemon.base_experience}</Text>
              </View>
            </View>
          </View>

          {/* STATS */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Stats</Text>

            {pokemon.stats.map((s) => {
              const value = s.base_stat;
              // simple scaling (max around 180 for most stats)
              const pct = Math.min(value / 180, 1);

              return (
                <View key={s.stat.name} style={styles.statRow}>
                  <Text style={styles.statName}>
                    {prettyStatName(s.stat.name)}
                  </Text>
                  <Text style={styles.statValue}>{value}</Text>

                  <View style={styles.statBarTrack}>
                    <View
                      style={[
                        styles.statBarFill,
                        { width: `${pct * 100}%`, backgroundColor: accent },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          {/* ABILITIES */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Abilities</Text>

            {pokemon.abilities
              .slice()
              .sort((a, b) => a.slot - b.slot)
              .map((a) => (
                <View key={a.ability.name} style={styles.abilityRow}>
                  <Text style={styles.abilityName}>
                    {cap(a.ability.name.replaceAll("-", " "))}
                  </Text>
                  {a.is_hidden ? (
                    <Text style={styles.hiddenBadge}>Hidden</Text>
                  ) : (
                    <Text style={styles.normalBadge}>Normal</Text>
                  )}
                </View>
              ))}
          </View>

          {/* SPRITES */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Sprites</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {pokemon.sprites.front_default ? (
                <View style={styles.spriteBox}>
                  <Image
                    source={{ uri: pokemon.sprites.front_default }}
                    style={styles.spriteImg}
                  />
                  <Text style={styles.spriteLabel}>Front</Text>
                </View>
              ) : null}

              {pokemon.sprites.back_default ? (
                <View style={styles.spriteBox}>
                  <Image
                    source={{ uri: pokemon.sprites.back_default }}
                    style={styles.spriteImg}
                  />
                  <Text style={styles.spriteLabel}>Back</Text>
                </View>
              ) : null}
            </View>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    padding: 16,
    paddingBottom: 28,
  },

  centerBox: {
    padding: 18,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#eee",
  },

  heroCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 2,
    borderColor: "#ddd",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },

  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  heroImage: {
    width: 140,
    height: 140,
    resizeMode: "contain",
  },

  pokeId: {
    fontSize: 14,
    color: "#666",
    fontWeight: "700",
    marginBottom: 4,
  },
  pokeName: {
    fontSize: 30,
    fontWeight: "900",
    color: "#111",
  },

  title: {
    fontSize: 22,
    fontWeight: "900",
    color: "#111",
  },
  subtitle: {
    fontSize: 15,
    color: "#666",
    marginTop: 6,
    lineHeight: 20,
  },

  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  typeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: "#FAFAFA",
  },
  typeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  typeText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#222",
  },

  metaRow: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    flexDirection: "row",
    alignItems: "center",
  },
  metaBox: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  metaLabel: {
    fontSize: 12,
    color: "#777",
    fontWeight: "700",
  },
  metaValue: {
    fontSize: 14,
    color: "#111",
    fontWeight: "900",
  },
  metaDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#eee",
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#111",
    marginBottom: 12,
  },

  statRow: {
    marginBottom: 12,
  },
  statName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#333",
  },
  statValue: {
    position: "absolute",
    right: 0,
    top: 0,
    fontSize: 13,
    fontWeight: "900",
    color: "#111",
  },
  statBarTrack: {
    marginTop: 8,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#F1F1F1",
    overflow: "hidden",
  },
  statBarFill: {
    height: "100%",
    borderRadius: 999,
  },

  abilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#F2F2F2",
  },
  abilityName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#222",
  },
  hiddenBadge: {
    fontSize: 12,
    fontWeight: "900",
    color: "#C22E28",
  },
  normalBadge: {
    fontSize: 12,
    fontWeight: "900",
    color: "#666",
  },

  spriteBox: {
    width: 120,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#FAFAFA",
    padding: 10,
    alignItems: "center",
  },
  spriteImg: {
    width: 80,
    height: 80,
    resizeMode: "contain",
  },
  spriteLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "800",
    color: "#555",
  },
});
