/**
 * Landmarks: famous places, the country they are in and (when it's clear) the city.
 *
 * Rules for every entry (checked by hand, keep them when adding more):
 *  - the landmark lies wholly inside ONE country. Border landmarks (Niagara Falls, Iguazu Falls,
 *    Victoria Falls, Mount Everest, the Matterhorn, Mont Blanc) and places in disputed territory
 *    (Jerusalem, Tibet, Taiwan, Crimea) are left out on purpose;
 *  - no landmark whose name contains its country, and `city` only when the name doesn't contain it and
 *    the landmark is inside that city (a bridge: starts in it). Pena Palace is in Sintra, not Lisbon. Natural sites and
 *    places outside a big city have no `city` and skip the bonus step;
 *  - `trap` is a tempting wrong country (a neighbour, the country that gave it, the culture it's
 *    associated with). It must be in COUNTRIES and must not be where the landmark is;
 *  - city options come from CITIES of the same country: real, well-known cities, never the right one twice.
 */
export type Kind = "tower" | "bridge" | "temple" | "church" | "palace" | "statue" | "ruins" | "peak" | "water" | "museum" | "rock";
export type Region = "europe" | "mideast" | "africa" | "asia" | "americas" | "oceania";
export interface Landmark {
  name: string;
  kind: Kind;
  country: string;
  tier: 1 | 2 | 3;
  city?: string;
  trap?: string;
}

/** Countries that can be options, with their region (distractors come from the same region first). */
export const COUNTRIES: Record<string, Region> = {
  France: "europe", Italy: "europe", Spain: "europe", Portugal: "europe", "United Kingdom": "europe", Ireland: "europe",
  Germany: "europe", Austria: "europe", Switzerland: "europe", Belgium: "europe", Netherlands: "europe", Denmark: "europe",
  Sweden: "europe", Norway: "europe", Iceland: "europe", Greece: "europe", Czechia: "europe", Hungary: "europe",
  Poland: "europe", Croatia: "europe", Slovenia: "europe", Romania: "europe", Bulgaria: "europe", "Bosnia and Herzegovina": "europe",
  Russia: "europe", Ukraine: "europe", Turkey: "europe", "Vatican City": "europe",
  Egypt: "mideast", Jordan: "mideast", "United Arab Emirates": "mideast", "Saudi Arabia": "mideast", Qatar: "mideast", Iran: "mideast",
  Iraq: "mideast", Morocco: "mideast", Tunisia: "mideast", Lebanon: "mideast", Sudan: "mideast",
  "South Africa": "africa", Tanzania: "africa", Kenya: "africa", Ethiopia: "africa", Madagascar: "africa", Mozambique: "africa",
  India: "asia", Pakistan: "asia", Nepal: "asia", Bhutan: "asia", "Sri Lanka": "asia", China: "asia", Japan: "asia",
  "South Korea": "asia", Cambodia: "asia", Thailand: "asia", Vietnam: "asia", Malaysia: "asia", Singapore: "asia",
  Indonesia: "asia", Philippines: "asia", Myanmar: "asia", Uzbekistan: "asia",
  "United States": "americas", Canada: "americas", Mexico: "americas", Guatemala: "americas", Brazil: "americas",
  Argentina: "americas", Chile: "americas", Peru: "americas", Bolivia: "americas", Ecuador: "americas", Colombia: "americas",
  Venezuela: "americas",
  Australia: "oceania", "New Zealand": "oceania", Fiji: "oceania", "Papua New Guinea": "oceania",
};

/** Well-known cities per country, for the bonus "which city?" step. */
export const CITIES: Record<string, string[]> = {
  France: ["Paris", "Lyon", "Marseille", "Nice", "Bordeaux", "Toulouse"],
  Italy: ["Rome", "Milan", "Venice", "Florence", "Naples", "Turin"],
  Spain: ["Barcelona", "Madrid", "Seville", "Valencia", "Granada", "Bilbao"],
  Portugal: ["Lisbon", "Porto", "Coimbra", "Faro", "Sintra"],
  "United Kingdom": ["London", "Manchester", "Edinburgh", "Liverpool", "Birmingham"],
  Germany: ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne", "Dresden"],
  Austria: ["Vienna", "Salzburg", "Innsbruck", "Graz"],
  Switzerland: ["Lucerne", "Zurich", "Geneva", "Bern", "Basel"],
  Belgium: ["Brussels", "Antwerp", "Bruges", "Ghent"],
  Netherlands: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht"],
  Denmark: ["Copenhagen", "Aarhus", "Odense", "Aalborg"],
  Sweden: ["Stockholm", "Gothenburg", "Malmö", "Uppsala"],
  Greece: ["Athens", "Thessaloniki", "Patras", "Heraklion"],
  Czechia: ["Prague", "Brno", "Ostrava", "Plzeň"],
  Hungary: ["Budapest", "Debrecen", "Szeged", "Pécs"],
  Poland: ["Kraków", "Warsaw", "Gdańsk", "Wrocław"],
  "Bosnia and Herzegovina": ["Mostar", "Sarajevo", "Banja Luka", "Tuzla"],
  Russia: ["Moscow", "Saint Petersburg", "Kazan", "Novosibirsk"],
  Turkey: ["Istanbul", "Ankara", "Izmir", "Antalya"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah", "Al Ain"],
  Morocco: ["Casablanca", "Marrakesh", "Rabat", "Fez", "Tangier"],
  "South Africa": ["Cape Town", "Johannesburg", "Durban", "Pretoria"],
  India: ["Agra", "Delhi", "Mumbai", "Jaipur", "Amritsar", "Kolkata"],
  Pakistan: ["Lahore", "Karachi", "Islamabad", "Peshawar"],
  China: ["Beijing", "Shanghai", "Xi'an", "Guangzhou", "Shenzhen"],
  Japan: ["Kyoto", "Tokyo", "Osaka", "Nara", "Hiroshima"],
  "South Korea": ["Seoul", "Busan", "Incheon", "Daegu"],
  Thailand: ["Bangkok", "Chiang Mai", "Phuket", "Pattaya"],
  Malaysia: ["Kuala Lumpur", "Johor Bahru", "Malacca", "Kota Kinabalu"],
  Myanmar: ["Yangon", "Mandalay", "Naypyidaw"],
  Uzbekistan: ["Samarkand", "Tashkent", "Bukhara", "Khiva"],
  "United States": ["New York City", "San Francisco", "Los Angeles", "Seattle", "St. Louis", "Chicago", "Boston"],
  Canada: ["Toronto", "Quebec City", "Montreal", "Vancouver", "Ottawa"],
  Brazil: ["Rio de Janeiro", "São Paulo", "Brasília", "Salvador"],
  "New Zealand": ["Auckland", "Wellington", "Christchurch", "Queenstown"],
};

type Row = [name: string, kind: Kind, country: string, tier: 1 | 2 | 3, city?: string | null, trap?: string];

const ROWS: Row[] = [
  // Europe
  ["Eiffel Tower", "tower", "France", 1, "Paris"],
  ["Arc de Triomphe", "statue", "France", 1, "Paris", "Italy"],
  ["Louvre Museum", "museum", "France", 1, "Paris", "Italy"],
  ["Moulin Rouge", "museum", "France", 2, "Paris", "Belgium"],
  ["Palace of Versailles", "palace", "France", 1, null, "Austria"],
  ["Mont-Saint-Michel", "church", "France", 2, null, "United Kingdom"],
  ["Pont du Gard", "bridge", "France", 3, null, "Italy"],
  ["Colosseum", "ruins", "Italy", 1, "Rome", "Greece"],
  ["Trevi Fountain", "statue", "Italy", 2, "Rome", "Spain"],
  ["Leaning Tower of Pisa", "tower", "Italy", 1, null, "Spain"],
  ["Rialto Bridge", "bridge", "Italy", 2, "Venice", "France"],
  ["Ponte Vecchio", "bridge", "Italy", 2, "Florence", "Spain"],
  ["Pompeii", "ruins", "Italy", 1, null, "Greece"],
  ["Mount Etna", "peak", "Italy", 2, null, "Greece"],
  ["Cinque Terre", "water", "Italy", 3, null, "France"],
  ["Sistine Chapel", "church", "Vatican City", 3, null, "Italy"],
  ["Sagrada Família", "church", "Spain", 1, "Barcelona", "Italy"],
  ["Park Güell", "palace", "Spain", 3, "Barcelona", "Portugal"],
  ["Alhambra", "palace", "Spain", 2, "Granada", "Morocco"],
  ["Prado Museum", "museum", "Spain", 2, "Madrid", "Portugal"],
  ["Belém Tower", "tower", "Portugal", 2, "Lisbon", "Spain"],
  ["Pena Palace", "palace", "Portugal", 3, "Sintra", "Spain"],
  ["Big Ben", "tower", "United Kingdom", 1, "London", "Ireland"],
  ["Tower Bridge", "bridge", "United Kingdom", 1, "London", "Ireland"],
  ["Buckingham Palace", "palace", "United Kingdom", 1, "London", "Ireland"],
  ["Stonehenge", "ruins", "United Kingdom", 1, null, "Ireland"],
  ["Giant's Causeway", "rock", "United Kingdom", 3, null, "Ireland"],
  ["Cliffs of Moher", "rock", "Ireland", 2, null, "United Kingdom"],
  ["Brandenburg Gate", "statue", "Germany", 1, "Berlin", "Austria"],
  ["Neuschwanstein Castle", "palace", "Germany", 2, null, "Austria"],
  ["Zwinger Palace", "palace", "Germany", 3, "Dresden", "Austria"],
  ["Schönbrunn Palace", "palace", "Austria", 2, "Vienna", "Germany"],
  ["Hallstatt", "water", "Austria", 3, null, "Switzerland"],
  ["Chapel Bridge", "bridge", "Switzerland", 3, "Lucerne", "Germany"],
  ["Atomium", "tower", "Belgium", 2, "Brussels", "France"],
  ["Manneken Pis", "statue", "Belgium", 2, "Brussels", "Netherlands"],
  ["Anne Frank House", "museum", "Netherlands", 2, "Amsterdam", "Germany"],
  ["Kinderdijk windmills", "tower", "Netherlands", 3, null, "Belgium"],
  ["The Little Mermaid statue", "statue", "Denmark", 2, "Copenhagen", "Norway"],
  ["Vasa Museum", "museum", "Sweden", 3, "Stockholm", "Norway"],
  ["Geirangerfjord", "water", "Norway", 3, null, "Iceland"],
  ["Hallgrímskirkja", "church", "Iceland", 3, null, "Norway"],
  ["Acropolis", "ruins", "Greece", 1, "Athens", "Italy"],
  ["Meteora monasteries", "church", "Greece", 3, null, "Bulgaria"],
  ["Charles Bridge", "bridge", "Czechia", 2, "Prague", "Hungary"],
  ["Fisherman's Bastion", "palace", "Hungary", 3, "Budapest", "Austria"],
  ["Wawel Castle", "palace", "Poland", 3, "Kraków", "Czechia"],
  ["Plitvice Lakes", "water", "Croatia", 3, null, "Slovenia"],
  ["Lake Bled", "water", "Slovenia", 3, null, "Croatia"],
  ["Bran Castle", "palace", "Romania", 3, null, "Hungary"],
  ["Rila Monastery", "church", "Bulgaria", 3, null, "Greece"],
  ["Stari Most (the Old Bridge)", "bridge", "Bosnia and Herzegovina", 3, "Mostar", "Croatia"],
  ["Saint Basil's Cathedral", "church", "Russia", 1, "Moscow", "Ukraine"],
  ["Hermitage Museum", "museum", "Russia", 2, "Saint Petersburg", "Ukraine"],
  ["Hagia Sophia", "church", "Turkey", 1, "Istanbul", "Greece"],
  ["Ephesus", "ruins", "Turkey", 3, null, "Greece"],
  // Middle East and North Africa
  ["Pyramids of Giza", "ruins", "Egypt", 1, null, "Sudan"],
  ["Abu Simbel temples", "temple", "Egypt", 2, null, "Sudan"],
  ["Petra", "ruins", "Jordan", 1, null, "Egypt"],
  ["Burj Khalifa", "tower", "United Arab Emirates", 1, "Dubai", "Qatar"],
  ["Sheikh Zayed Grand Mosque", "temple", "United Arab Emirates", 2, "Abu Dhabi", "Saudi Arabia"],
  ["Persepolis", "ruins", "Iran", 3, null, "Iraq"],
  ["Hassan II Mosque", "temple", "Morocco", 3, "Casablanca", "Tunisia"],
  ["Ruins of Carthage", "ruins", "Tunisia", 3, null, "Lebanon"],
  // Africa
  ["Table Mountain", "peak", "South Africa", 2, "Cape Town"],
  ["Mount Kilimanjaro", "peak", "Tanzania", 1, null, "Kenya"],
  ["Rock-hewn churches of Lalibela", "church", "Ethiopia", 3, null, "Egypt"],
  ["Avenue of the Baobabs", "rock", "Madagascar", 3, null, "Mozambique"],
  // Asia
  ["Taj Mahal", "palace", "India", 1, "Agra", "Pakistan"],
  ["Golden Temple", "temple", "India", 2, "Amritsar", "Pakistan"],
  ["Badshahi Mosque", "temple", "Pakistan", 3, "Lahore", "India"],
  ["Sigiriya rock fortress", "rock", "Sri Lanka", 3, null, "India"],
  ["Tiger's Nest monastery", "temple", "Bhutan", 3, null, "Nepal"],
  ["Forbidden City", "palace", "China", 1, "Beijing", "Japan"],
  ["Terracotta Army", "statue", "China", 2, "Xi'an", "Japan"],
  ["Oriental Pearl Tower", "tower", "China", 3, "Shanghai", "Singapore"],
  ["Mount Fuji", "peak", "Japan", 1, null, "China"],
  ["Fushimi Inari Shrine", "temple", "Japan", 2, "Kyoto", "China"],
  ["Itsukushima Shrine", "temple", "Japan", 3, null, "South Korea"],
  ["Gyeongbokgung Palace", "palace", "South Korea", 3, "Seoul", "Japan"],
  ["Angkor Wat", "temple", "Cambodia", 1, null, "Thailand"],
  ["Wat Arun", "temple", "Thailand", 3, "Bangkok", "Cambodia"],
  ["Ha Long Bay", "water", "Vietnam", 2, null, "Thailand"],
  ["Petronas Towers", "tower", "Malaysia", 1, "Kuala Lumpur", "Singapore"],
  ["Marina Bay Sands", "tower", "Singapore", 2, null, "Malaysia"],
  ["Borobudur", "temple", "Indonesia", 2, null, "Cambodia"],
  ["Chocolate Hills", "rock", "Philippines", 3, null, "Indonesia"],
  ["Shwedagon Pagoda", "temple", "Myanmar", 3, "Yangon", "Thailand"],
  ["Registan", "museum", "Uzbekistan", 3, "Samarkand", "Iran"],
  // The Americas
  ["Statue of Liberty", "statue", "United States", 1, "New York City", "France"],
  ["Golden Gate Bridge", "bridge", "United States", 1, "San Francisco", "Canada"],
  ["Grand Canyon", "rock", "United States", 1, null, "Mexico"],
  ["Mount Rushmore", "statue", "United States", 2, null, "Canada"],
  ["Hollywood Sign", "statue", "United States", 2, "Los Angeles", "Canada"],
  ["Space Needle", "tower", "United States", 2, "Seattle", "Canada"],
  ["Gateway Arch", "statue", "United States", 3, "St. Louis", "Canada"],
  ["CN Tower", "tower", "Canada", 2, "Toronto", "United States"],
  ["Château Frontenac", "palace", "Canada", 3, "Quebec City", "France"],
  ["Chichén Itzá", "ruins", "Mexico", 2, null, "Guatemala"],
  ["Teotihuacan", "ruins", "Mexico", 3, null, "Peru"],
  ["Tikal", "ruins", "Guatemala", 3, null, "Mexico"],
  ["Christ the Redeemer", "statue", "Brazil", 1, "Rio de Janeiro", "Portugal"],
  ["Sugarloaf Mountain", "peak", "Brazil", 2, "Rio de Janeiro", "Argentina"],
  ["Machu Picchu", "ruins", "Peru", 1, null, "Bolivia"],
  ["Moai of Easter Island", "statue", "Chile", 2, null, "Peru"],
  ["Salar de Uyuni", "water", "Bolivia", 3, null, "Chile"],
  ["Perito Moreno Glacier", "peak", "Argentina", 3, null, "Chile"],
  ["Angel Falls", "water", "Venezuela", 3, null, "Colombia"],
  ["Galápagos Islands", "water", "Ecuador", 2, null, "Peru"],
  // Oceania
  ["Sydney Opera House", "museum", "Australia", 1, null, "New Zealand"],
  ["Uluru", "rock", "Australia", 1, null, "New Zealand"],
  ["Great Barrier Reef", "water", "Australia", 1, null, "Indonesia"],
  ["Twelve Apostles", "rock", "Australia", 3, null, "New Zealand"],
  ["Milford Sound", "water", "New Zealand", 2, null, "Australia"],
  ["Hobbiton movie set", "palace", "New Zealand", 2, null, "United Kingdom"],
  ["Sky Tower", "tower", "New Zealand", 3, "Auckland", "Australia"],
];

export const LANDMARKS: Landmark[] = ROWS.map(([name, kind, country, tier, city, trap]) => ({
  name,
  kind,
  country,
  tier,
  ...(city ? { city } : {}),
  ...(trap ? { trap } : {}),
}));

export const KIND_LABEL: Record<Kind, string> = {
  tower: "Tower",
  bridge: "Bridge",
  temple: "Temple, shrine or mosque",
  church: "Church or monastery",
  palace: "Palace or castle",
  statue: "Monument",
  ruins: "Ancient site",
  peak: "Mountain",
  water: "Water and coast",
  museum: "Building",
  rock: "Natural wonder",
};
