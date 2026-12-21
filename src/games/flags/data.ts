/**
 * Countries for the flag games: every UN member plus Vatican City.
 * `c` is the ISO 3166-1 alpha-2 code, which is also the flag file: public/flags/<c>.svg
 * (public-domain SVGs from the svg-country-flags package, true proportions; see scripts/build-flags.mjs).
 * `t` = how well known the flag is: 1 most people know it, 3 hard.
 * `island` = an island nation (all or nearly all of it on islands), for the Islands theme.
 * Taiwan, Palestine and Kosovo are left out to keep the list to undisputed UN-recognised states.
 */
export type Region = "europe" | "asia" | "africa" | "north-america" | "south-america" | "oceania";

export interface FlagCountry {
  c: string;
  name: string;
  region: Region;
  t: 1 | 2 | 3;
  island?: true;
}

const I = true as const;

export const FLAG_COUNTRIES: readonly FlagCountry[] = [
  // Europe
  { c: "al", name: "Albania", region: "europe", t: 2 },
  { c: "ad", name: "Andorra", region: "europe", t: 3 },
  { c: "at", name: "Austria", region: "europe", t: 2 },
  { c: "by", name: "Belarus", region: "europe", t: 3 },
  { c: "be", name: "Belgium", region: "europe", t: 1 },
  { c: "ba", name: "Bosnia and Herzegovina", region: "europe", t: 2 },
  { c: "bg", name: "Bulgaria", region: "europe", t: 2 },
  { c: "hr", name: "Croatia", region: "europe", t: 2 },
  { c: "cy", name: "Cyprus", region: "europe", t: 2, island: I },
  { c: "cz", name: "Czechia", region: "europe", t: 2 },
  { c: "dk", name: "Denmark", region: "europe", t: 1 },
  { c: "ee", name: "Estonia", region: "europe", t: 2 },
  { c: "fi", name: "Finland", region: "europe", t: 1 },
  { c: "fr", name: "France", region: "europe", t: 1 },
  { c: "de", name: "Germany", region: "europe", t: 1 },
  { c: "gr", name: "Greece", region: "europe", t: 1 },
  { c: "hu", name: "Hungary", region: "europe", t: 2 },
  { c: "is", name: "Iceland", region: "europe", t: 2, island: I },
  { c: "ie", name: "Ireland", region: "europe", t: 1, island: I },
  { c: "it", name: "Italy", region: "europe", t: 1 },
  { c: "lv", name: "Latvia", region: "europe", t: 3 },
  { c: "li", name: "Liechtenstein", region: "europe", t: 3 },
  { c: "lt", name: "Lithuania", region: "europe", t: 3 },
  { c: "lu", name: "Luxembourg", region: "europe", t: 3 },
  { c: "mt", name: "Malta", region: "europe", t: 2, island: I },
  { c: "md", name: "Moldova", region: "europe", t: 3 },
  { c: "mc", name: "Monaco", region: "europe", t: 3 },
  { c: "me", name: "Montenegro", region: "europe", t: 3 },
  { c: "nl", name: "Netherlands", region: "europe", t: 1 },
  { c: "mk", name: "North Macedonia", region: "europe", t: 2 },
  { c: "no", name: "Norway", region: "europe", t: 1 },
  { c: "pl", name: "Poland", region: "europe", t: 1 },
  { c: "pt", name: "Portugal", region: "europe", t: 1 },
  { c: "ro", name: "Romania", region: "europe", t: 2 },
  { c: "ru", name: "Russia", region: "europe", t: 1 },
  { c: "sm", name: "San Marino", region: "europe", t: 3 },
  { c: "rs", name: "Serbia", region: "europe", t: 3 },
  { c: "sk", name: "Slovakia", region: "europe", t: 3 },
  { c: "si", name: "Slovenia", region: "europe", t: 3 },
  { c: "es", name: "Spain", region: "europe", t: 1 },
  { c: "se", name: "Sweden", region: "europe", t: 1 },
  { c: "ch", name: "Switzerland", region: "europe", t: 1 },
  { c: "ua", name: "Ukraine", region: "europe", t: 1 },
  { c: "gb", name: "United Kingdom", region: "europe", t: 1, island: I },
  { c: "va", name: "Vatican City", region: "europe", t: 3 },

  // Asia (incl. the Middle East and the Caucasus)
  { c: "af", name: "Afghanistan", region: "asia", t: 3 },
  { c: "am", name: "Armenia", region: "asia", t: 3 },
  { c: "az", name: "Azerbaijan", region: "asia", t: 3 },
  { c: "bh", name: "Bahrain", region: "asia", t: 3, island: I },
  { c: "bd", name: "Bangladesh", region: "asia", t: 2 },
  { c: "bt", name: "Bhutan", region: "asia", t: 2 },
  { c: "bn", name: "Brunei", region: "asia", t: 3 },
  { c: "kh", name: "Cambodia", region: "asia", t: 2 },
  { c: "cn", name: "China", region: "asia", t: 1 },
  { c: "ge", name: "Georgia", region: "asia", t: 2 },
  { c: "in", name: "India", region: "asia", t: 1 },
  { c: "id", name: "Indonesia", region: "asia", t: 2, island: I },
  { c: "ir", name: "Iran", region: "asia", t: 2 },
  { c: "iq", name: "Iraq", region: "asia", t: 3 },
  { c: "il", name: "Israel", region: "asia", t: 1 },
  { c: "jp", name: "Japan", region: "asia", t: 1, island: I },
  { c: "jo", name: "Jordan", region: "asia", t: 3 },
  { c: "kz", name: "Kazakhstan", region: "asia", t: 2 },
  { c: "kw", name: "Kuwait", region: "asia", t: 3 },
  { c: "kg", name: "Kyrgyzstan", region: "asia", t: 3 },
  { c: "la", name: "Laos", region: "asia", t: 3 },
  { c: "lb", name: "Lebanon", region: "asia", t: 2 },
  { c: "my", name: "Malaysia", region: "asia", t: 2 },
  { c: "mv", name: "Maldives", region: "asia", t: 2, island: I },
  { c: "mn", name: "Mongolia", region: "asia", t: 3 },
  { c: "mm", name: "Myanmar", region: "asia", t: 3 },
  { c: "np", name: "Nepal", region: "asia", t: 1 },
  { c: "kp", name: "North Korea", region: "asia", t: 2 },
  { c: "om", name: "Oman", region: "asia", t: 3 },
  { c: "pk", name: "Pakistan", region: "asia", t: 2 },
  { c: "ph", name: "Philippines", region: "asia", t: 2, island: I },
  { c: "qa", name: "Qatar", region: "asia", t: 3 },
  { c: "sa", name: "Saudi Arabia", region: "asia", t: 2 },
  { c: "sg", name: "Singapore", region: "asia", t: 2, island: I },
  { c: "kr", name: "South Korea", region: "asia", t: 1 },
  { c: "lk", name: "Sri Lanka", region: "asia", t: 3, island: I },
  { c: "sy", name: "Syria", region: "asia", t: 3 },
  { c: "tj", name: "Tajikistan", region: "asia", t: 3 },
  { c: "th", name: "Thailand", region: "asia", t: 2 },
  { c: "tl", name: "Timor-Leste", region: "asia", t: 3 },
  { c: "tr", name: "Turkey", region: "asia", t: 1 },
  { c: "tm", name: "Turkmenistan", region: "asia", t: 3 },
  { c: "ae", name: "United Arab Emirates", region: "asia", t: 2 },
  { c: "uz", name: "Uzbekistan", region: "asia", t: 3 },
  { c: "vn", name: "Vietnam", region: "asia", t: 1 },
  { c: "ye", name: "Yemen", region: "asia", t: 3 },

  // Africa
  { c: "dz", name: "Algeria", region: "africa", t: 2 },
  { c: "ao", name: "Angola", region: "africa", t: 3 },
  { c: "bj", name: "Benin", region: "africa", t: 3 },
  { c: "bw", name: "Botswana", region: "africa", t: 3 },
  { c: "bf", name: "Burkina Faso", region: "africa", t: 3 },
  { c: "bi", name: "Burundi", region: "africa", t: 3 },
  { c: "cv", name: "Cape Verde", region: "africa", t: 3, island: I },
  { c: "cm", name: "Cameroon", region: "africa", t: 3 },
  { c: "cf", name: "Central African Republic", region: "africa", t: 3 },
  { c: "td", name: "Chad", region: "africa", t: 3 },
  { c: "km", name: "Comoros", region: "africa", t: 3, island: I },
  { c: "cg", name: "Congo", region: "africa", t: 3 },
  { c: "cd", name: "DR Congo", region: "africa", t: 3 },
  { c: "ci", name: "Ivory Coast", region: "africa", t: 2 },
  { c: "dj", name: "Djibouti", region: "africa", t: 3 },
  { c: "eg", name: "Egypt", region: "africa", t: 2 },
  { c: "gq", name: "Equatorial Guinea", region: "africa", t: 3 },
  { c: "er", name: "Eritrea", region: "africa", t: 3 },
  { c: "sz", name: "Eswatini", region: "africa", t: 3 },
  { c: "et", name: "Ethiopia", region: "africa", t: 2 },
  { c: "ga", name: "Gabon", region: "africa", t: 3 },
  { c: "gm", name: "Gambia", region: "africa", t: 3 },
  { c: "gh", name: "Ghana", region: "africa", t: 2 },
  { c: "gn", name: "Guinea", region: "africa", t: 3 },
  { c: "gw", name: "Guinea-Bissau", region: "africa", t: 3 },
  { c: "ke", name: "Kenya", region: "africa", t: 2 },
  { c: "ls", name: "Lesotho", region: "africa", t: 3 },
  { c: "lr", name: "Liberia", region: "africa", t: 3 },
  { c: "ly", name: "Libya", region: "africa", t: 3 },
  { c: "mg", name: "Madagascar", region: "africa", t: 3, island: I },
  { c: "mw", name: "Malawi", region: "africa", t: 3 },
  { c: "ml", name: "Mali", region: "africa", t: 3 },
  { c: "mr", name: "Mauritania", region: "africa", t: 3 },
  { c: "mu", name: "Mauritius", region: "africa", t: 3, island: I },
  { c: "ma", name: "Morocco", region: "africa", t: 2 },
  { c: "mz", name: "Mozambique", region: "africa", t: 3 },
  { c: "na", name: "Namibia", region: "africa", t: 3 },
  { c: "ne", name: "Niger", region: "africa", t: 3 },
  { c: "ng", name: "Nigeria", region: "africa", t: 2 },
  { c: "rw", name: "Rwanda", region: "africa", t: 3 },
  { c: "st", name: "São Tomé and Príncipe", region: "africa", t: 3, island: I },
  { c: "sn", name: "Senegal", region: "africa", t: 3 },
  { c: "sc", name: "Seychelles", region: "africa", t: 3, island: I },
  { c: "sl", name: "Sierra Leone", region: "africa", t: 3 },
  { c: "so", name: "Somalia", region: "africa", t: 2 },
  { c: "za", name: "South Africa", region: "africa", t: 1 },
  { c: "ss", name: "South Sudan", region: "africa", t: 3 },
  { c: "sd", name: "Sudan", region: "africa", t: 3 },
  { c: "tz", name: "Tanzania", region: "africa", t: 3 },
  { c: "tg", name: "Togo", region: "africa", t: 3 },
  { c: "tn", name: "Tunisia", region: "africa", t: 2 },
  { c: "ug", name: "Uganda", region: "africa", t: 3 },
  { c: "zm", name: "Zambia", region: "africa", t: 3 },
  { c: "zw", name: "Zimbabwe", region: "africa", t: 3 },

  // North America, Central America and the Caribbean
  { c: "ag", name: "Antigua and Barbuda", region: "north-america", t: 3, island: I },
  { c: "bs", name: "Bahamas", region: "north-america", t: 3, island: I },
  { c: "bb", name: "Barbados", region: "north-america", t: 2, island: I },
  { c: "bz", name: "Belize", region: "north-america", t: 3 },
  { c: "ca", name: "Canada", region: "north-america", t: 1 },
  { c: "cr", name: "Costa Rica", region: "north-america", t: 2 },
  { c: "cu", name: "Cuba", region: "north-america", t: 2, island: I },
  { c: "dm", name: "Dominica", region: "north-america", t: 3, island: I },
  { c: "do", name: "Dominican Republic", region: "north-america", t: 3, island: I },
  { c: "sv", name: "El Salvador", region: "north-america", t: 3 },
  { c: "gd", name: "Grenada", region: "north-america", t: 3, island: I },
  { c: "gt", name: "Guatemala", region: "north-america", t: 3 },
  { c: "ht", name: "Haiti", region: "north-america", t: 3, island: I },
  { c: "hn", name: "Honduras", region: "north-america", t: 3 },
  { c: "jm", name: "Jamaica", region: "north-america", t: 1, island: I },
  { c: "mx", name: "Mexico", region: "north-america", t: 1 },
  { c: "ni", name: "Nicaragua", region: "north-america", t: 3 },
  { c: "pa", name: "Panama", region: "north-america", t: 2 },
  { c: "kn", name: "Saint Kitts and Nevis", region: "north-america", t: 3, island: I },
  { c: "lc", name: "Saint Lucia", region: "north-america", t: 3, island: I },
  { c: "vc", name: "Saint Vincent and the Grenadines", region: "north-america", t: 3, island: I },
  { c: "tt", name: "Trinidad and Tobago", region: "north-america", t: 2, island: I },
  { c: "us", name: "United States", region: "north-america", t: 1 },

  // South America
  { c: "ar", name: "Argentina", region: "south-america", t: 1 },
  { c: "bo", name: "Bolivia", region: "south-america", t: 3 },
  { c: "br", name: "Brazil", region: "south-america", t: 1 },
  { c: "cl", name: "Chile", region: "south-america", t: 2 },
  { c: "co", name: "Colombia", region: "south-america", t: 2 },
  { c: "ec", name: "Ecuador", region: "south-america", t: 3 },
  { c: "gy", name: "Guyana", region: "south-america", t: 3 },
  { c: "py", name: "Paraguay", region: "south-america", t: 3 },
  { c: "pe", name: "Peru", region: "south-america", t: 2 },
  { c: "sr", name: "Suriname", region: "south-america", t: 3 },
  { c: "uy", name: "Uruguay", region: "south-america", t: 2 },
  { c: "ve", name: "Venezuela", region: "south-america", t: 2 },

  // Oceania
  { c: "au", name: "Australia", region: "oceania", t: 1 },
  { c: "fj", name: "Fiji", region: "oceania", t: 2, island: I },
  { c: "ki", name: "Kiribati", region: "oceania", t: 3, island: I },
  { c: "mh", name: "Marshall Islands", region: "oceania", t: 3, island: I },
  { c: "fm", name: "Micronesia", region: "oceania", t: 3, island: I },
  { c: "nr", name: "Nauru", region: "oceania", t: 3, island: I },
  { c: "nz", name: "New Zealand", region: "oceania", t: 1, island: I },
  { c: "pw", name: "Palau", region: "oceania", t: 3, island: I },
  { c: "pg", name: "Papua New Guinea", region: "oceania", t: 2 },
  { c: "ws", name: "Samoa", region: "oceania", t: 3, island: I },
  { c: "sb", name: "Solomon Islands", region: "oceania", t: 3, island: I },
  { c: "to", name: "Tonga", region: "oceania", t: 3, island: I },
  { c: "tv", name: "Tuvalu", region: "oceania", t: 3, island: I },
  { c: "vu", name: "Vanuatu", region: "oceania", t: 3, island: I },
];

/**
 * Flags people mix up. Used as decoys (the fun part: the wrong answer is the one that looks right)
 * and as the pool for the Lookalikes theme. Every code must be in FLAG_COUNTRIES (tested).
 */
export const LOOKALIKES: readonly (readonly string[])[] = [
  ["td", "ro", "ad", "md"], // blue-yellow-red verticals
  ["id", "mc", "pl", "sg"], // red over white
  ["ie", "ci", "it", "mx"], // green-white-orange/red
  ["nl", "lu", "fr", "hr", "py"], // red-white-blue
  ["ru", "si", "sk", "rs"], // white-blue-red with or without a crest
  ["au", "nz", "fj", "tv"], // Union Jack + stars
  ["sn", "ml", "gn", "cm"], // green-yellow-red verticals
  ["gh", "bo", "lt", "et"], // red-yellow-green
  ["no", "is", "fi", "se", "dk"], // Nordic crosses
  ["co", "ec", "ve"], // yellow-blue-red
  ["hn", "ni", "sv", "gt", "ar"], // blue-white-blue
  ["eg", "sy", "iq", "ye"], // red-white-black
  ["jo", "sd", "kw", "ae"], // pan-Arab with a triangle
  ["at", "lv", "lb"], // red-white-red
  ["be", "de", "ug"], // black-yellow-red
  ["hu", "bg", "tj", "ir"], // horizontal tricolours with green
  ["cz", "ph", "cu", "bs"], // triangle at the hoist
  ["qa", "bh"], // serrated white band
  ["bd", "jp", "pw", "la"], // a disc
  ["us", "lr", "my"], // stripes and a canton
  ["ne", "in"], // orange-white-green with a disc
  ["tr", "tn", "dz", "pk", "mv"], // crescent and star
  ["cr", "th", "kp"], // red-white-blue horizontals
  ["ga", "sl", "rw"], // green-yellow-blue / green-white-blue
  ["ee", "bw", "sm"], // light blue
  ["kn", "tz", "cd", "sb"], // diagonal band
];
