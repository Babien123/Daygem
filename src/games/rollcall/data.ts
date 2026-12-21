/**
 * Complete sets for Roll Call. One member is missing; the player names them.
 *
 * Rules for every set (checked by hand, keep them when adding more):
 *  - the set is closed and settled: every standard reference lists exactly these members, and the label
 *    pins down any version that matters ("in the 1823 poem", "classic line-up", "first six rows");
 *  - nothing that can grow or change (no "current", no dwarf planets, no band line-ups that kept changing);
 *  - `ordered` sets are shown in their natural order, so the gap's position is a fair hint;
 *  - each member lists its display name first, then other answers that should count (surname alone,
 *    other spellings, the common English name). Spaces, accents and capitals are ignored when matching.
 */
export interface RollSet {
  label: string;
  members: readonly (readonly string[])[];
  ordered?: boolean;
}

const S = (label: string, members: (string | string[])[], ordered = false): RollSet => ({ label, members: members.map((m) => (Array.isArray(m) ? m : [m])), ...(ordered ? { ordered } : {}) });

export const SETS: readonly RollSet[] = [
  // Space and science
  S("The planets, from the Sun outwards", ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"], true),
  S("The four large moons of Jupiter that Galileo found", ["Io", "Europa", "Ganymede", "Callisto"]),
  S("The crew of Apollo 11", [["Neil Armstrong", "Armstrong", "Neil"], ["Buzz Aldrin", "Aldrin", "Buzz", "Edwin Aldrin"], ["Michael Collins", "Collins"]]),
  S("The noble gases in the first six rows of the periodic table", ["Helium", "Neon", "Argon", "Krypton", "Xenon", "Radon"], true),
  S("The halogens in the first six rows of the periodic table", ["Fluorine", "Chlorine", "Bromine", "Iodine", "Astatine"], true),
  S("The alkali metals in the first six rows of the periodic table", ["Lithium", "Sodium", "Potassium", "Rubidium", ["Caesium", "Cesium"]], true),
  S("The four bases in DNA", ["Adenine", "Thymine", "Guanine", "Cytosine"]),
  S("The four fundamental forces of physics", [["Gravity", "Gravitation", "Gravitational"], ["Electromagnetism", "Electromagnetic", "Electromagnetic force"], ["Strong force", "Strong", "Strong nuclear", "Strong nuclear force", "Strong interaction"], ["Weak force", "Weak", "Weak nuclear", "Weak nuclear force", "Weak interaction"]]),
  S("Earth's layers, from the surface in", ["Crust", "Mantle", ["Outer core", "Outer"], ["Inner core", "Inner"]], true),
  S("The three bones of the middle ear", [["Malleus", "Hammer"], ["Incus", "Anvil"], ["Stapes", "Stirrup"]]),
  S("The layers of the atmosphere, from the ground up", ["Troposphere", "Stratosphere", "Mesosphere", "Thermosphere", "Exosphere"], true),
  S("The three main types of rock", ["Igneous", "Sedimentary", "Metamorphic"]),
  S("The three particles that make up an atom", ["Proton", "Neutron", "Electron"]),
  S("The six kinds of quark", ["Up", "Down", "Charm", "Strange", "Top", "Bottom"]),
  S("The five Platonic solids", ["Tetrahedron", ["Cube", "Hexahedron"], "Octahedron", "Dodecahedron", "Icosahedron"]),
  S("Triangles, named by their sides", ["Equilateral", "Isosceles", "Scalene"]),
  S("The four ABO blood groups", ["A", "B", "AB", "O"]),
  S("The colours of the rainbow, in order", ["Red", "Orange", "Yellow", "Green", "Blue", "Indigo", "Violet"], true),
  S("The four classical elements of ancient Greece", ["Earth", "Water", "Air", "Fire"]),

  // History
  S("The six wives of Henry VIII, in order", [["Catherine of Aragon", "Aragon", "Katherine of Aragon"], ["Anne Boleyn", "Boleyn"], ["Jane Seymour", "Seymour"], ["Anne of Cleves", "Cleves"], ["Catherine Howard", "Howard", "Katherine Howard"], ["Catherine Parr", "Parr", "Katherine Parr"]], true),
  S("The five crowned Tudor monarchs, in order", [["Henry VII", "Henry the Seventh", "Henryvii"], ["Henry VIII", "Henry the Eighth"], ["Edward VI", "Edward", "Edward the Sixth"], ["Mary I", "Mary", "Bloody Mary", "Mary Tudor"], ["Elizabeth I", "Elizabeth", "Elizabeth the First"]], true),
  S("The Seven Wonders of the Ancient World", [["Great Pyramid of Giza", "Great Pyramid", "Pyramid", "Pyramids", "Giza", "Pyramids of Giza"], ["Hanging Gardens of Babylon", "Hanging Gardens", "Babylon", "Gardens of Babylon"], ["Statue of Zeus at Olympia", "Statue of Zeus", "Zeus", "Olympia"], ["Temple of Artemis at Ephesus", "Temple of Artemis", "Artemis", "Ephesus"], ["Mausoleum at Halicarnassus", "Mausoleum", "Halicarnassus", "Mausoleum of Halicarnassus"], ["Colossus of Rhodes", "Colossus", "Rhodes"], ["Lighthouse of Alexandria", "Lighthouse", "Pharos", "Alexandria", "Pharos of Alexandria"]]),
  S("The presidents on Mount Rushmore, left to right", [["George Washington", "Washington"], ["Thomas Jefferson", "Jefferson"], ["Theodore Roosevelt", "Roosevelt", "Teddy Roosevelt"], ["Abraham Lincoln", "Lincoln"]], true),
  S("The first five presidents of the United States", [["George Washington", "Washington"], ["John Adams", "Adams"], ["Thomas Jefferson", "Jefferson"], ["James Madison", "Madison"], ["James Monroe", "Monroe"]], true),
  S("The 'Big Three' leaders at the Yalta Conference", [["Winston Churchill", "Churchill"], ["Franklin D. Roosevelt", "Roosevelt", "Franklin Roosevelt", "FDR"], ["Joseph Stalin", "Stalin"]]),
  S("The Julio-Claudian emperors of Rome, in order", ["Augustus", "Tiberius", "Caligula", "Claudius", "Nero"], true),
  S("The Wise Men's names, by Western tradition", [["Caspar", "Gaspar", "Kaspar", "Jasper"], "Melchior", ["Balthazar", "Balthasar"]]),
  S("The four Gospels of the New Testament, in order", ["Matthew", "Mark", "Luke", "John"], true),
  S("The seven deadly sins", ["Pride", ["Greed", "Avarice"], "Lust", "Envy", "Gluttony", ["Wrath", "Anger"], "Sloth"]),

  // Myth and stories
  S("The three Fates of Greek myth", ["Clotho", "Lachesis", "Atropos"]),
  S("The three Gorgon sisters", ["Stheno", "Euryale", "Medusa"]),
  S("The Three Musketeers in Dumas' novel", ["Athos", "Porthos", "Aramis"]),
  S("The Pevensie children in Narnia, oldest first", ["Peter", "Susan", "Edmund", "Lucy"], true),
  S("The March sisters in Little Women, oldest first", ["Meg", "Jo", "Beth", "Amy"], true),
  S("The Bennet sisters in Pride and Prejudice, oldest first", ["Jane", ["Elizabeth", "Lizzy", "Eliza", "Lizzie"], "Mary", ["Kitty", "Catherine"], "Lydia"], true),
  S("The Brontë sisters who wrote novels", ["Charlotte", "Emily", "Anne"]),
  S("Dorothy's three companions on the yellow brick road", [["Scarecrow", "The Scarecrow"], ["Tin Man", "Tin Woodman", "Tinman"], ["Cowardly Lion", "Lion", "The Lion"]]),
  S("The three spirits who visit Scrooge after Marley", [["Ghost of Christmas Past", "Christmas Past", "Past"], ["Ghost of Christmas Present", "Christmas Present", "Present"], ["Ghost of Christmas Yet to Come", "Christmas Yet to Come", "Yet to Come", "Christmas Future", "Future"]], true),
  S("The Nine Walkers of the Fellowship of the Ring", ["Frodo", ["Sam", "Samwise"], "Merry", "Pippin", "Gandalf", "Aragorn", "Legolas", "Gimli", "Boromir"]),
  S("The four houses of Hogwarts", ["Gryffindor", "Hufflepuff", "Ravenclaw", "Slytherin"]),
  S("The Weasley children, oldest first", ["Bill", "Charlie", "Percy", "Fred", "George", "Ron", "Ginny"], true),
  S("Santa's eight reindeer in 'A Visit from St. Nicholas'", ["Dasher", "Dancer", "Prancer", "Vixen", "Comet", "Cupid", ["Donder", "Donner", "Dunder"], ["Blitzen", "Blixem"]], true),
  S("The seven dwarfs in Disney's 1937 Snow White", ["Doc", "Grumpy", "Happy", "Sleepy", "Bashful", "Sneezy", "Dopey"]),
  S("The four Teenage Mutant Ninja Turtles", ["Leonardo", "Michelangelo", "Donatello", "Raphael"]),
  S("The Simpson family", ["Homer", "Marge", "Bart", "Lisa", "Maggie"]),
  S("The six friends in Friends", ["Rachel", "Monica", "Phoebe", "Joey", "Chandler", "Ross"]),
  S("The Scooby-Doo gang", ["Fred", "Daphne", "Velma", "Shaggy", ["Scooby-Doo", "Scooby", "Scoobydoo"]]),
  S("The four ghosts that chase Pac-Man", ["Blinky", "Pinky", "Inky", "Clyde"]),
  S("The six suspects in classic Cluedo", [["Miss Scarlett", "Scarlett", "Scarlet", "Miss Scarlet"], ["Colonel Mustard", "Mustard"], ["Mrs White", "White"], ["Reverend Green", "Green", "Mr Green"], ["Mrs Peacock", "Peacock"], ["Professor Plum", "Plum"]]),
  S("The six weapons in classic Cluedo", ["Candlestick", ["Dagger", "Knife"], ["Lead pipe", "Lead piping", "Pipe"], ["Revolver", "Gun", "Pistol"], "Rope", ["Spanner", "Wrench"]]),

  // Music and culture
  S("The Beatles", [["John Lennon", "Lennon", "John"], ["Paul McCartney", "McCartney", "Paul"], ["George Harrison", "Harrison", "George"], ["Ringo Starr", "Ringo", "Starr"]]),
  S("ABBA", ["Agnetha", ["Björn", "Bjorn"], "Benny", ["Anni-Frid", "Frida", "Annifrid"]]),
  S("Queen, the classic line-up", [["Freddie Mercury", "Mercury", "Freddie"], ["Brian May", "May", "Brian"], ["Roger Taylor", "Taylor", "Roger"], ["John Deacon", "Deacon", "John"]]),
  S("The Marx Brothers", ["Groucho", "Harpo", "Chico", "Zeppo", "Gummo"]),
  S("The Jackson 5, the original line-up", ["Jackie", "Tito", "Jermaine", "Marlon", "Michael"]),
  S("The Spice Girls, by nickname", [["Scary", "Scary Spice"], ["Sporty", "Sporty Spice"], ["Baby", "Baby Spice"], ["Ginger", "Ginger Spice"], ["Posh", "Posh Spice"]]),
  S("Solfège, the sung notes of the scale", ["Do", "Re", "Mi", "Fa", ["Sol", "So"], "La", ["Ti", "Si"]], true),
  S("The four sections of a symphony orchestra", [["Strings", "String"], ["Woodwind", "Woodwinds"], "Brass", "Percussion"]),
  S("The four voice parts of a choir, high to low", ["Soprano", "Alto", "Tenor", "Bass"], true),
  S("The colours of the Olympic rings", ["Blue", "Yellow", "Black", "Green", "Red"]),

  // Games and sport
  S("The six kinds of chess piece", ["King", "Queen", ["Rook", "Castle"], "Bishop", "Knight", "Pawn"]),
  S("The four suits in a deck of cards", [["Hearts", "Heart"], ["Diamonds", "Diamond"], ["Clubs", "Club"], ["Spades", "Spade"]]),
  S("The coloured balls in snooker, lowest value first", ["Yellow", "Green", "Brown", "Blue", "Pink", "Black"], true),
  S("The three legs of a triathlon, in order", [["Swim", "Swimming"], ["Bike", "Cycling", "Cycle", "Bicycle"], ["Run", "Running"]], true),
  S("Tennis's four Grand Slams, in calendar order", [["Australian Open", "Australian"], ["French Open", "French", "Roland Garros"], "Wimbledon", ["US Open", "US", "American", "Flushing Meadows"]], true),
  S("The four men's major championships in golf", [["The Masters", "Masters", "Augusta"], ["PGA Championship", "PGA"], ["US Open", "US"], ["The Open", "Open Championship", "Open", "British Open"]]),

  // Letters and symbols
  S("The vowels of the English alphabet", ["A", "E", "I", "O", "U"], true),
  S("The seven letters used in Roman numerals, smallest first", ["I", "V", "X", "L", "C", "D", "M"], true),
  S("The first eight letters of the Greek alphabet", ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta"], true),
  S("The signs of the zodiac, from Aries", ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"], true),
  S("The days of the week named after Norse gods", [["Tuesday", "Tue"], ["Wednesday", "Wed"], ["Thursday", "Thu"], ["Friday", "Fri"]], true),
  S("The months with exactly 30 days", ["April", "June", "September", "November"], true),
  S("The NATO alphabet, A to F", ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"], true),
];
