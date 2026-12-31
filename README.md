# EmojiMeans

Find out what an emoji means, or find the emoji that means what you want to say. Then throw it across the screen.

**Live:** [emoji-means.vercel.app](https://emoji-means.vercel.app/)

## What it does

**The front page** is a pile of real emojis with physics.

- Click any emoji and the headline answers what it means.
- Grab one and throw it. It can land on the search bar.
- Type a feeling and the matching emojis fly up out of the pile.
- Drag the moon up for day and the sun down for night. The whole page's colour follows your hand.
- Switch gravity to Moon or Flip, or shake everything.
- Guess the face from its description, or turn a sentence into emojis.
- Hold the face that asks you not to hold it. Press `S` to stamp the page and `D` for the disco.

**The dictionary**, at `/search`, has 299 emojis with a written meaning for each.

- Search by feeling, name, meaning, or by pasting an emoji. "hapy" and "pengiun" work too.
- Filter by category, copy with a double-click, or press `Enter` to copy the top result.
- `/` jumps to the search field and the arrow keys walk the grid.
- Every emoji has its own link, for example [`/search?e=upside-down-face`](https://emoji-means.vercel.app/search?e=upside-down-face).

**Hints** appear one at a time, when you pause near something you haven't tried. Each one retires for good once you've done the thing. "Things to try" in the header lists all ten and switches them off.

## Run it locally

```
git clone https://github.com/avadhut-noola/emoji-means.git
cd emoji-means
npm install
npm run dev
```

Then open http://localhost:5173.

## How it's built

React 19, React Router and Vite. The physics, search and sound are written from scratch in `src/lib`, so no extra libraries ship for them.

| Folder | What's in it |
| --- | --- |
| `src/Pages` | The landing page and the dictionary |
| `src/Components` | The pile canvas, sky toggle, quiz, translator and toys, plus `emojipedia.json` |
| `src/hints` | The hint engine and the list of things to try |
| `src/lib` | Pile physics, search, sentence translation, sound |

Animations respect `prefers-reduced-motion`. Text contrast meets WCAG AA in both themes.

Type is [Bagel Fat One](https://github.com/JAMO-TYPEFACE/BagelFat) and [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), both under the SIL Open Font License.

## Next

- Grow the set towards the full 3,000+ Unicode emojis
- Flags, symbols and objects as categories

## Contributing

To add emojis, edit `src/Components/emojipedia.json` and open a pull request. Ideas and bugs are welcome as [issues](https://github.com/avadhut-noola/emoji-means/issues).

Made by [Avadhut Noola](https://www.linkedin.com/in/avadhut-noola/) (avdhutnula@gmail.com). MIT licensed.
