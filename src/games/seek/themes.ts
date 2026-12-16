/**
 * Seek themes. Each word is 4–8 letters, uppercase, no spaces.
 * A puzzle picks six words from one theme.
 */
export interface Theme {
  name: string;
  words: string[];
}

export const THEMES: Theme[] = [
  { name: "In the kitchen", words: ["SPOON", "KETTLE", "WHISK", "LADLE", "GRATER", "OVEN", "SKILLET", "TOASTER", "SIEVE", "APRON"] },
  { name: "Weather", words: ["THUNDER", "DRIZZLE", "SLEET", "BREEZE", "FROST", "CLOUD", "STORM", "RAINBOW", "HAIL", "MIST"] },
  { name: "At the beach", words: ["SHELL", "TOWEL", "WAVES", "SANDAL", "CRAB", "BUCKET", "SURF", "DUNES", "PIER", "SEAGULL"] },
  { name: "Musical instruments", words: ["PIANO", "VIOLIN", "FLUTE", "GUITAR", "DRUMS", "CELLO", "HARP", "TRUMPET", "BANJO", "OBOE"] },
  { name: "Trees", words: ["MAPLE", "BIRCH", "WILLOW", "CEDAR", "OAK", "PINE", "SPRUCE", "ASPEN", "ELM", "LARCH"] },
  { name: "Space", words: ["PLANET", "COMET", "ORBIT", "GALAXY", "NEBULA", "ROCKET", "METEOR", "MOON", "STAR", "LUNAR"] },
  { name: "Things in a toolbox", words: ["HAMMER", "WRENCH", "PLIERS", "CHISEL", "DRILL", "SCREW", "NAILS", "SAW", "LEVEL", "CLAMP"] },
  { name: "Fruit", words: ["MANGO", "CHERRY", "BANANA", "PEACH", "GRAPE", "LEMON", "PAPAYA", "KIWI", "PLUM", "APRICOT"] },
  { name: "Sports", words: ["TENNIS", "HOCKEY", "RUGBY", "GOLF", "BOXING", "ROWING", "CYCLING", "SKIING", "JUDO", "KARATE"] },
  { name: "Ocean life", words: ["WHALE", "SHARK", "OCTOPUS", "SQUID", "CORAL", "DOLPHIN", "SEAL", "OYSTER", "LOBSTER", "EEL"] },
  { name: "Colours", words: ["SCARLET", "INDIGO", "VIOLET", "AMBER", "TEAL", "MAROON", "OLIVE", "CORAL", "IVORY", "CRIMSON"] },
  { name: "Body parts", words: ["ELBOW", "ANKLE", "WRIST", "SHOULDER", "KNEE", "THUMB", "SPINE", "CHIN", "TOOTH", "HEART"] },
  { name: "Garden", words: ["TULIP", "SHOVEL", "HEDGE", "ROSE", "DAISY", "LAWN", "SEEDS", "HOSE", "POTTING", "COMPOST"] },
  { name: "Birds", words: ["ROBIN", "EAGLE", "FALCON", "PARROT", "SWAN", "OWL", "PELICAN", "HERON", "PIGEON", "SPARROW"] },
  { name: "Clothing", words: ["JACKET", "SCARF", "GLOVES", "SOCKS", "SWEATER", "BOOTS", "HAT", "SHIRT", "BELT", "HOODIE"] },
  { name: "Breakfast", words: ["TOAST", "BACON", "EGGS", "CEREAL", "PANCAKE", "WAFFLE", "COFFEE", "JUICE", "YOGURT", "OATS"] },
  { name: "Travel", words: ["PASSPORT", "TICKET", "LUGGAGE", "HOTEL", "MAP", "AIRPORT", "TRAIN", "CRUISE", "VISA", "JOURNEY"] },
  { name: "Gemstones", words: ["RUBY", "EMERALD", "DIAMOND", "OPAL", "PEARL", "TOPAZ", "JADE", "SAPPHIRE", "GARNET", "QUARTZ"] },
];
