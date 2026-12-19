/**
 * Ladder pairs: [from, to, par]. Par is the fewest one-letter changes between them, every step a word.
 * Rules (checked by logic.test.ts, keep them when adding more):
 *  - both ends are common words (SCOWL 10/20/35, see kit/words-lexicon.ts);
 *  - par counts steps over every word we accept, and a path of that length exists using only
 *    everyday words (SCOWL 10-35), so nobody needs an obscure word to make par;
 *  - the two ends belong together (opposites, a story, a family), which is the fun of it.
 */
export type Pair = readonly [string, string, number];

export const FOURS: readonly Pair[] = [
  ["COLD", "WARM", 4], ["LOVE", "HATE", 3], ["LOSE", "FIND", 4], ["MILK", "CAKE", 4], ["GIVE", "TAKE", 4],
  ["FALL", "RISE", 4], ["LEAD", "GOLD", 3], ["MIND", "BODY", 4], ["EAST", "WEST", 3], ["FIRE", "COOL", 5],
  ["HEAD", "FOOT", 5], ["HAND", "FOOT", 5], ["SEED", "TREE", 5], ["BOAT", "SAIL", 5], ["MOON", "STAR", 5],
  ["LION", "BEAR", 5], ["HARD", "SOFT", 5], ["DUSK", "DAWN", 5], ["WIND", "CALM", 5], ["HIDE", "SEEK", 6],
  ["SHIP", "DOCK", 6], ["BELL", "RING", 6], ["SINK", "SWIM", 6], ["FAST", "SLOW", 6], ["HEAD", "TAIL", 5],
  ["WORD", "GAME", 5], ["HOPE", "FEAR", 6], ["LAZY", "BUSY", 6], ["CITY", "TOWN", 6], ["SNOW", "MELT", 5],
  ["LOUD", "CALM", 5], ["ROCK", "ROLL", 5], ["CASH", "COIN", 5], ["BOWL", "DISH", 6], ["KICK", "BALL", 5],
  ["BALL", "GOAL", 5], ["TEAM", "WINS", 4], ["WAKE", "REST", 5], ["SICK", "WELL", 4], ["TALL", "TINY", 4],
  ["TIDE", "WAVE", 3], ["FIRE", "WOOD", 4], ["GOLD", "MINE", 4], ["MORE", "LESS", 4], ["PASS", "FAIL", 4],
  ["COOL", "HEAT", 5], ["SONG", "TUNE", 3], ["NOTE", "BAND", 4], ["FARM", "BARN", 3], ["WALL", "GATE", 3],
  ["MICE", "CATS", 4], ["CATS", "DOGS", 3], ["PIGS", "SOWS", 4], ["DUCK", "SWAN", 6], ["HARE", "WOLF", 6],
  ["MOLE", "RATS", 4], ["COLD", "HEAT", 4], ["HATE", "KISS", 4], ["HUGS", "KISS", 4], ["LIME", "MINT", 3],
  ["DOOR", "ROOF", 3], ["SOUP", "BOWL", 4], ["HAND", "RING", 3], ["BOAT", "SHIP", 5], ["SEED", "CORN", 5],
  ["PEAR", "PLUM", 5], ["BEAN", "SOUP", 5], ["DOGS", "WOLF", 5], ["GAME", "WINS", 5], ["KISS", "LOVE", 5],
  ["RAIN", "WIND", 5],
];

export const FIVES: readonly Pair[] = [
  ["STONE", "SWORD", 3], ["FEAST", "TOAST", 3], ["BREAD", "CREAM", 3], ["SMOKE", "STORM", 3], ["STORM", "SWORD", 3],
  ["SPOON", "SWORD", 3], ["BRAIN", "CROWN", 3], ["GREEN", "TREES", 3], ["CLOUD", "FLOUR", 3], ["BROWN", "GRAIN", 3],
  ["GOOSE", "HOUSE", 3], ["BLACK", "SHARK", 3], ["SMOKE", "SNAKE", 3], ["FLAME", "SNAKE", 3], ["TRACK", "TRAIN", 3],
  ["HEART", "STARS", 3], ["SPACE", "STARS", 3], ["SOUND", "WORLD", 3], ["HONEY", "ROSES", 3], ["BOOTS", "WOODS", 3],
  ["BEACH", "LUNCH", 3], ["PEACH", "PLATE", 3], ["TRAIL", "TRACK", 3], ["HORSE", "ROUTE", 3], ["HEART", "BEATS", 3],
  ["RIVER", "WATER", 4], ["STONE", "WHITE", 4], ["SHIRT", "WHITE", 4], ["BOOTS", "BROWN", 4], ["PEACH", "PLANT", 4],
  ["BLADE", "GRASS", 4], ["BROWN", "GRASS", 4], ["RIVER", "TIGER", 4], ["TRAIN", "TRUCK", 4], ["BEACH", "PLANE", 4],
  ["MONEY", "ROSES", 4], ["SHIRT", "SHOES", 4], ["BOOTS", "SHOES", 4], ["BLACK", "BOOTS", 4], ["BOOTS", "SOCKS", 4],
  ["BEACH", "FEAST", 4], ["STICK", "STONE", 4], ["FLAME", "SMOKE", 5], ["BLACK", "BROWN", 5], ["SHIPS", "WHALE", 5],
  ["BLACK", "CROWS", 5], ["PLANT", "GRASS", 5], ["FLOUR", "BREAD", 6], ["WHEAT", "BREAD", 6], ["MONEY", "COINS", 6],
  ["COAST", "BEACH", 6], ["DRINK", "GLASS", 6], ["SHOES", "SOCKS", 6],
];
