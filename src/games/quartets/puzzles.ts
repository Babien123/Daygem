/**
 * Quartets puzzles. Each has four groups of four, listed easiest first.
 * Rule for authors: every word must fit exactly one group once the puzzle is solved.
 * A word may tempt you toward another group (that's the fun) but never truly belong to two.
 */
export interface Group {
  name: string;
  words: [string, string, string, string];
}
export type Puzzle = [Group, Group, Group, Group];

export const PUZZLES: Puzzle[] = [
  [
    { name: "Dog breeds", words: ["BOXER", "POODLE", "BEAGLE", "PUG"] },
    { name: "Card games", words: ["POKER", "BRIDGE", "SNAP", "RUMMY"] },
    { name: "Things with keys", words: ["PIANO", "KEYBOARD", "MAP", "LOCK"] },
    { name: "___fish", words: ["SWORD", "STAR", "JELLY", "CAT"] },
  ],
  [
    { name: "Coffee drinks", words: ["LATTE", "MOCHA", "ESPRESSO", "CORTADO"] },
    { name: "Chess pieces", words: ["KING", "BISHOP", "KNIGHT", "ROOK"] },
    { name: "Shades of blue", words: ["NAVY", "TEAL", "COBALT", "AZURE"] },
    { name: "___ball", words: ["FOOT", "BASKET", "SNOW", "MEAT"] },
  ],
  [
    { name: "Trees", words: ["OAK", "BIRCH", "MAPLE", "WILLOW"] },
    { name: "Orchestra instruments", words: ["VIOLA", "OBOE", "TUBA", "HARP"] },
    { name: "Units of time", words: ["SECOND", "MINUTE", "DECADE", "CENTURY"] },
    { name: "Things you can break", words: ["RECORD", "NEWS", "ICE", "PROMISE"] },
  ],
  [
    { name: "Pasta", words: ["PENNE", "FUSILLI", "ORZO", "RIGATONI"] },
    { name: "Dances", words: ["TANGO", "SALSA", "WALTZ", "SAMBA"] },
    { name: "Rivers", words: ["NILE", "AMAZON", "DANUBE", "THAMES"] },
    { name: "Greek letters", words: ["ALPHA", "DELTA", "SIGMA", "OMEGA"] },
  ],
  [
    { name: "Gemstones", words: ["RUBY", "OPAL", "JADE", "TOPAZ"] },
    { name: "Painters", words: ["MONET", "DALI", "KLIMT", "VERMEER"] },
    { name: "Programming languages", words: ["PYTHON", "JAVA", "RUST", "SWIFT"] },
    { name: "___cake", words: ["CUP", "PAN", "CHEESE", "SPONGE"] },
  ],
  [
    { name: "Weather", words: ["SLEET", "HAIL", "FOG", "DRIZZLE"] },
    { name: "Bones", words: ["FEMUR", "SKULL", "RIB", "TIBIA"] },
    { name: "In space", words: ["COMET", "NEBULA", "ORBIT", "QUASAR"] },
    { name: "___board", words: ["KEY", "SKATE", "SURF", "CHALK"] },
  ],
  [
    { name: "Currencies", words: ["YEN", "EURO", "PESO", "RAND"] },
    { name: "Card suits", words: ["HEARTS", "CLUBS", "SPADES", "DIAMONDS"] },
    { name: "Japanese food", words: ["RAMEN", "TOFU", "MISO", "SUSHI"] },
    { name: "Things with rings", words: ["TREE", "CIRCUS", "PHONE", "OLYMPICS"] },
  ],
  [
    { name: "Fabrics", words: ["DENIM", "LINEN", "SILK", "TWEED"] },
    { name: "Noble gases", words: ["NEON", "ARGON", "XENON", "HELIUM"] },
    { name: "Shakespeare plays", words: ["HAMLET", "MACBETH", "OTHELLO", "TEMPEST"] },
    { name: "Hidden numbers", words: ["OFTEN", "WEIGHT", "CANINE", "STONE"] },
  ],
  [
    { name: "Birds", words: ["HERON", "FINCH", "WREN", "CRANE"] },
    { name: "Mountain ranges", words: ["ALPS", "ANDES", "ROCKIES", "URALS"] },
    { name: "Poker terms", words: ["FLUSH", "STRAIGHT", "BLUFF", "RIVER"] },
    { name: "Baking verbs", words: ["KNEAD", "WHISK", "FOLD", "PROVE"] },
  ],
  [
    { name: "Hats", words: ["BERET", "FEDORA", "BOWLER", "BEANIE"] },
    { name: "Board games", words: ["CHESS", "GO", "CHECKERS", "BACKGAMMON"] },
    { name: "Colours that are fruits", words: ["ORANGE", "LIME", "PLUM", "PEACH"] },
    { name: "___light", words: ["SPOT", "MOON", "FLASH", "HEAD"] },
  ],
  [
    { name: "Spices", words: ["CUMIN", "NUTMEG", "SAFFRON", "PAPRIKA"] },
    { name: "Olympic sports", words: ["FENCING", "ROWING", "JUDO", "DIVING"] },
    { name: "Has a shell", words: ["EGG", "SNAIL", "TORTOISE", "PEANUT"] },
    { name: "Hidden animals", words: ["SCATTER", "BEARD", "PANTRY", "GOATEE"] },
  ],
  [
    { name: "Metals", words: ["COPPER", "ZINC", "TIN", "NICKEL"] },
    { name: "Boats", words: ["CANOE", "YACHT", "FERRY", "BARGE"] },
    { name: "Keyboard keys", words: ["SHIFT", "ENTER", "ESCAPE", "TAB"] },
    { name: "Things you draw", words: ["CURTAINS", "BATH", "BREATH", "LOTS"] },
  ],
  [
    { name: "Planets", words: ["MARS", "VENUS", "SATURN", "MERCURY"] },
    { name: "Breakfast foods", words: ["TOAST", "CEREAL", "BACON", "PORRIDGE"] },
    { name: "Car parts", words: ["CLUTCH", "BUMPER", "BONNET", "EXHAUST"] },
    { name: "___pot", words: ["TEA", "JACK", "HOT", "CRACK"] },
  ],
  [
    { name: "Fruits", words: ["MANGO", "PEACH", "CHERRY", "LEMON"] },
    { name: "Sewing kit", words: ["NEEDLE", "THIMBLE", "BOBBIN", "SPOOL"] },
    { name: "Golf scores", words: ["BIRDIE", "EAGLE", "BOGEY", "PAR"] },
    { name: "___bag", words: ["HAND", "SAND", "BEAN", "AIR"] },
  ],
  [
    { name: "Cheeses", words: ["BRIE", "CHEDDAR", "GOUDA", "FETA"] },
    { name: "European capitals", words: ["OSLO", "ROME", "PARIS", "LISBON"] },
    { name: "Units of length", words: ["METRE", "INCH", "MILE", "YARD"] },
    { name: "Volcanoes", words: ["ETNA", "FUJI", "VESUVIUS", "KRAKATOA"] },
  ],
  [
    { name: "Sea creatures", words: ["SHARK", "WHALE", "SQUID", "OCTOPUS"] },
    { name: "Composers", words: ["BACH", "MOZART", "CHOPIN", "VERDI"] },
    { name: "Kitchen utensils", words: ["WHISK", "LADLE", "SPATULA", "PEELER"] },
    { name: "Hairstyles", words: ["BOB", "MOHAWK", "MULLET", "BUN"] },
  ],
  [
    { name: "Dinosaurs", words: ["TRICERATOPS", "DIPLODOCUS", "STEGOSAURUS", "VELOCIRAPTOR"] },
    { name: "Tools", words: ["HAMMER", "WRENCH", "CHISEL", "PLIERS"] },
    { name: "Shapes", words: ["OVAL", "PENTAGON", "TRIANGLE", "HEXAGON"] },
    { name: "___ dance", words: ["TAP", "BREAK", "LINE", "BELLY"] },
  ],
  [
    { name: "Desserts", words: ["TIRAMISU", "PAVLOVA", "SUNDAE", "CRUMBLE"] },
    { name: "Fictional detectives", words: ["POIROT", "MARPLE", "HOLMES", "MORSE"] },
    { name: "Teas", words: ["OOLONG", "MATCHA", "CHAI", "ROOIBOS"] },
    { name: "Famous bears", words: ["PADDINGTON", "BALOO", "POOH", "YOGI"] },
  ],
  [
    { name: "Insects", words: ["ANT", "BEETLE", "WASP", "MOTH"] },
    { name: "Martial arts", words: ["JUDO", "KARATE", "AIKIDO", "TAEKWONDO"] },
    { name: "Sports with a net", words: ["TENNIS", "VOLLEYBALL", "BADMINTON", "NETBALL"] },
    { name: "Things that are dealt", words: ["CARDS", "BLOW", "HAND", "DAMAGE"] },
  ],
  [
    { name: "Oceans", words: ["ATLANTIC", "PACIFIC", "INDIAN", "ARCTIC"] },
    { name: "Herbs", words: ["BASIL", "MINT", "THYME", "SAGE"] },
    { name: "Shades of red", words: ["CRIMSON", "SCARLET", "MAROON", "BURGUNDY"] },
    { name: "___proof", words: ["WATER", "BULLET", "FIRE", "SOUND"] },
  ],
  [
    { name: "Breads", words: ["BAGEL", "BRIOCHE", "CIABATTA", "NAAN"] },
    { name: "Footwear", words: ["SANDAL", "LOAFER", "CLOG", "SLIPPER"] },
    { name: "Constellations", words: ["ORION", "PEGASUS", "LYRA", "CASSIOPEIA"] },
    { name: "They bark", words: ["DOG", "SEAL", "FOX", "TREE"] },
  ],
  [
    { name: "Vegetables", words: ["CARROT", "LEEK", "PARSNIP", "CELERY"] },
    { name: "Nuts", words: ["ALMOND", "CASHEW", "PECAN", "PISTACHIO"] },
    { name: "Music terms", words: ["TEMPO", "FORTE", "ALLEGRO", "CRESCENDO"] },
    { name: "Starts with a body part", words: ["EARNEST", "HANDSOME", "LEGEND", "SHINDIG"] },
  ],
  [
    { name: "Scientists", words: ["NEWTON", "CURIE", "DARWIN", "EINSTEIN"] },
    { name: "Kitchen appliances", words: ["TOASTER", "BLENDER", "KETTLE", "OVEN"] },
    { name: "Wind instruments", words: ["FLUTE", "CLARINET", "BASSOON", "SAXOPHONE"] },
    { name: "___worm", words: ["BOOK", "SILK", "EARTH", "GLOW"] },
  ],
  [
    { name: "Salad", words: ["LETTUCE", "CUCUMBER", "RADISH", "TOMATO"] },
    { name: "Birds of prey", words: ["HAWK", "FALCON", "OSPREY", "KESTREL"] },
    { name: "Greek gods", words: ["ZEUS", "APOLLO", "HERMES", "ATHENA"] },
    { name: "Things you hatch", words: ["EGG", "PLAN", "PLOT", "SCHEME"] },
  ],
  [
    { name: "Snakes", words: ["COBRA", "PYTHON", "VIPER", "MAMBA"] },
    { name: "Rooms", words: ["ATTIC", "CELLAR", "KITCHEN", "PANTRY"] },
    { name: "Car makers", words: ["VOLVO", "FIAT", "SKODA", "TESLA"] },
    { name: "Spa treatments", words: ["SAUNA", "MASSAGE", "FACIAL", "MANICURE"] },
  ],
  [
    { name: "Writing tools", words: ["PEN", "PENCIL", "QUILL", "CRAYON"] },
    { name: "Islands", words: ["BALI", "CRETE", "JAVA", "CUBA"] },
    { name: "Grapes", words: ["MERLOT", "RIESLING", "SHIRAZ", "MALBEC"] },
    { name: "Things you pitch", words: ["TENT", "IDEA", "BALL", "ROOF"] },
  ],
  [
    { name: "Ways to laugh", words: ["GIGGLE", "CHUCKLE", "SNICKER", "CACKLE"] },
    { name: "Deserts", words: ["SAHARA", "GOBI", "KALAHARI", "ATACAMA"] },
    { name: "Parts of a ship", words: ["HULL", "MAST", "KEEL", "RUDDER"] },
    { name: "Fonts", words: ["ARIAL", "HELVETICA", "GARAMOND", "FUTURA"] },
  ],
  [
    { name: "Music genres", words: ["JAZZ", "BLUES", "REGGAE", "PUNK"] },
    { name: "Countries", words: ["PERU", "CHILE", "NEPAL", "TOGO"] },
    { name: "Tennis terms", words: ["LOVE", "DEUCE", "ACE", "LET"] },
    { name: "Knots", words: ["BOWLINE", "REEF", "GRANNY", "SHEEPSHANK"] },
  ],
  [
    { name: "Cocktails", words: ["MOJITO", "NEGRONI", "DAIQUIRI", "MARGARITA"] },
    { name: "Out at night", words: ["OWL", "BAT", "BADGER", "HEDGEHOG"] },
    { name: "Lakes", words: ["ERIE", "GENEVA", "TITICACA", "BAIKAL"] },
    { name: "___room", words: ["MUSH", "BALL", "BED", "STORE"] },
  ],
  [
    { name: "Children's games", words: ["TAG", "HOPSCOTCH", "LEAPFROG", "MARBLES"] },
    { name: "Rocks", words: ["GRANITE", "BASALT", "MARBLE", "SLATE"] },
    { name: "Sauces", words: ["PESTO", "SALSA", "AIOLI", "HOLLANDAISE"] },
    { name: "Fencing", words: ["FOIL", "EPEE", "SABRE", "LUNGE"] },
  ],
  [
    { name: "Clothing", words: ["BLAZER", "JUMPER", "PONCHO", "KIMONO"] },
    { name: "Office supplies", words: ["STAPLER", "BINDER", "MARKER", "PAPERCLIP"] },
    { name: "Moons", words: ["TITAN", "EUROPA", "IO", "PHOBOS"] },
    { name: "Hidden CAR", words: ["SCARF", "CARPET", "OSCAR", "VICAR"] },
  ],
  [
    { name: "Circus", words: ["CLOWN", "ACROBAT", "JUGGLER", "RINGMASTER"] },
    { name: "US coins", words: ["PENNY", "NICKEL", "DIME", "DOLLAR"] },
    { name: "Steak cuts", words: ["SIRLOIN", "RIBEYE", "RUMP", "FILLET"] },
    { name: "Moon phases", words: ["NEW", "FULL", "CRESCENT", "GIBBOUS"] },
  ],
  [
    { name: "Rodents", words: ["HAMSTER", "BEAVER", "SQUIRREL", "GERBIL"] },
    { name: "Bike parts", words: ["PEDAL", "SADDLE", "CHAIN", "SPOKE"] },
    { name: "Mountains", words: ["EVEREST", "ELBRUS", "DENALI", "KILIMANJARO"] },
    { name: "In a wallet", words: ["CASH", "RECEIPT", "CARD", "PHOTO"] },
  ],
  [
    { name: "Garden tools", words: ["RAKE", "HOE", "SPADE", "TROWEL"] },
    { name: "Soups", words: ["MINESTRONE", "GAZPACHO", "BORSCHT", "CHOWDER"] },
    { name: "Lizards", words: ["GECKO", "IGUANA", "CHAMELEON", "SKINK"] },
    { name: "___line", words: ["HEAD", "DEAD", "SKY", "PUNCH"] },
  ],
  [
    { name: "Flowers", words: ["TULIP", "DAISY", "ORCHID", "LILY"] },
    { name: "Fairy tales", words: ["CINDERELLA", "RAPUNZEL", "GOLDILOCKS", "PINOCCHIO"] },
    { name: "Have tusks", words: ["WALRUS", "NARWHAL", "ELEPHANT", "WARTHOG"] },
    { name: "Things you pop", words: ["BALLOON", "CORK", "QUESTION", "BUBBLE"] },
  ],
  [
    { name: "Potato dishes", words: ["MASH", "ROSTI", "GRATIN", "CHIPS"] },
    { name: "Dog commands", words: ["SIT", "STAY", "HEEL", "FETCH"] },
    { name: "At the hairdresser", words: ["PERM", "FRINGE", "PARTING", "HIGHLIGHTS"] },
    { name: "___stick", words: ["CHOP", "JOY", "LIP", "YARD"] },
  ],
  [
    { name: "School subjects", words: ["HISTORY", "BIOLOGY", "GEOGRAPHY", "CHEMISTRY"] },
    { name: "Seabirds", words: ["GULL", "PUFFIN", "TERN", "ALBATROSS"] },
    { name: "Ballet moves", words: ["PLIE", "PIROUETTE", "ARABESQUE", "JETE"] },
    { name: "Things you turn", words: ["PAGE", "CORNER", "TABLES", "TIDE"] },
  ],
  [
    { name: "Fast food", words: ["BURGER", "HOTDOG", "TACO", "KEBAB"] },
    { name: "Seasons", words: ["SPRING", "SUMMER", "AUTUMN", "WINTER"] },
    { name: "Have handles", words: ["MUG", "DOOR", "SUITCASE", "PAN"] },
    { name: "Things you jump", words: ["QUEUE", "GUN", "SHIP", "ROPE"] },
  ],
  [
    { name: "Cat breeds", words: ["SIAMESE", "PERSIAN", "BENGAL", "SPHYNX"] },
    { name: "Citrus", words: ["LIME", "CLEMENTINE", "GRAPEFRUIT", "KUMQUAT"] },
    { name: "Languages", words: ["HINDI", "SWAHILI", "BASQUE", "TAGALOG"] },
    { name: "Have scales", words: ["FISH", "PIANO", "MAP", "DRAGON"] },
  ],
  [
    { name: "Toys", words: ["YOYO", "KITE", "TEDDY", "RATTLE"] },
    { name: "Ice cream flavours", words: ["VANILLA", "PISTACHIO", "STRAWBERRY", "CARAMEL"] },
    { name: "Gym kit", words: ["TREADMILL", "KETTLEBELL", "DUMBBELL", "ROWER"] },
    { name: "___fall", words: ["WATER", "NIGHT", "LAND", "WIND"] },
  ],
];
