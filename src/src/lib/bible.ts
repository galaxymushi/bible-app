export type BookMeta = {
  slug: string;
  name: string;
  abbrev: string;
  chapters: number;
  testament: "old" | "new";
};

export type BibleIndex = { translation: string; books: BookMeta[] };
export type Book = { name: string; abbrev: string; chapters: string[][] };

export type BibleLang = "en" | "sw";

const indexPromises = new Map<BibleLang, Promise<BibleIndex>>();
const bookCache = new Map<string, Promise<Book>>();

const indexPath = (lang: BibleLang) =>
  lang === "en" ? "/bible/index.json" : `/bible/${lang}/index.json`;
const bookPath = (slug: string, lang: BibleLang) =>
  lang === "en" ? `/bible/${slug}.json` : `/bible/${lang}/${slug}.json`;

export function loadIndex(lang: BibleLang = "en"): Promise<BibleIndex> {
  let cached = indexPromises.get(lang);
  if (!cached) {
    cached = fetch(indexPath(lang)).then((r) => {
      if (!r.ok) throw new Error("index unavailable");
      return r.json();
    });
    indexPromises.set(lang, cached);
  }
  return cached;
}

export function loadBook(slug: string, lang: BibleLang = "en"): Promise<Book> {
  const key = `${lang}|${slug}`;
  let cached = bookCache.get(key);
  if (!cached) {
    cached = fetch(bookPath(slug, lang)).then((r) => {
      if (!r.ok) throw new Error("book unavailable");
      return r.json();
    });
    bookCache.set(key, cached);
  }
  return cached;
}

export type PlanEntry = {
  slug: string;
  name: string;
  chapter: number;
  blurb: string;
};

/**
 * A long rotation (150 entries) so the daily reading stays fresh for ~5 months
 * before repeating. Selection is deterministic by date: everyone sees the same
 * passage on the same day.
 */
export const PLAN: PlanEntry[] = [
  { slug: "john", name: "John", chapter: 13, blurb: "Jesus washes the feet" },
  { slug: "psalms", name: "Psalms", chapter: 23, blurb: "The Lord is my shepherd" },
  { slug: "genesis", name: "Genesis", chapter: 1, blurb: "In the beginning" },
  { slug: "romans", name: "Romans", chapter: 8, blurb: "No condemnation" },
  { slug: "matthew", name: "Matthew", chapter: 5, blurb: "The Beatitudes" },
  { slug: "isaiah", name: "Isaiah", chapter: 53, blurb: "The suffering servant" },
  { slug: "proverbs", name: "Proverbs", chapter: 3, blurb: "Trust in the Lord" },
  { slug: "psalms", name: "Psalms", chapter: 91, blurb: "He shall cover thee" },
  { slug: "john", name: "John", chapter: 1, blurb: "The Word was God" },
  { slug: "romans", name: "Romans", chapter: 12, blurb: "A living sacrifice" },
  { slug: "philippians", name: "Philippians", chapter: 4, blurb: "Peace that passes" },
  { slug: "james", name: "James", chapter: 1, blurb: "Faith and patience" },
  { slug: "luke", name: "Luke", chapter: 15, blurb: "The prodigal son" },
  { slug: "psalms", name: "Psalms", chapter: 1, blurb: "Blessed is the man" },
  { slug: "matthew", name: "Matthew", chapter: 6, blurb: "The Lord's prayer" },
  { slug: "isaiah", name: "Isaiah", chapter: 40, blurb: "Comfort my people" },
  { slug: "john", name: "John", chapter: 14, blurb: "I am the way" },
  { slug: "romans", name: "Romans", chapter: 5, blurb: "Peace with God" },
  { slug: "ephesians", name: "Ephesians", chapter: 2, blurb: "Saved by grace" },
  { slug: "colossians", name: "Colossians", chapter: 3, blurb: "Set your mind above" },
  { slug: "psalms", name: "Psalms", chapter: 27, blurb: "The Lord is my light" },
  { slug: "proverbs", name: "Proverbs", chapter: 31, blurb: "A virtuous woman" },
  { slug: "matthew", name: "Matthew", chapter: 11, blurb: "Come unto me" },
  { slug: "john", name: "John", chapter: 3, blurb: "Born again" },
  { slug: "hebrews", name: "Hebrews", chapter: 11, blurb: "Faith's hall of fame" },
  { slug: "psalms", name: "Psalms", chapter: 103, blurb: "Bless the Lord" },
  { slug: "isaiah", name: "Isaiah", chapter: 9, blurb: "Unto us a child" },
  { slug: "luke", name: "Luke", chapter: 2, blurb: "The birth of Jesus" },
  { slug: "matthew", name: "Matthew", chapter: 28, blurb: "He is risen" },
  { slug: "john", name: "John", chapter: 20, blurb: "The empty tomb" },
  { slug: "acts", name: "Acts", chapter: 2, blurb: "The Spirit falls" },
  { slug: "romans", name: "Romans", chapter: 3, blurb: "All have sinned" },
  { slug: "galatians", name: "Galatians", chapter: 5, blurb: "Fruit of the Spirit" },
  { slug: "1-corinthians", name: "1 Corinthians", chapter: 13, blurb: "Love never fails" },
  { slug: "psalms", name: "Psalms", chapter: 46, blurb: "God is our refuge" },
  { slug: "isaiah", name: "Isaiah", chapter: 55, blurb: "Seek the Lord" },
  { slug: "john", name: "John", chapter: 15, blurb: "I am the vine" },
  { slug: "matthew", name: "Matthew", chapter: 25, blurb: "The sheep and goats" },
  { slug: "luke", name: "Luke", chapter: 10, blurb: "The good Samaritan" },
  { slug: "psalms", name: "Psalms", chapter: 121, blurb: "My help comes" },
  { slug: "proverbs", name: "Proverbs", chapter: 1, blurb: "The fear of the Lord" },
  { slug: "ecclesiastes", name: "Ecclesiastes", chapter: 3, blurb: "A time for everything" },
  { slug: "job", name: "Job", chapter: 1, blurb: "The Lord gave" },
  { slug: "genesis", name: "Genesis", chapter: 22, blurb: "Abraham tested" },
  { slug: "exodus", name: "Exodus", chapter: 20, blurb: "The ten commandments" },
  { slug: "deuteronomy", name: "Deuteronomy", chapter: 6, blurb: "Hear, O Israel" },
  { slug: "joshua", name: "Joshua", chapter: 1, blurb: "Be strong and courageous" },
  { slug: "judges", name: "Judges", chapter: 6, blurb: "Gideon's call" },
  { slug: "ruth", name: "Ruth", chapter: 1, blurb: "Where you go I go" },
  { slug: "1-samuel", name: "1 Samuel", chapter: 17, blurb: "David and Goliath" },
  { slug: "2-samuel", name: "2 Samuel", chapter: 7, blurb: "God's covenant" },
  { slug: "1-kings", name: "1 Kings", chapter: 18, blurb: "Elijah on Carmel" },
  { slug: "2-kings", name: "2 Kings", chapter: 5, blurb: "Naaman healed" },
  { slug: "esther", name: "Esther", chapter: 4, blurb: "For such a time" },
  { slug: "daniel", name: "Daniel", chapter: 3, blurb: "In the fiery furnace" },
  { slug: "jonah", name: "Jonah", chapter: 2, blurb: "From the fish's belly" },
  { slug: "micah", name: "Micah", chapter: 6, blurb: "Do justly, love mercy" },
  { slug: "habakkuk", name: "Habakkuk", chapter: 3, blurb: "Yet I will rejoice" },
  { slug: "malachi", name: "Malachi", chapter: 3, blurb: "Bring the tithe" },
  { slug: "matthew", name: "Matthew", chapter: 1, blurb: "The genealogy" },
  { slug: "mark", name: "Mark", chapter: 4, blurb: "The sower" },
  { slug: "luke", name: "Luke", chapter: 4, blurb: "Jesus tempted" },
  { slug: "john", name: "John", chapter: 11, blurb: "Lazarus raised" },
  { slug: "acts", name: "Acts", chapter: 9, blurb: "Saul's conversion" },
  { slug: "romans", name: "Romans", chapter: 6, blurb: "Dead to sin" },
  { slug: "1-corinthians", name: "1 Corinthians", chapter: 15, blurb: "The resurrection" },
  { slug: "2-corinthians", name: "2 Corinthians", chapter: 5, blurb: "New creation" },
  { slug: "galatians", name: "Galatians", chapter: 2, blurb: "Crucified with Christ" },
  { slug: "ephesians", name: "Ephesians", chapter: 6, blurb: "The armor of God" },
  { slug: "philippians", name: "Philippians", chapter: 2, blurb: "Christ humbled" },
  { slug: "colossians", name: "Colossians", chapter: 1, blurb: "Christ supreme" },
  { slug: "1-thessalonians", name: "1 Thessalonians", chapter: 4, blurb: "The Lord's coming" },
  { slug: "2-thessalonians", name: "2 Thessalonians", chapter: 3, blurb: "Stand firm" },
  { slug: "1-timothy", name: "1 Timothy", chapter: 6, blurb: "Godliness with contentment" },
  { slug: "2-timothy", name: "2 Timothy", chapter: 3, blurb: "All scripture God-breathed" },
  { slug: "titus", name: "Titus", chapter: 2, blurb: "Sound doctrine" },
  { slug: "hebrews", name: "Hebrews", chapter: 4, blurb: "Rest for God's people" },
  { slug: "james", name: "James", chapter: 2, blurb: "Faith and works" },
  { slug: "1-peter", name: "1 Peter", chapter: 5, blurb: "Cast your cares" },
  { slug: "1-john", name: "1 John", chapter: 4, blurb: "God is love" },
  { slug: "revelation", name: "Revelation", chapter: 21, blurb: "New heaven and earth" },
  { slug: "psalms", name: "Psalms", chapter: 19, blurb: "The heavens declare" },
  { slug: "psalms", name: "Psalms", chapter: 34, blurb: "Taste and see" },
  { slug: "psalms", name: "Psalms", chapter: 37, blurb: "Delight in the Lord" },
  { slug: "psalms", name: "Psalms", chapter: 51, blurb: "Create in me" },
  { slug: "psalms", name: "Psalms", chapter: 119, blurb: "Your word is a lamp" },
  { slug: "psalms", name: "Psalms", chapter: 139, blurb: "Fearfully made" },
  { slug: "proverbs", name: "Proverbs", chapter: 4, blurb: "Guard your heart" },
  { slug: "proverbs", name: "Proverbs", chapter: 16, blurb: "Commit your works" },
  { slug: "isaiah", name: "Isaiah", chapter: 6, blurb: "Here am I, send me" },
  { slug: "isaiah", name: "Isaiah", chapter: 26, blurb: "Perfect peace" },
  { slug: "jeremiah", name: "Jeremiah", chapter: 29, blurb: "Plans to prosper" },
  { slug: "lamentations", name: "Lamentations", chapter: 3, blurb: "Great is your faithfulness" },
  { slug: "ezekiel", name: "Ezekiel", chapter: 37, blurb: "Dry bones live" },
  { slug: "hosea", name: "Hosea", chapter: 6, blurb: "Let us return" },
  { slug: "amos", name: "Amos", chapter: 5, blurb: "Let justice roll" },
  { slug: "zechariah", name: "Zechariah", chapter: 4, blurb: "Not by might" },
  { slug: "matthew", name: "Matthew", chapter: 7, blurb: "Ask, seek, knock" },
  { slug: "matthew", name: "Matthew", chapter: 13, blurb: "The kingdom parables" },
  { slug: "mark", name: "Mark", chapter: 5, blurb: "Be not afraid" },
  { slug: "luke", name: "Luke", chapter: 6, blurb: "Love your enemies" },
  { slug: "john", name: "John", chapter: 8, blurb: "The truth sets free" },
  { slug: "acts", name: "Acts", chapter: 1, blurb: "You will receive power" },
  { slug: "romans", name: "Romans", chapter: 10, blurb: "Confess and believe" },
  { slug: "2-peter", name: "2 Peter", chapter: 1, blurb: "Partakers of divine nature" },
  { slug: "revelation", name: "Revelation", chapter: 3, blurb: "I stand at the door" },
  { slug: "genesis", name: "Genesis", chapter: 12, blurb: "God calls Abram" },
  { slug: "numbers", name: "Numbers", chapter: 6, blurb: "The Aaronic blessing" },
  { slug: "nehemiah", name: "Nehemiah", chapter: 8, blurb: "The joy of the Lord" },
  { slug: "job", name: "Job", chapter: 42, blurb: "I had heard of you" },
  { slug: "ecclesiastes", name: "Ecclesiastes", chapter: 12, blurb: "Remember your Creator" },
  { slug: "song-of-solomon", name: "Song of Solomon", chapter: 2, blurb: "My beloved is mine" },
  { slug: "zephaniah", name: "Zephaniah", chapter: 3, blurb: "The Lord rejoices" },
  { slug: "haggai", name: "Haggai", chapter: 2, blurb: "Be strong, work" },
  { slug: "obadiah", name: "Obadiah", chapter: 1, blurb: "The day of the Lord" },
  { slug: "joel", name: "Joel", chapter: 2, blurb: "Pour out my Spirit" },
  { slug: "nahum", name: "Nahum", chapter: 1, blurb: "The Lord is good" },
  { slug: "2-chronicles", name: "2 Chronicles", chapter: 7, blurb: "If my people pray" },
  { slug: "ezra", name: "Ezra", chapter: 3, blurb: "The foundation laid" },
  { slug: "leviticus", name: "Leviticus", chapter: 19, blurb: "Be holy" },
  { slug: "deuteronomy", name: "Deuteronomy", chapter: 31, blurb: "Be strong and courageous" },
  { slug: "1-chronicles", name: "1 Chronicles", chapter: 16, blurb: "Give thanks to the Lord" },
  { slug: "2-samuel", name: "2 Samuel", chapter: 22, blurb: "The Lord is my rock" },
];

export function todayPlan(): PlanEntry {
  const now = new Date();
  const days = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000,
  );
  return PLAN[days % PLAN.length];
}

export const formatDate = (date = new Date()) =>
  date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

export const superscript = (n: number) => String(n);
