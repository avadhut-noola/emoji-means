import data from "../Components/emojipedia.json";

const strip = (s) => s.replace(/\uFE0F/g, "");
const words = (s) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

export const EMOJIS = data.map((e) => ({
  ...e,
  slug: words(e.name).join("-"),
  bare: strip(e.emoji),
  nameWords: words(e.name),
  meaningWords: words(e.meaning),
}));

export const TOTAL = EMOJIS.length;

export const CATEGORIES = [...new Set(EMOJIS.map((e) => e.category))].map((name) => {
  const items = EMOJIS.filter((e) => e.category === name);
  return { name, items, count: items.length };
});

const byBare = new Map(EMOJIS.map((e) => [e.bare, e]));
const bySlug = new Map(EMOJIS.map((e) => [e.slug, e]));

export const findBySlug = (slug) => bySlug.get(slug);
export const findByEmoji = (emoji) => byBare.get(strip(emoji));
export const randomEmoji = (pool = EMOJIS) => pool[Math.floor(Math.random() * pool.length)];

export const codePoints = (emoji) =>
  [...emoji].map((c) => "U+" + c.codePointAt(0).toString(16).toUpperCase()).join(" ");

/* What people actually type, mapped to what the names and meanings leave out.
   The first emoji in each list is the one the sentence translator uses. */
const ALIASES = {
  happy: "😀 😃 😄 😊", joy: "😂 😄", lol: "😂 🤣 😆 😹", lmao: "🤣 😂", haha: "😂 😆", laugh: "😂 🤣 😆", laughing: "😂 🤣 😆", funny: "😂 🤣 🤡",
  sad: "😢 😭 😔 😞", cry: "😭 😢 😿", crying: "😭 😢 😿", tears: "😢 😭 😂", upset: "😢 😟",
  angry: "😡 😠 🤬 😤", mad: "😡 😠 🤬", furious: "🤬 😡", swear: "🤬", rage: "😡 🤬",
  love: "🥰 😍 😘 😻", crush: "😍 🥰 😳", kiss: "😘 😗 😚", flirt: "😏 😉 😘", heart: "🥰 😍", hug: "🤗", hugs: "🤗",
  tired: "😫 😩 🥱 😪", sleep: "😴 😪", sleeping: "😴", sleepy: "😪 🥱", bored: "🥱 😑 😒", boring: "🥱 😑", exhausted: "😫 😩",
  sick: "🤢 🤮 🤒 🤧", ill: "🤒 🤢", gross: "🤢 🤮", fever: "🤒 🥵", hurt: "🤕", cold: "🥶 🤧", hot: "🥵", freezing: "🥶",
  scared: "😱 😨 😰", afraid: "😨 😱", fear: "😱 😨", nervous: "😬 😰 😅", anxious: "😰 😟", awkward: "😬 😅 😳", embarrassed: "😳 😅",
  shocked: "😱 😲 🤯", surprised: "😲 😮 😯", surprise: "😲 😮", wow: "🤩 😲 🤯", omg: "😱 🤯", exploded: "🤯 🌋", mindblown: "🤯", brain: "🤯",
  sarcasm: "🙃 🙄 😏", sarcastic: "🙃 🙄 😏", irony: "🙃 😏", smug: "😏 😼", whatever: "🙄 😒", confused: "😕 🤔 😵", think: "🤔", thinking: "🤔", hmm: "🤔 🧐",
  cool: "😎", nerd: "🤓", smart: "🤓 🧐", study: "🤓 🏫", secret: "🤫 🤐 🤭", quiet: "🤫 🤐", shh: "🤫", oops: "🤭 😅 😬", liar: "🤥", lie: "🤥", please: "🥺", beg: "🥺", begging: "🥺",
  crazy: "🤪 😜", silly: "🤪 😜 🤡", weird: "🤪 🥴", drunk: "🥴 😵", dizzy: "😵 🥴", dead: "💀 ☠️", death: "💀 ☠️", poop: "💩", evil: "😈 👿", devil: "😈 👿", spooky: "👻 💀 🦇", halloween: "👻 💀 🤡 🦇",
  party: "🥳 🎈 🎶", birthday: "🥳 🎈", celebrate: "🥳 🏆", win: "🏆 🥇", won: "🏆 🥇", winner: "🏆 🥇", money: "🤑", rich: "🤑", hungry: "🤤 😋", eat: "😋 🌭", eating: "😋", delicious: "😋 🤤", yum: "😋", snack: "🥜 🧀 🌭", breakfast: "🥚 🥑", dinner: "🍖 🥩 🍗", lunch: "🌭 🥑", bbq: "🍖 🥩", meat: "🥩 🍖",
  puppy: "🐶 🐕", kitten: "🐱 😺", bunny: "🐰 🐇", pet: "🐶 🐱 🐹", cute: "🥺 🐼 🐹 🐰", bug: "🤖", ape: "🦍 🦧",
  car: "🚗 🚕", drive: "🚗", driving: "🚗", bike: "🚲 🚴", cycling: "🚴", boat: "⛵ 🚢", sailing: "⛵", space: "🚀 🌌 👽", moon: "🚀 🌌", ufo: "🛸 👽", holiday: "🏖️ 🏝️", vacation: "🏖️ 🏝️", trip: "🚗 🏕️", travel: "🚀 🚢 🚗", home: "🏠", city: "🏙️ 🌆", work: "🏢", office: "🏢", tent: "🏕️", island: "🏝️", sun: "🌅 🌇", morning: "🌄 🌅", night: "🌃 🌉", tonight: "🌃", stars: "🌌 🌃", swimming: "🏊", swim: "🏊", surf: "🏄", climb: "🧗", climbing: "🧗", golf: "🏌️", ski: "🏂", hike: "⛰️ 🏕️",
  music: "🎵 🎶 🎧", song: "🎵 🎤", sing: "🎤", singing: "🎤", karaoke: "🎤", listen: "🎧", game: "🎮 🎲 🎯", games: "🎮 🎲", gaming: "🎮", movie: "🎬", film: "🎬", art: "🎨", paint: "🎨", painting: "🎨", theatre: "🎭", theater: "🎭", drama: "🎭", knitting: "🧶", sewing: "🧵", toy: "🧸 🪁",
};
const aliasSets = Object.fromEntries(
  Object.entries(ALIASES).map(([k, v]) => [k, v.split(" ").map(strip)])
);

function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

function scoreToken(e, token) {
  const alias = aliasSets[token]?.indexOf(e.bare) ?? -1;
  const { nameWords } = e;
  if (nameWords.includes(token)) {
    // "tired" should put Tired Face ahead of anything we merely tagged as tired.
    return (nameWords.length === 1 ? 100 : 80) + (alias >= 0 ? 18 : 0);
  }
  if (alias >= 0) return 95 - alias;
  if (nameWords.some((w) => w.startsWith(token))) return 60;
  if (e.category.toLowerCase().startsWith(token)) return 35;
  if (token.length < 2) return 0;
  if (e.meaningWords.includes(token)) return 30;
  if (e.meaningWords.some((w) => w.startsWith(token))) return 18;
  if (token.length > 2 && e.name.toLowerCase().includes(token)) return 12;
  if (token.length > 2 && e.meaning.toLowerCase().includes(token)) return 6;
  return 0;
}

const rank = (scored) =>
  scored.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || a.e.id - b.e.id).map((r) => r.e);

/** Returns { results, corrected }. `corrected` holds the word we guessed when the query looked like a typo. */
export function searchEmojis(query) {
  const q = query.trim().toLowerCase();
  if (!q) return { results: [], corrected: null };

  const bare = strip(q);
  const pasted = EMOJIS.filter((e) => bare.includes(e.bare));
  if (pasted.length) return { results: pasted, corrected: null };

  const tokens = words(q);
  if (!tokens.length) return { results: [], corrected: null };

  const run = (toks) =>
    rank(
      EMOJIS.map((e) => {
        let score = 0;
        for (const t of toks) {
          const s = scoreToken(e, t);
          if (!s) return { e, score: 0 };
          score += s;
        }
        return { e, score };
      })
    );

  const results = run(tokens);
  if (results.length) return { results, corrected: null };

  const vocabulary = [...Object.keys(ALIASES), ...EMOJIS.flatMap((e) => e.nameWords)];
  const fixed = tokens.map((t) => {
    if (EMOJIS.some((e) => scoreToken(e, t))) return t;
    const max = t.length >= 7 ? 2 : t.length >= 4 ? 1 : 0;
    let best = t;
    let bestDistance = max + 1;
    for (const w of vocabulary) {
      const d = editDistance(t, w, max);
      if (d < bestDistance) [best, bestDistance] = [w, d];
    }
    return best;
  });
  const guess = fixed.join(" ");
  return guess === tokens.join(" ")
    ? { results: [], corrected: null }
    : { results: run(fixed), corrected: guess };
}

/* Similar emojis: weigh shared words by how rare they are across the whole set. */
const STOP = new Set("a an and the of or to in on for with as is it its often used by at from that this representing symbolizing symbolizes indicating expressing expresses suggesting face".split(" "));
const frequency = new Map();
for (const e of EMOJIS) {
  for (const w of new Set([...e.nameWords, ...e.meaningWords])) frequency.set(w, (frequency.get(w) ?? 0) + 1);
}
export function relatedTo(entry, count = 6) {
  const names = new Set(entry.nameWords.filter((w) => !STOP.has(w)));
  const mine = new Set([...names, ...entry.meaningWords.filter((w) => !STOP.has(w))]);
  return EMOJIS.filter((e) => e.id !== entry.id)
    .map((e) => {
      let score = e.category === entry.category ? 5 : 0;
      for (const w of new Set([...e.nameWords, ...e.meaningWords])) {
        if (!mine.has(w)) continue;
        const shared = names.has(w) && e.nameWords.includes(w) ? 3 : 1;
        score += shared * Math.log(TOTAL / frequency.get(w));
      }
      return { e, score };
    })
    .sort((a, b) => b.score - a.score || a.e.id - b.e.id)
    .slice(0, count)
    .map((r) => r.e);
}

/* Sentence to emoji. Two-word names ("hot dog") win over single words. */
const TALK = new Set("i me my you your we us he she they it a an the and or but to of in on at for with is are was were be been am do did does not no so up out by from that this then than have has had will would can could go going went get got just very really too off over all one back down front big eyes hand mouth person closed open".split(" "));
function emojiForWord(word) {
  if (TALK.has(word)) return null;
  const forms = [word];
  if (word.endsWith("ies")) forms.push(word.slice(0, -3) + "y");
  if (word.endsWith("es")) forms.push(word.slice(0, -2));
  if (word.endsWith("s")) forms.push(word.slice(0, -1));
  for (const w of forms) {
    if (aliasSets[w]) return byBare.get(aliasSets[w][0]);
    const hits = EMOJIS.filter((e) => e.nameWords.includes(w));
    if (hits.length) return hits.sort((a, b) => a.nameWords.length - b.nameWords.length || a.id - b.id)[0];
  }
  return null;
}
export function translate(sentence) {
  const list = words(sentence.replace(/['’]/g, ""));
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const pair = list[i + 1] && EMOJIS.find((e) => e.nameWords.join(" ") === `${list[i]} ${list[i + 1]}`);
    if (pair) {
      out.push({ word: `${list[i]} ${list[i + 1]}`, entry: pair });
      i++;
      continue;
    }
    const entry = emojiForWord(list[i]);
    if (entry) out.push({ word: list[i], entry });
  }
  return out;
}
