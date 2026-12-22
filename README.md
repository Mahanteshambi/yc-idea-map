# YC idea map

**Has Y Combinator already funded your idea?** Type a startup idea in plain words and see the closest companies in YC's public directory, on a map of 6,368 of them.

![Searching for "AI video editor" finds three companies with the same pitch](docs/screenshot.png)

- **Search by meaning.** You get the five closest companies and a verdict: "Already funded", "Close, but not the same" or "Looks open".
- **Share a result.** Save it as an image, or copy a link that reruns the search. The idea sits after the `#` in the link, which browsers don't send to the web server.
- **Browse the map in 3D.** Each dot is a company, and similar pitches sit close together. Drag to turn it, zoom in for names, and click a dot to see who it is. "Flat map" switches to the 2D version.
- **Filter by sector.** Colours show the sector, and tapping one in the legend shows only that sector. It also works while playing the years.
- **Play the years.** Add companies batch by batch from 2005, with the ones that mention AI in yellow.

**[Try it live](https://mahanteshambi.github.io/yc-idea-map/)**

The search runs entirely in your browser. There is no server and no API key, and what you type is not sent anywhere.

## Run it

You need Python 3, or any other static file server.

```bash
git clone https://github.com/Mahanteshambi/yc-idea-map.git
cd yc-idea-map
python3 -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` directly from disk won't work, because browsers block the data files. The first search loads about 38 MB of model and runtime files.

## How the map is made

1. **Data.** `tools/build_data.py` downloads the company list from [yc-oss/api](https://github.com/yc-oss/api) and keeps the companies that have a pitch and a batch.
2. **Meaning.** A small language model, all-MiniLM-L6-v2, turns each company's text into 384 numbers. It does this twice: once for the one-line pitch, and once for the pitch plus the start of the description.
3. **Layout.** UMAP squeezes those numbers down to three dimensions for the 3D view, and separately to two for the flat map, so similar companies land near each other. The area names were placed by hand on the flat map, and in 3D they follow the companies around them.
4. **Sectors.** They come from YC's own industry label on each company. About half of YC is labelled B2B, so `sectors.js` splits off the developer-facing part, and groups Government with the few unlabelled companies.
5. **Search.** Your idea goes through the same model in the browser. The score is 70% closeness in meaning and 30% shared words, with rare words counting more. Without the second part, "Tinder for dogs" looks nearly identical to "Tinder for jobs".

| File | What it does |
|---|---|
| `index.html`, `app.js` | The page, the map and the year playback |
| `search.js` | The in-browser model, scoring and verdicts |
| `sectors.js` | Sector names, colours and grouping |
| `space.js` | The 3D positions and camera |
| `share.js` | The shareable link and image |
| `data/` | Companies, their vectors, and the model |
| `tools/build_data.py` | Rebuilds the data |

### Publish a change

```bash
python3 tools/stamp.py
```

Run this before committing any change to the scripts or data. It puts a new version on the file links in `index.html`, so returning visitors get the update instead of files their browser saved earlier.

### Refresh the data

```bash
pip install onnxruntime "tokenizers<1" umap-learn numpy
python tools/build_data.py
```

This changes the layout, so check the hand-placed area names (`REGIONS` in `app.js`) and update the data date in `index.html`. Then run `tools/stamp.py`.

## Limits

- "Looks open" means nothing close was found in the directory. It is not proof that nobody is building it.
- The directory lists only publicly launched companies.
- Profiles show what companies say today, not what they pitched when YC funded them. That includes the "mention AI" percentages.
- The verdict can be too cautious. "AI receptionist for dentists" gets "Close, but not the same", although a listed company offers an AI phone platform for dentists.

## Licence

The code in this repository is under the [MIT licence](LICENSE). Bundled third-party files and the company data keep their own terms, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

## Credits

Company data comes from [yc-oss/api](https://github.com/yc-oss/api), an unofficial community project, as of 21 December 2026.

This project is not affiliated with or endorsed by Y Combinator.
