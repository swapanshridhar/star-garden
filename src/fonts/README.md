# Fonts

Star Garden's two typefaces, kept here so the app never asks another server for its lettering, and so it looks
the same with no internet.

| File | Typeface | Covers |
|---|---|---|
| `Fredoka-latin.woff2`, `Fredoka-latin-ext.woff2` | [Fredoka](https://github.com/hafontia/Fredoka-One) (headings), variable weight 300–700 | English and Western European letters; Central and Eastern European ones |
| `Nunito-latin.woff2`, `Nunito-latin-ext.woff2` | [Nunito](https://github.com/googlefonts/nunito) (body text), variable weight 200–1000 | the same |

Both are under the SIL Open Font License 1.1: see `OFL-Fredoka.txt` and `OFL-Nunito.txt`. The files are the
subsets Google Fonts serves (Fredoka v17, Nunito v32), unchanged.

`build.py` puts them inside the page as `@font-face` rules (`/*FONTS*/` in `src/app.html`), the same way it does
the phonics sounds, so every copy has them, the Google Sheet's one-file copy too. It also copies them to
`docs/fonts/` for the front page and the start page.
