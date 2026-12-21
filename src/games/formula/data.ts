/**
 * Number facts for Formula. Each one is a whole number that a curious person could know.
 *
 * Rules for every entry (checked by hand, keep them when adding more):
 *  - the number is fixed by definition, by a rulebook that has not changed in living memory, by biology
 *    (the normal adult, the usual species), or by a finished work (a title, a completed series);
 *  - the label names exactly what is counted, with no wiggle room ("standard", "per side on the field",
 *    "adult", "without jokers"), so there is one right number and no regional variant;
 *  - nothing that can change: no records, populations, counts of countries, "largest ever" or current
 *    holders;
 *  - the label never contains its own number.
 */
export type Group = "nature" | "body" | "games" | "sport" | "music" | "stories" | "time" | "shapes" | "science" | "measures";

export interface Fact {
  label: string;
  value: number;
  group: Group;
}

const F = (group: Group, label: string, value: number): Fact => ({ label, value, group });

export const FACTS: readonly Fact[] = [
  // Nature
  F("nature", "Legs on a spider", 8),
  F("nature", "Legs on an insect", 6),
  F("nature", "Hearts in an octopus", 3),
  F("nature", "Arms on an octopus", 8),
  F("nature", "Humps on a Bactrian camel", 2),
  F("nature", "Humps on a dromedary camel", 1),
  F("nature", "Neck bones in a giraffe", 7),
  F("nature", "Wings on a honeybee", 4),
  F("nature", "Legs on a lobster, claws included", 10),
  F("nature", "Stomach chambers in a cow", 4),
  F("nature", "Wings on a housefly", 2),
  F("nature", "Eyes on a honeybee", 5),

  // The human body
  F("body", "Bones in the adult human body", 206),
  F("body", "Teeth in a full adult set, wisdom teeth included", 32),
  F("body", "Teeth in a child's full set of milk teeth", 20),
  F("body", "Chambers in the human heart", 4),
  F("body", "Pairs of ribs in the human body", 12),
  F("body", "Chromosomes in a normal human body cell", 46),
  F("body", "Bones in one human hand, wrist included", 27),
  F("body", "Neck bones in a human", 7),

  // Games
  F("games", "Squares on a chessboard", 64),
  F("games", "Pieces each chess player starts with", 16),
  F("games", "Pawns each chess player starts with", 8),
  F("games", "Cards in a standard deck, without jokers", 52),
  F("games", "Dots on a standard die, all faces added up", 21),
  F("games", "Faces on a standard die", 6),
  F("games", "Spaces round a classic Monopoly board", 40),
  F("games", "Tiles in a double-six set of dominoes", 28),
  F("games", "Small squares in a full Sudoku grid", 81),
  F("games", "Squares on a Scrabble board", 225),
  F("games", "Points for a Z in English-language Scrabble", 10),
  F("games", "Cards in a tarot deck", 78),
  F("games", "Squares in a noughts and crosses grid", 9),
  F("games", "Suits in a standard deck of cards", 4),

  // Sport
  F("sport", "Players per side on the pitch in football (soccer)", 11),
  F("sport", "Players per side on the field in rugby union", 15),
  F("sport", "Players per side on the court in basketball", 5),
  F("sport", "Players per side on the court in indoor volleyball", 6),
  F("sport", "Players per side on the ice in ice hockey, goalie included", 6),
  F("sport", "Holes on a standard round of golf", 18),
  F("sport", "Innings in a regulation baseball game", 9),
  F("sport", "Players per side on the field in cricket", 11),
  F("sport", "Legal balls in a cricket over", 6),
  F("sport", "The maximum break in snooker", 147),
  F("sport", "A perfect game in ten-pin bowling", 300),
  F("sport", "Pins in ten-pin bowling", 10),
  F("sport", "Rings on the Olympic flag", 5),
  F("sport", "Minutes in a regulation football (soccer) match", 90),
  F("sport", "The highest score with three darts", 180),
  F("sport", "Points for a try in rugby union", 5),
  F("sport", "Points for a touchdown in American football", 6),
  F("sport", "Points for a field goal in American football", 3),
  F("sport", "Points for a basketball shot from beyond the arc", 3),
  F("sport", "Players per side on the field in baseball", 9),
  F("sport", "Grand Slam tournaments in a tennis year", 4),

  // Music
  F("music", "Keys on a standard modern piano", 88),
  F("music", "Black keys on a standard modern piano", 36),
  F("music", "White keys on a standard modern piano", 52),
  F("music", "Strings on a violin", 4),
  F("music", "Strings on a standard guitar", 6),
  F("music", "Strings on a ukulele", 4),
  F("music", "Lines on a musical staff", 5),
  F("music", "Players in a string quartet", 4),
  F("music", "Symphonies Beethoven completed", 9),
  F("music", "Notes in a major scale, before the top note repeats", 7),

  // Stories, myths and books
  F("stories", "Lines in a sonnet", 14),
  F("stories", "Lines in a haiku", 3),
  F("stories", "Syllables in a traditional haiku", 17),
  F("stories", "Lines in a limerick", 5),
  F("stories", "Thieves in the tale of Ali Baba", 40),
  F("stories", "Days in the title of Jules Verne's trip around the world", 80),
  F("stories", "Dwarfs in the tale of Snow White", 7),
  F("stories", "Labours of Heracles", 12),
  F("stories", "Muses in Greek myth", 9),
  F("stories", "Wonders of the Ancient World", 7),
  F("stories", "Novels in the main Harry Potter series", 7),
  F("stories", "Sonnets in Shakespeare's 1609 collection", 154),
  F("stories", "Musketeers in the title of Dumas' novel", 3),
  F("stories", "Lives a cat has, in the English saying", 9),
  F("stories", "Signs of the Western zodiac", 12),
  F("stories", "Little pigs in the fairy tale", 3),
  F("stories", "Nights in the title of the Arabian tales", 1001),

  // Time
  F("time", "Days in a leap year", 366),
  F("time", "Hours in a day", 24),
  F("time", "Minutes in an hour", 60),
  F("time", "Hours in a week", 168),
  F("time", "Days in February in a leap year", 29),
  F("time", "Months with 31 days", 7),
  F("time", "Years in a century", 100),
  F("time", "Years in a decade", 10),
  F("time", "Months in a year", 12),
  F("time", "Days in a week", 7),
  F("time", "Days in a common year", 365),
  F("time", "Days in September", 30),

  // Shapes
  F("shapes", "Sides on a hexagon", 6),
  F("shapes", "Sides on a pentagon", 5),
  F("shapes", "Sides on an octagon", 8),
  F("shapes", "Sides on a dodecagon", 12),
  F("shapes", "Degrees in a right angle", 90),
  F("shapes", "Degrees in a full turn", 360),
  F("shapes", "Degrees in the angles of a triangle, added up", 180),
  F("shapes", "Faces on a cube", 6),
  F("shapes", "Edges on a cube", 12),
  F("shapes", "Corners on a cube", 8),
  F("shapes", "Faces on an icosahedron", 20),
  F("shapes", "Faces on a dodecahedron", 12),
  F("shapes", "Faces on a tetrahedron", 4),
  F("shapes", "Coloured squares on one face of a Rubik's Cube", 9),
  F("shapes", "Sides on a classic red stop sign", 8),
  F("shapes", "Points on a classic Star of David", 6),

  // Science and space
  F("science", "Planets in the Solar System", 8),
  F("science", "Moons of Mars", 2),
  F("science", "The atomic number of carbon", 6),
  F("science", "The atomic number of oxygen", 8),
  F("science", "The atomic number of helium", 2),
  F("science", "The atomic number of gold", 79),
  F("science", "The atomic number of iron", 26),
  F("science", "The atomic number of neon", 10),
  F("science", "The boiling point of water at sea level, in °C", 100),
  F("science", "The freezing point of water, in °F", 32),
  F("science", "Colours in the traditional rainbow", 7),
  F("science", "The Apollo mission that first landed people on the Moon", 11),
  F("science", "Atoms in one molecule of water", 3),
  F("science", "Legs on a tripod", 3),

  // Measures and symbols
  F("measures", "Inches in a foot", 12),
  F("measures", "Feet in a yard", 3),
  F("measures", "Ounces in a pound", 16),
  F("measures", "Centimetres in a metre", 100),
  F("measures", "Pints in a gallon", 8),
  F("measures", "Letters in the English alphabet", 26),
  F("measures", "Letters in the Greek alphabet", 24),
  F("measures", "Stripes on the flag of the United States", 13),
  F("measures", "Minutes in a quarter of an hour", 15),
  F("measures", "Things in a dozen", 12),
  F("measures", "Things in a baker's dozen", 13),
  F("measures", "Things in a score", 20),
  F("measures", "Things in a gross", 144),
  F("measures", "Grams in a kilogram", 1000),
];
