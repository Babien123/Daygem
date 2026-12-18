/**
 * Countries and the currency each one uses today, for Currency.
 *
 * Rules for every entry (checked by hand, keep them when adding more):
 *  - only sovereign countries with ONE official currency in everyday use. Left out on purpose:
 *    countries with two legal tenders or a currency in flux (Panama, El Salvador, Zimbabwe, Venezuela,
 *    Cuba, Bhutan, Lesotho, Namibia, Eswatini), countries whose currency is being renamed or reformed
 *    (Iran, Syria, the CFA franc countries), Bulgaria (switched to the euro in 2026, too fresh) and
 *    Cyprus (the north uses another currency);
 *  - `name` is the currency's own word as people say it in English, without the country adjective
 *    (that would give the answer away). `full` is shown after the answer;
 *  - `family` groups names that are the same word or the same root (krona, krone, króna, koruna are all
 *    "crown"; dinar and denar; riyal and rial). Two options in one round never share a family, so there is
 *    never a spelling trick, and a wrong option is never a currency the country uses;
 *  - `trap` is a tempting wrong answer (a neighbour's currency, the old national currency's modern
 *    namesake, or the euro for EU members that don't use it). It must be a `name` from this list whose
 *    family differs from the answer;
 *  - `unique` marks currencies used by exactly one country in the world (no other country, territory or
 *    co-circulation), so "which country uses it?" has one right answer. Only those are asked in reverse.
 */
export type Region = "europe" | "mideast" | "asia" | "africa" | "americas" | "oceania";
export interface Entry {
  country: string;
  name: string;
  full: string;
  code: string;
  family: string;
  region: Region;
  tier: 1 | 2 | 3;
  trap?: string;
  unique?: true;
}

type Row = [country: string, name: string, full: string, code: string, family: string, region: Region, tier: 1 | 2 | 3, trap?: string, unique?: true];

const ROWS: Row[] = [
  // Europe: the euro
  ["France", "Euro", "Euro", "EUR", "euro", "europe", 1],
  ["Germany", "Euro", "Euro", "EUR", "euro", "europe", 1, "Convertible mark"],
  ["Italy", "Euro", "Euro", "EUR", "euro", "europe", 1, "Lira"],
  ["Spain", "Euro", "Euro", "EUR", "euro", "europe", 1, "Peso"],
  ["Portugal", "Euro", "Euro", "EUR", "euro", "europe", 2, "Real"],
  ["Ireland", "Euro", "Euro", "EUR", "euro", "europe", 2, "Pound"],
  ["Netherlands", "Euro", "Euro", "EUR", "euro", "europe", 1],
  ["Belgium", "Euro", "Euro", "EUR", "euro", "europe", 2, "Franc"],
  ["Austria", "Euro", "Euro", "EUR", "euro", "europe", 2, "Franc"],
  ["Greece", "Euro", "Euro", "EUR", "euro", "europe", 1, "Lira"],
  ["Finland", "Euro", "Euro", "EUR", "euro", "europe", 2, "Krona"],
  ["Estonia", "Euro", "Euro", "EUR", "euro", "europe", 3, "Ruble"],
  ["Latvia", "Euro", "Euro", "EUR", "euro", "europe", 3, "Ruble"],
  ["Lithuania", "Euro", "Euro", "EUR", "euro", "europe", 3, "Złoty"],
  ["Slovakia", "Euro", "Euro", "EUR", "euro", "europe", 2, "Koruna"],
  ["Slovenia", "Euro", "Euro", "EUR", "euro", "europe", 3, "Dinar"],
  ["Croatia", "Euro", "Euro", "EUR", "euro", "europe", 2, "Dinar"],
  ["Malta", "Euro", "Euro", "EUR", "euro", "europe", 3, "Lira"],
  ["Luxembourg", "Euro", "Euro", "EUR", "euro", "europe", 2, "Franc"],
  ["Montenegro", "Euro", "Euro", "EUR", "euro", "europe", 3, "Dinar"],
  // Europe: everyone else
  ["United Kingdom", "Pound", "Pound sterling", "GBP", "pound", "europe", 1, "Euro"],
  ["Switzerland", "Franc", "Swiss franc", "CHF", "franc", "europe", 1, "Euro"],
  ["Sweden", "Krona", "Swedish krona", "SEK", "crown", "europe", 1, "Euro"],
  ["Norway", "Krone", "Norwegian krone", "NOK", "crown", "europe", 1, "Euro"],
  ["Denmark", "Krone", "Danish krone", "DKK", "crown", "europe", 1, "Euro"],
  ["Iceland", "Króna", "Icelandic króna", "ISK", "crown", "europe", 2, "Euro"],
  ["Poland", "Złoty", "Polish złoty", "PLN", "zloty", "europe", 1, "Euro", true],
  ["Czechia", "Koruna", "Czech koruna", "CZK", "crown", "europe", 2, "Euro"],
  ["Hungary", "Forint", "Hungarian forint", "HUF", "forint", "europe", 2, "Euro", true],
  ["Romania", "Leu", "Romanian leu", "RON", "leu", "europe", 2, "Euro"],
  ["Moldova", "Leu", "Moldovan leu", "MDL", "leu", "europe", 3, "Ruble"],
  ["Serbia", "Dinar", "Serbian dinar", "RSD", "dinar", "europe", 2, "Euro"],
  ["North Macedonia", "Denar", "Macedonian denar", "MKD", "dinar", "europe", 3, "Euro"],
  ["Albania", "Lek", "Albanian lek", "ALL", "lek", "europe", 3, "Euro", true],
  ["Bosnia and Herzegovina", "Convertible mark", "Bosnia and Herzegovina convertible mark", "BAM", "mark", "europe", 3, "Dinar", true],
  ["Ukraine", "Hryvnia", "Ukrainian hryvnia", "UAH", "hryvnia", "europe", 2, "Ruble", true],
  ["Russia", "Ruble", "Russian ruble", "RUB", "ruble", "europe", 1, "Hryvnia"],
  ["Belarus", "Ruble", "Belarusian ruble", "BYN", "ruble", "europe", 3, "Złoty"],
  ["Turkey", "Lira", "Turkish lira", "TRY", "lira", "europe", 1, "Euro"],
  // Caucasus and Central Asia
  ["Georgia", "Lari", "Georgian lari", "GEL", "lari", "asia", 3, "Ruble", true],
  ["Armenia", "Dram", "Armenian dram", "AMD", "dram", "asia", 3, "Lari", true],
  ["Azerbaijan", "Manat", "Azerbaijani manat", "AZN", "manat", "asia", 3, "Lira"],
  ["Kazakhstan", "Tenge", "Kazakhstani tenge", "KZT", "tenge", "asia", 3, "Ruble", true],
  ["Uzbekistan", "Som", "Uzbekistani som", "UZS", "som", "asia", 3, "Tenge"],
  // Middle East and North Africa
  ["Israel", "Shekel", "Israeli new shekel", "ILS", "shekel", "mideast", 2, "Pound"],
  ["Egypt", "Pound", "Egyptian pound", "EGP", "pound", "mideast", 2, "Dinar"],
  ["Saudi Arabia", "Riyal", "Saudi riyal", "SAR", "rial", "mideast", 2, "Dirham"],
  ["United Arab Emirates", "Dirham", "UAE dirham", "AED", "dirham", "mideast", 2, "Riyal"],
  ["Qatar", "Riyal", "Qatari riyal", "QAR", "rial", "mideast", 3, "Dirham"],
  ["Oman", "Rial", "Omani rial", "OMR", "rial", "mideast", 3, "Dirham"],
  ["Iraq", "Dinar", "Iraqi dinar", "IQD", "dinar", "mideast", 2, "Riyal"],
  ["Jordan", "Dinar", "Jordanian dinar", "JOD", "dinar", "mideast", 2, "Pound"],
  ["Kuwait", "Dinar", "Kuwaiti dinar", "KWD", "dinar", "mideast", 3, "Riyal"],
  ["Bahrain", "Dinar", "Bahraini dinar", "BHD", "dinar", "mideast", 3, "Riyal"],
  ["Lebanon", "Pound", "Lebanese pound", "LBP", "pound", "mideast", 3, "Dinar"],
  ["Morocco", "Dirham", "Moroccan dirham", "MAD", "dirham", "mideast", 2, "Dinar"],
  ["Algeria", "Dinar", "Algerian dinar", "DZD", "dinar", "mideast", 2, "Dirham"],
  ["Tunisia", "Dinar", "Tunisian dinar", "TND", "dinar", "mideast", 3, "Dirham"],
  // Asia
  ["Japan", "Yen", "Japanese yen", "JPY", "yen", "asia", 1, "Yuan (renminbi)", true],
  ["China", "Yuan (renminbi)", "Chinese yuan (renminbi)", "CNY", "yuan", "asia", 1, "Yen", true],
  ["South Korea", "Won", "South Korean won", "KRW", "won", "asia", 1, "Yen"],
  ["India", "Rupee", "Indian rupee", "INR", "rupee", "asia", 1, "Taka"],
  ["Pakistan", "Rupee", "Pakistani rupee", "PKR", "rupee", "asia", 2, "Afghani"],
  ["Sri Lanka", "Rupee", "Sri Lankan rupee", "LKR", "rupee", "asia", 2, "Taka"],
  ["Nepal", "Rupee", "Nepalese rupee", "NPR", "rupee", "asia", 3, "Taka"],
  ["Bangladesh", "Taka", "Bangladeshi taka", "BDT", "taka", "asia", 2, "Rupee", true],
  ["Thailand", "Baht", "Thai baht", "THB", "baht", "asia", 1, "Kip", true],
  ["Vietnam", "Đồng", "Vietnamese đồng", "VND", "dong", "asia", 2, "Riel", true],
  ["Indonesia", "Rupiah", "Indonesian rupiah", "IDR", "rupiah", "asia", 2, "Rupee", true],
  ["Malaysia", "Ringgit", "Malaysian ringgit", "MYR", "ringgit", "asia", 2, "Rupiah", true],
  ["Philippines", "Peso", "Philippine peso", "PHP", "peso", "asia", 2, "Rupiah"],
  ["Singapore", "Dollar", "Singapore dollar", "SGD", "dollar", "asia", 2, "Ringgit"],
  ["Cambodia", "Riel", "Cambodian riel", "KHR", "riel", "asia", 3, "Baht", true],
  ["Laos", "Kip", "Lao kip", "LAK", "kip", "asia", 3, "Baht", true],
  ["Myanmar", "Kyat", "Myanmar kyat", "MMK", "kyat", "asia", 3, "Taka", true],
  ["Mongolia", "Tögrög", "Mongolian tögrög", "MNT", "togrog", "asia", 3, "Yuan (renminbi)", true],
  ["Afghanistan", "Afghani", "Afghan afghani", "AFN", "afghani", "asia", 3, "Rupee", true],
  // Africa
  ["South Africa", "Rand", "South African rand", "ZAR", "rand", "africa", 1, "Dollar"],
  ["Nigeria", "Naira", "Nigerian naira", "NGN", "naira", "africa", 2, "Cedi", true],
  ["Ghana", "Cedi", "Ghanaian cedi", "GHS", "cedi", "africa", 2, "Naira", true],
  ["Kenya", "Shilling", "Kenyan shilling", "KES", "shilling", "africa", 2, "Rand"],
  ["Tanzania", "Shilling", "Tanzanian shilling", "TZS", "shilling", "africa", 3, "Kwacha"],
  ["Uganda", "Shilling", "Ugandan shilling", "UGX", "shilling", "africa", 3, "Birr"],
  ["Ethiopia", "Birr", "Ethiopian birr", "ETB", "birr", "africa", 2, "Shilling", true],
  ["Botswana", "Pula", "Botswana pula", "BWP", "pula", "africa", 3, "Rand", true],
  ["Zambia", "Kwacha", "Zambian kwacha", "ZMW", "kwacha", "africa", 3, "Rand"],
  ["Malawi", "Kwacha", "Malawian kwacha", "MWK", "kwacha", "africa", 3, "Metical"],
  ["Angola", "Kwanza", "Angolan kwanza", "AOA", "kwanza", "africa", 3, "Kwacha", true],
  ["Mozambique", "Metical", "Mozambican metical", "MZN", "metical", "africa", 3, "Rand", true],
  ["Madagascar", "Ariary", "Malagasy ariary", "MGA", "ariary", "africa", 3, "Franc", true],
  ["Rwanda", "Franc", "Rwandan franc", "RWF", "franc", "africa", 3, "Shilling"],
  // The Americas
  ["United States", "Dollar", "US dollar", "USD", "dollar", "americas", 1, "Peso"],
  ["Canada", "Dollar", "Canadian dollar", "CAD", "dollar", "americas", 1, "Pound"],
  ["Mexico", "Peso", "Mexican peso", "MXN", "peso", "americas", 1, "Dollar"],
  ["Brazil", "Real", "Brazilian real", "BRL", "real", "americas", 1, "Peso", true],
  ["Argentina", "Peso", "Argentine peso", "ARS", "peso", "americas", 1, "Real"],
  ["Chile", "Peso", "Chilean peso", "CLP", "peso", "americas", 2, "Sol"],
  ["Colombia", "Peso", "Colombian peso", "COP", "peso", "americas", 2, "Sol"],
  ["Peru", "Sol", "Peruvian sol", "PEN", "sol", "americas", 2, "Peso", true],
  ["Bolivia", "Boliviano", "Bolivian boliviano", "BOB", "boliviano", "americas", 3, "Peso", true],
  ["Paraguay", "Guaraní", "Paraguayan guaraní", "PYG", "guarani", "americas", 3, "Real", true],
  ["Uruguay", "Peso", "Uruguayan peso", "UYU", "peso", "americas", 3, "Real"],
  ["Ecuador", "Dollar", "US dollar", "USD", "dollar", "americas", 3, "Sol"],
  ["Guatemala", "Quetzal", "Guatemalan quetzal", "GTQ", "quetzal", "americas", 3, "Peso", true],
  ["Honduras", "Lempira", "Honduran lempira", "HNL", "lempira", "americas", 3, "Quetzal", true],
  ["Nicaragua", "Córdoba", "Nicaraguan córdoba", "NIO", "cordoba", "americas", 3, "Colón", true],
  ["Costa Rica", "Colón", "Costa Rican colón", "CRC", "colon", "americas", 3, "Córdoba"],
  ["Jamaica", "Dollar", "Jamaican dollar", "JMD", "dollar", "americas", 3, "Pound"],
  ["Dominican Republic", "Peso", "Dominican peso", "DOP", "peso", "americas", 3, "Dollar"],
  // Oceania
  ["Australia", "Dollar", "Australian dollar", "AUD", "dollar", "oceania", 1, "Pound"],
  ["New Zealand", "Dollar", "New Zealand dollar", "NZD", "dollar", "oceania", 2, "Pound"],
  ["Fiji", "Dollar", "Fijian dollar", "FJD", "dollar", "oceania", 3, "Pound"],
  ["Papua New Guinea", "Kina", "Papua New Guinean kina", "PGK", "kina", "oceania", 3, "Dollar", true],
];

export const ENTRIES: Entry[] = ROWS.map(([country, name, full, code, family, region, tier, trap, unique]) => ({
  country,
  name,
  full,
  code,
  family,
  region,
  tier,
  ...(trap ? { trap } : {}),
  ...(unique ? { unique } : {}),
}));

/** Every currency name with its family, once. */
export const NAMES: { name: string; family: string; region: Region }[] = [];
for (const e of ENTRIES) if (!NAMES.some((n) => n.name === e.name)) NAMES.push({ name: e.name, family: e.family, region: e.region });
