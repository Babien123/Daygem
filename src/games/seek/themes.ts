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
  // 2026-12-17 additions.
  { name: "Dog breeds", words: ["BEAGLE", "POODLE", "BOXER", "HUSKY", "COLLIE", "PUG", "TERRIER", "DALMATIAN", "CORGI", "SPANIEL"] },
  { name: "Vegetables", words: ["CARROT", "ONION", "LEEK", "CELERY", "SPINACH", "POTATO", "RADISH", "TURNIP", "PEPPER", "GARLIC"] },
  { name: "Board games", words: ["CHESS", "CHECKERS", "LUDO", "DOMINO", "BINGO", "SCRABBLE", "HALMA", "MAHJONG", "DICE", "CARDS"] },
  { name: "In the office", words: ["STAPLER", "PRINTER", "FOLDER", "DESK", "MEMO", "LAPTOP", "MEETING", "PAPER", "CLIP", "MARKER"] },
  { name: "Insects", words: ["BEETLE", "MOTH", "WASP", "CRICKET", "LOCUST", "HORNET", "FLEA", "GNAT", "TERMITE", "MANTIS"] },
  { name: "Cheese", words: ["CHEDDAR", "BRIE", "FETA", "GOUDA", "EDAM", "RICOTTA", "GRUYERE", "HALLOUMI", "PANEER", "STILTON"] },
  { name: "Winter", words: ["SNOW", "SLEDGE", "MITTENS", "ICICLE", "SKATES", "BLIZZARD", "COCOA", "IGLOO", "FROST", "CHIMNEY"] },
  { name: "Shapes", words: ["CIRCLE", "SQUARE", "OVAL", "CUBE", "SPHERE", "PRISM", "CONE", "RHOMBUS", "HEXAGON", "CRESCENT"] },
  { name: "Jobs", words: ["DOCTOR", "BAKER", "PILOT", "NURSE", "LAWYER", "FARMER", "PLUMBER", "TEACHER", "BARBER", "CHEF"] },
  { name: "Mountains", words: ["EVEREST", "DENALI", "ETNA", "FUJI", "ELBRUS", "OLYMPUS", "ACONCAGUA", "VESUVIUS", "MONTBLANC", "ARARAT"] },
  { name: "Dances", words: ["TANGO", "SALSA", "WALTZ", "SAMBA", "BALLET", "POLKA", "RUMBA", "DISCO", "FOXTROT", "CONGA"] },
  { name: "Desserts", words: ["PUDDING", "CUSTARD", "MOUSSE", "SORBET", "TRIFLE", "BROWNIE", "PAVLOVA", "CRUMBLE", "TART", "FUDGE"] },
  { name: "Camping", words: ["TENT", "LANTERN", "COMPASS", "KETTLE", "BACKPACK", "CAMPFIRE", "HIKING", "TORCH", "CANOE", "MATCHES"] },
  { name: "Reptiles", words: ["GECKO", "IGUANA", "COBRA", "PYTHON", "TURTLE", "LIZARD", "VIPER", "TORTOISE", "ADDER", "CAIMAN"] },
];
