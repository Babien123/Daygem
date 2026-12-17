/**
 * Jumble words, with a clue each. Chosen to have no common anagram, so the clue
 * points to one answer. `alts` lists rarer anagrams we also accept.
 */
export interface Entry {
  word: string;
  clue: string;
  alts?: string[];
}

export const FIVE: Entry[] = [
  { word: "PIANO", clue: "Instrument" }, { word: "TIGER", clue: "Big cat" }, { word: "PIZZA", clue: "Food" },
  { word: "ZEBRA", clue: "Striped animal", alts: ["BRAZE"] }, { word: "CANDY", clue: "Sweet treat" }, { word: "JUICE", clue: "Drink" },
  { word: "CHAIR", clue: "Furniture" }, { word: "TRAIN", clue: "Transport" }, { word: "BEACH", clue: "By the sea" },
  { word: "ROBOT", clue: "Machine" }, { word: "KNIFE", clue: "Cutlery" }, { word: "SHIRT", clue: "Clothing" },
  { word: "LAUGH", clue: "Sound of joy" }, { word: "RIVER", clue: "Flowing water" }, { word: "HONEY", clue: "Made by bees" },
  { word: "CAMEL", clue: "Desert animal", alts: ["MACLE"] }, { word: "TOWEL", clue: "Dries you off" }, { word: "QUEEN", clue: "Royalty" },
  { word: "JOKER", clue: "Playing card" }, { word: "MAGIC", clue: "Tricks" }, { word: "WATCH", clue: "Tells the time" },
  { word: "MUSIC", clue: "Songs and tunes" }, { word: "MONEY", clue: "Cash" }, { word: "PLANT", clue: "Grows in a pot" },
  // 2026-12-17 additions.
  { word: "KOALA", clue: "Australian animal" }, { word: "LLAMA", clue: "Woolly animal" }, { word: "PANDA", clue: "Black and white bear" }, { word: "HIPPO", clue: "River animal" }, { word: "BISON", clue: "Prairie animal" }, { word: "JELLY", clue: "Wobbly dessert" }, { word: "DONUT", clue: "Ring-shaped treat" }, { word: "TULIP", clue: "Flower" }, { word: "MOUSE", clue: "Small rodent" }, { word: "CLOWN", clue: "Circus act" }, { word: "SKUNK", clue: "Smelly animal" }, { word: "FUDGE", clue: "Sweet" },
];

export const SIX: Entry[] = [
  { word: "GUITAR", clue: "Instrument" }, { word: "JUNGLE", clue: "Rainforest" }, { word: "PENCIL", clue: "For drawing" },
  { word: "ROCKET", clue: "Space travel" }, { word: "ORANGE", clue: "Fruit", alts: ["ONAGER"] }, { word: "BOTTLE", clue: "Holds a drink" },
  { word: "CARROT", clue: "Vegetable" }, { word: "DRAGON", clue: "Breathes fire" }, { word: "PLANET", clue: "Orbits a star", alts: ["PLATEN"] },
  { word: "WINTER", clue: "Season", alts: ["TWINER"] }, { word: "TURTLE", clue: "Has a shell" }, { word: "BUTTER", clue: "On toast" },
  { word: "COFFEE", clue: "Morning drink" }, { word: "PUZZLE", clue: "Brain teaser" }, { word: "BASKET", clue: "For carrying" },
  { word: "MIRROR", clue: "Shows your face" }, { word: "SUMMER", clue: "Season" }, { word: "CANDLE", clue: "Gives light" },
  { word: "RABBIT", clue: "Hops" }, { word: "ISLAND", clue: "Land in the sea" }, { word: "POCKET", clue: "In your trousers" },
  { word: "KITTEN", clue: "Young animal" }, { word: "NAPKIN", clue: "At the table" }, { word: "WALNUT", clue: "Nut" },
  // 2026-12-17 additions.
  { word: "BANANA", clue: "Yellow fruit" }, { word: "MONKEY", clue: "Swings from trees" }, { word: "CHEESE", clue: "Made from milk" }, { word: "PIRATE", clue: "Sails for treasure" }, { word: "TOMATO", clue: "Red in a salad" }, { word: "WIZARD", clue: "Casts spells" }, { word: "YOGURT", clue: "Breakfast pot" }, { word: "CACTUS", clue: "Desert plant" }, { word: "BUCKET", clue: "Beach toy" }, { word: "MAGNET", clue: "Sticks to the fridge" }, { word: "GARLIC", clue: "Keeps vampires away" }, { word: "LIZARD", clue: "Reptile" },
];

export const SEVEN: Entry[] = [
  { word: "DOLPHIN", clue: "Sea animal" }, { word: "KITCHEN", clue: "Room" }, { word: "PYRAMID", clue: "Ancient Egypt" },
  { word: "VOLCANO", clue: "Erupts" }, { word: "BLANKET", clue: "Keeps you warm" }, { word: "LANTERN", clue: "Light" },
  { word: "PENGUIN", clue: "Bird" }, { word: "HOLIDAY", clue: "Time off" }, { word: "PICTURE", clue: "On the wall", alts: ["CUPRITE"] },
  { word: "RAINBOW", clue: "After the rain" }, { word: "LIBRARY", clue: "Full of books" }, { word: "PUMPKIN", clue: "Halloween" },
  { word: "TRUMPET", clue: "Instrument" }, { word: "CAPTAIN", clue: "In charge of a ship" }, { word: "GIRAFFE", clue: "Long neck" },
  { word: "MUSTARD", clue: "Condiment" }, { word: "VAMPIRE", clue: "Bites at night" }, { word: "JOURNEY", clue: "Trip" },
  { word: "BALLOON", clue: "Party" }, { word: "CABBAGE", clue: "Vegetable" },
  // 2026-12-17 additions.
  { word: "BICYCLE", clue: "Two wheels" }, { word: "CHICKEN", clue: "Farm bird" }, { word: "OCTOPUS", clue: "Eight arms" }, { word: "MAILBOX", clue: "Letters go here" }, { word: "TORNADO", clue: "Spinning storm" }, { word: "SUNRISE", clue: "Start of the day" }, { word: "PANCAKE", clue: "Flat breakfast" }, { word: "BROTHER", clue: "Family" }, { word: "CHIMNEY", clue: "Smoke goes up it" }, { word: "LETTUCE", clue: "Salad leaf" }, { word: "COMPASS", clue: "Points north" },
];

export const EIGHT: Entry[] = [
  { word: "ELEPHANT", clue: "Big animal" }, { word: "MOUNTAIN", clue: "Very high" }, { word: "UMBRELLA", clue: "For the rain" },
  { word: "DINOSAUR", clue: "Extinct" }, { word: "SANDWICH", clue: "Lunch" }, { word: "CHAMPION", clue: "Winner" },
  { word: "HOSPITAL", clue: "Doctors work here" }, { word: "KANGAROO", clue: "Australian animal" }, { word: "NOTEBOOK", clue: "For writing" },
  { word: "BIRTHDAY", clue: "Once a year" }, { word: "SKELETON", clue: "Bones" }, { word: "COMPUTER", clue: "Machine" },
  { word: "TREASURE", clue: "Pirates want it" }, { word: "BACKPACK", clue: "Bag" }, { word: "FOOTBALL", clue: "Sport" },
  // 2026-12-17 additions.
  { word: "MUSHROOM", clue: "Fungus" }, { word: "SCORPION", clue: "Stinger" }, { word: "PRINCESS", clue: "Royalty" }, { word: "HEDGEHOG", clue: "Spiky animal" }, { word: "MARATHON", clue: "Long race" }, { word: "AIRPLANE", clue: "Flies" }, { word: "SNOWBALL", clue: "Winter throw" }, { word: "FIREWORK", clue: "New Year's Eve" }, { word: "MOSQUITO", clue: "Bites in summer" }, { word: "SUITCASE", clue: "For travel" },
];
