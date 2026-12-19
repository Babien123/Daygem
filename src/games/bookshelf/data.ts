/**
 * Bookshelf: creators and their famous works, and the pairs of creators that share a round.
 *
 * Rules for every entry (checked by hand, keep them when adding more):
 *  - each work is by that creator alone, with no serious dispute about attribution (no Salvator Mundi,
 *    no Toccata and Fugue in D minor) and no co-author (no Lennon–McCartney);
 *  - titles are the usual English titles, and no title appears twice in the whole list (so no "The
 *    Shining" for both Stephen King and Kubrick, no "Romeo and Juliet" for Tchaikovsky);
 *  - films are listed under the director, operas and ballets under the composer, novels and plays
 *    under the writer, paintings and sculptures under the artist;
 *  - a creator needs at least four works (a round takes at most three from one side);
 *  - pairs are two creators of the same field. Tier 1 pairs are easy to tell apart, tier 3 are the
 *    classic mix-ups (Monet and Manet, Tolstoy and Dostoevsky, Scorsese and Coppola).
 */
export type Field = "book" | "play" | "art" | "music" | "film";
export interface Creator {
  name: string;
  field: Field;
  works: string[];
}

export const CREATORS: Creator[] = [
  // Writers (novels, stories, poems)
  { name: "Jane Austen", field: "book", works: ["Pride and Prejudice", "Sense and Sensibility", "Emma", "Persuasion", "Mansfield Park", "Northanger Abbey"] },
  { name: "Charles Dickens", field: "book", works: ["Oliver Twist", "Great Expectations", "A Christmas Carol", "David Copperfield", "A Tale of Two Cities", "Bleak House", "Hard Times"] },
  { name: "Charlotte Brontë", field: "book", works: ["Jane Eyre", "Villette", "Shirley", "The Professor"] },
  { name: "Thomas Hardy", field: "book", works: ["Tess of the d'Urbervilles", "Far from the Madding Crowd", "Jude the Obscure", "The Mayor of Casterbridge", "The Return of the Native"] },
  { name: "George Eliot", field: "book", works: ["Middlemarch", "Silas Marner", "The Mill on the Floss", "Adam Bede", "Daniel Deronda"] },
  { name: "George Orwell", field: "book", works: ["Nineteen Eighty-Four", "Animal Farm", "Homage to Catalonia", "Down and Out in Paris and London", "Burmese Days", "The Road to Wigan Pier"] },
  { name: "Aldous Huxley", field: "book", works: ["Brave New World", "Island", "Crome Yellow", "The Doors of Perception", "Point Counter Point", "Eyeless in Gaza"] },
  { name: "J. R. R. Tolkien", field: "book", works: ["The Hobbit", "The Lord of the Rings", "The Silmarillion", "Farmer Giles of Ham", "The Children of Húrin"] },
  { name: "C. S. Lewis", field: "book", works: ["The Lion, the Witch and the Wardrobe", "Prince Caspian", "The Screwtape Letters", "Out of the Silent Planet", "The Magician's Nephew", "Mere Christianity"] },
  { name: "Leo Tolstoy", field: "book", works: ["War and Peace", "Anna Karenina", "The Death of Ivan Ilyich", "Resurrection", "The Kreutzer Sonata"] },
  { name: "Fyodor Dostoevsky", field: "book", works: ["Crime and Punishment", "The Brothers Karamazov", "The Idiot", "Notes from Underground", "Demons"] },
  { name: "Ernest Hemingway", field: "book", works: ["The Old Man and the Sea", "A Farewell to Arms", "For Whom the Bell Tolls", "The Sun Also Rises", "A Moveable Feast"] },
  { name: "F. Scott Fitzgerald", field: "book", works: ["The Great Gatsby", "Tender Is the Night", "This Side of Paradise", "The Beautiful and Damned", "The Curious Case of Benjamin Button"] },
  { name: "Mark Twain", field: "book", works: ["The Adventures of Tom Sawyer", "Adventures of Huckleberry Finn", "The Prince and the Pauper", "A Connecticut Yankee in King Arthur's Court", "Pudd'nhead Wilson"] },
  { name: "John Steinbeck", field: "book", works: ["Of Mice and Men", "The Grapes of Wrath", "East of Eden", "Cannery Row", "The Pearl", "Tortilla Flat"] },
  { name: "Agatha Christie", field: "book", works: ["Murder on the Orient Express", "Death on the Nile", "And Then There Were None", "The Murder of Roger Ackroyd", "The ABC Murders"] },
  { name: "Arthur Conan Doyle", field: "book", works: ["A Study in Scarlet", "The Hound of the Baskervilles", "The Sign of the Four", "The Lost World", "The Valley of Fear"] },
  { name: "H. G. Wells", field: "book", works: ["The War of the Worlds", "The Time Machine", "The Invisible Man", "The Island of Doctor Moreau", "The First Men in the Moon"] },
  { name: "Jules Verne", field: "book", works: ["Twenty Thousand Leagues Under the Seas", "Around the World in Eighty Days", "Journey to the Centre of the Earth", "From the Earth to the Moon", "The Mysterious Island"] },
  { name: "Victor Hugo", field: "book", works: ["Les Misérables", "The Hunchback of Notre-Dame", "Ninety-Three", "The Toilers of the Sea", "The Man Who Laughs"] },
  { name: "Alexandre Dumas", field: "book", works: ["The Three Musketeers", "The Count of Monte Cristo", "Twenty Years After", "Queen Margot", "The Black Tulip"] },
  { name: "Roald Dahl", field: "book", works: ["Charlie and the Chocolate Factory", "Matilda", "The BFG", "The Witches", "James and the Giant Peach", "Fantastic Mr Fox"] },
  { name: "Lewis Carroll", field: "book", works: ["Alice's Adventures in Wonderland", "Through the Looking-Glass", "The Hunting of the Snark", "Sylvie and Bruno", "Phantasmagoria"] },
  { name: "Stephen King", field: "book", works: ["It", "Carrie", "Misery", "Pet Sematary", "The Stand", "Salem's Lot"] },
  { name: "Virginia Woolf", field: "book", works: ["Mrs Dalloway", "To the Lighthouse", "Orlando", "The Waves", "A Room of One's Own"] },
  { name: "James Joyce", field: "book", works: ["Ulysses", "Dubliners", "A Portrait of the Artist as a Young Man", "Finnegans Wake", "Chamber Music"] },
  { name: "Gabriel García Márquez", field: "book", works: ["One Hundred Years of Solitude", "Love in the Time of Cholera", "Chronicle of a Death Foretold", "The Autumn of the Patriarch", "No One Writes to the Colonel"] },
  { name: "Franz Kafka", field: "book", works: ["The Metamorphosis", "The Trial", "The Castle", "Amerika", "In the Penal Colony"] },
  // Playwrights
  { name: "William Shakespeare", field: "play", works: ["Hamlet", "Macbeth", "Othello", "King Lear", "Romeo and Juliet", "A Midsummer Night's Dream", "The Tempest", "Twelfth Night"] },
  { name: "Christopher Marlowe", field: "play", works: ["Doctor Faustus", "Tamburlaine", "The Jew of Malta", "Edward II", "Dido, Queen of Carthage"] },
  { name: "Oscar Wilde", field: "play", works: ["The Importance of Being Earnest", "An Ideal Husband", "Lady Windermere's Fan", "Salome", "A Woman of No Importance"] },
  { name: "George Bernard Shaw", field: "play", works: ["Pygmalion", "Saint Joan", "Man and Superman", "Arms and the Man", "Major Barbara", "Mrs Warren's Profession"] },
  { name: "Arthur Miller", field: "play", works: ["Death of a Salesman", "The Crucible", "A View from the Bridge", "All My Sons", "After the Fall"] },
  { name: "Tennessee Williams", field: "play", works: ["A Streetcar Named Desire", "Cat on a Hot Tin Roof", "The Glass Menagerie", "Sweet Bird of Youth", "The Night of the Iguana"] },
  { name: "Henrik Ibsen", field: "play", works: ["A Doll's House", "Hedda Gabler", "Peer Gynt", "An Enemy of the People", "Ghosts", "The Wild Duck"] },
  { name: "Anton Chekhov", field: "play", works: ["The Seagull", "Uncle Vanya", "Three Sisters", "The Cherry Orchard", "Ivanov"] },
  { name: "Samuel Beckett", field: "play", works: ["Waiting for Godot", "Endgame", "Krapp's Last Tape", "Happy Days", "Not I"] },
  // Artists
  { name: "Claude Monet", field: "art", works: ["Impression, Sunrise", "Water Lilies", "Woman with a Parasol", "The Japanese Footbridge", "Haystacks", "Rouen Cathedral series"] },
  { name: "Édouard Manet", field: "art", works: ["Olympia", "The Luncheon on the Grass", "A Bar at the Folies-Bergère", "The Fifer", "The Execution of Emperor Maximilian"] },
  { name: "Vincent van Gogh", field: "art", works: ["The Starry Night", "Sunflowers", "The Potato Eaters", "Café Terrace at Night", "The Bedroom", "Wheatfield with Crows"] },
  { name: "Paul Gauguin", field: "art", works: ["Where Do We Come From? What Are We? Where Are We Going?", "Vision After the Sermon", "The Yellow Christ", "Spirit of the Dead Watching", "Tahitian Women on the Beach"] },
  { name: "Leonardo da Vinci", field: "art", works: ["Mona Lisa", "The Last Supper", "Vitruvian Man", "Lady with an Ermine", "The Virgin of the Rocks"] },
  { name: "Michelangelo", field: "art", works: ["David", "The Creation of Adam", "Pietà", "The Last Judgment", "Moses"] },
  { name: "Raphael", field: "art", works: ["The School of Athens", "Sistine Madonna", "The Transfiguration", "The Triumph of Galatea", "The Marriage of the Virgin"] },
  { name: "Pablo Picasso", field: "art", works: ["Guernica", "Les Demoiselles d'Avignon", "The Old Guitarist", "The Weeping Woman", "Girl before a Mirror"] },
  { name: "Salvador Dalí", field: "art", works: ["The Persistence of Memory", "Swans Reflecting Elephants", "Christ of Saint John of the Cross", "The Burning Giraffe", "Lobster Telephone"] },
  { name: "René Magritte", field: "art", works: ["The Son of Man", "The Treachery of Images", "Golconda", "The Lovers", "The Empire of Light"] },
  { name: "Rembrandt", field: "art", works: ["The Night Watch", "The Anatomy Lesson of Dr Nicolaes Tulp", "The Return of the Prodigal Son", "The Jewish Bride", "Syndics of the Drapers' Guild"] },
  { name: "Johannes Vermeer", field: "art", works: ["Girl with a Pearl Earring", "The Milkmaid", "View of Delft", "The Art of Painting", "The Little Street"] },
  { name: "Edvard Munch", field: "art", works: ["The Scream", "Madonna", "The Sick Child", "The Dance of Life", "Puberty"] },
  { name: "Gustav Klimt", field: "art", works: ["The Kiss", "Portrait of Adele Bloch-Bauer I", "The Tree of Life", "Judith and the Head of Holofernes", "Danaë"] },
  { name: "Andy Warhol", field: "art", works: ["Campbell's Soup Cans", "Marilyn Diptych", "Eight Elvises", "Shot Marilyns", "Brillo Box"] },
  { name: "Roy Lichtenstein", field: "art", works: ["Whaam!", "Drowning Girl", "Look Mickey", "Masterpiece", "In the Car"] },
  { name: "Frida Kahlo", field: "art", works: ["The Two Fridas", "Self-Portrait with Thorn Necklace and Hummingbird", "The Broken Column", "Henry Ford Hospital", "Diego and I"] },
  // Composers
  { name: "Ludwig van Beethoven", field: "music", works: ["Moonlight Sonata", "Für Elise", "Ode to Joy (Symphony No. 9)", "Fidelio", "Eroica Symphony", "Emperor Concerto"] },
  { name: "Wolfgang Amadeus Mozart", field: "music", works: ["The Magic Flute", "The Marriage of Figaro", "Don Giovanni", "Eine kleine Nachtmusik", "Jupiter Symphony", "Così fan tutte"] },
  { name: "Johann Sebastian Bach", field: "music", works: ["Brandenburg Concertos", "The Well-Tempered Clavier", "Goldberg Variations", "St Matthew Passion", "Mass in B minor"] },
  { name: "Pyotr Ilyich Tchaikovsky", field: "music", works: ["Swan Lake", "The Nutcracker", "The Sleeping Beauty", "1812 Overture", "Eugene Onegin"] },
  { name: "Giuseppe Verdi", field: "music", works: ["Aida", "La traviata", "Rigoletto", "Nabucco", "Il trovatore"] },
  { name: "Giacomo Puccini", field: "music", works: ["La bohème", "Tosca", "Madama Butterfly", "Turandot", "Gianni Schicchi"] },
  { name: "Richard Wagner", field: "music", works: ["The Ring of the Nibelung", "Tristan und Isolde", "Lohengrin", "Parsifal", "The Flying Dutchman", "Tannhäuser"] },
  { name: "Frédéric Chopin", field: "music", works: ["Minute Waltz", "Raindrop Prelude", "Revolutionary Étude", "Heroic Polonaise", "Fantaisie-Impromptu"] },
  { name: "Franz Liszt", field: "music", works: ["Hungarian Rhapsody No. 2", "Liebestraum No. 3", "La campanella", "Faust Symphony", "Transcendental Études"] },
  // Film directors
  { name: "Alfred Hitchcock", field: "film", works: ["Psycho", "Vertigo", "The Birds", "Rear Window", "North by Northwest", "Rebecca"] },
  { name: "Stanley Kubrick", field: "film", works: ["2001: A Space Odyssey", "A Clockwork Orange", "Dr. Strangelove", "Full Metal Jacket", "Barry Lyndon", "Eyes Wide Shut"] },
  { name: "Steven Spielberg", field: "film", works: ["Jaws", "E.T. the Extra-Terrestrial", "Jurassic Park", "Schindler's List", "Raiders of the Lost Ark", "Saving Private Ryan"] },
  { name: "James Cameron", field: "film", works: ["Titanic", "Avatar", "The Terminator", "Aliens", "Terminator 2: Judgment Day", "The Abyss"] },
  { name: "Ridley Scott", field: "film", works: ["Alien", "Blade Runner", "Gladiator", "Thelma & Louise", "The Martian", "Black Hawk Down"] },
  { name: "Christopher Nolan", field: "film", works: ["Inception", "Interstellar", "The Dark Knight", "Memento", "Dunkirk", "Oppenheimer"] },
  { name: "Quentin Tarantino", field: "film", works: ["Pulp Fiction", "Reservoir Dogs", "Kill Bill: Volume 1", "Django Unchained", "Inglourious Basterds", "Once Upon a Time in Hollywood"] },
  { name: "Martin Scorsese", field: "film", works: ["Taxi Driver", "Goodfellas", "Raging Bull", "The Departed", "The Wolf of Wall Street", "Casino"] },
  { name: "Francis Ford Coppola", field: "film", works: ["The Godfather", "Apocalypse Now", "The Conversation", "The Godfather Part II", "Bram Stoker's Dracula"] },
  { name: "Hayao Miyazaki", field: "film", works: ["Spirited Away", "My Neighbor Totoro", "Princess Mononoke", "Howl's Moving Castle", "Kiki's Delivery Service", "Ponyo"] },
];

/** [left, right, tier]. Same field, by creator name. */
export const PAIRS: [string, string, 1 | 2 | 3][] = [
  // Tier 1: easy to tell apart
  ["Jane Austen", "Charles Dickens", 1],
  ["J. R. R. Tolkien", "Roald Dahl", 1],
  ["Agatha Christie", "Stephen King", 1],
  ["William Shakespeare", "Arthur Miller", 1],
  ["Leonardo da Vinci", "Vincent van Gogh", 1],
  ["Pablo Picasso", "Rembrandt", 1],
  ["Alfred Hitchcock", "Steven Spielberg", 1],
  ["Christopher Nolan", "Hayao Miyazaki", 1],
  ["Ludwig van Beethoven", "Pyotr Ilyich Tchaikovsky", 1],
  ["Mark Twain", "Victor Hugo", 1],
  ["Andy Warhol", "Claude Monet", 1],
  ["James Cameron", "Quentin Tarantino", 1],
  // Tier 2: same era or style
  ["Ernest Hemingway", "John Steinbeck", 2],
  ["Agatha Christie", "Arthur Conan Doyle", 2],
  ["Lewis Carroll", "Roald Dahl", 2],
  ["Victor Hugo", "Alexandre Dumas", 2],
  ["Virginia Woolf", "James Joyce", 2],
  ["Franz Kafka", "Gabriel García Márquez", 2],
  ["Oscar Wilde", "William Shakespeare", 2],
  ["Henrik Ibsen", "Samuel Beckett", 2],
  ["Pablo Picasso", "Salvador Dalí", 2],
  ["Edvard Munch", "Gustav Klimt", 2],
  ["Frida Kahlo", "Salvador Dalí", 2],
  ["Wolfgang Amadeus Mozart", "Richard Wagner", 2],
  ["Johann Sebastian Bach", "Pyotr Ilyich Tchaikovsky", 2],
  ["Stanley Kubrick", "Steven Spielberg", 2],
  ["Ridley Scott", "Christopher Nolan", 2],
  ["Charles Dickens", "Thomas Hardy", 2],
  // Tier 3: the classic mix-ups
  ["Claude Monet", "Édouard Manet", 3],
  ["Leo Tolstoy", "Fyodor Dostoevsky", 3],
  ["George Orwell", "Aldous Huxley", 3],
  ["J. R. R. Tolkien", "C. S. Lewis", 3],
  ["H. G. Wells", "Jules Verne", 3],
  ["Jane Austen", "Charlotte Brontë", 3],
  ["Thomas Hardy", "George Eliot", 3],
  ["Ernest Hemingway", "F. Scott Fitzgerald", 3],
  ["Oscar Wilde", "George Bernard Shaw", 3],
  ["Arthur Miller", "Tennessee Williams", 3],
  ["Henrik Ibsen", "Anton Chekhov", 3],
  ["William Shakespeare", "Christopher Marlowe", 3],
  ["Vincent van Gogh", "Paul Gauguin", 3],
  ["Leonardo da Vinci", "Raphael", 3],
  ["Michelangelo", "Raphael", 3],
  ["Salvador Dalí", "René Magritte", 3],
  ["Rembrandt", "Johannes Vermeer", 3],
  ["Andy Warhol", "Roy Lichtenstein", 3],
  ["Giuseppe Verdi", "Giacomo Puccini", 3],
  ["Frédéric Chopin", "Franz Liszt", 3],
  ["Wolfgang Amadeus Mozart", "Ludwig van Beethoven", 3],
  ["Martin Scorsese", "Francis Ford Coppola", 3],
  ["James Cameron", "Ridley Scott", 3],
  ["Stanley Kubrick", "Alfred Hitchcock", 3],
];

export const FIELD_LABEL: Record<Field, string> = { book: "Books", play: "Plays", art: "Art", music: "Music", film: "Films" };

const SHORT: Record<string, string> = {
  "Vincent van Gogh": "van Gogh",
  "Leonardo da Vinci": "Leonardo",
  "Ludwig van Beethoven": "Beethoven",
  "Gabriel García Márquez": "García Márquez",
};
/** The name people use in a hurry: "Austen", "van Gogh", "Leonardo". */
export const shortName = (name: string) => SHORT[name] ?? name.split(" ").pop()!;
