# Credits — Propers / Chant Tools

This subdirectory is a mirror of [bbloomf/jgabc](https://github.com/bbloomf/jgabc)
by Benjamin Bloomfield, released into the public domain under [The Unlicense](./LICENSE).

It contains four tools:

- **Propers Tool** (`propers.html`) — generates the Propers of the Mass for any
  day of the liturgical year (traditional 1962 calendar and Novus Ordo), with
  Gregorian chant rendered inline via [exsurge](https://github.com/frmatthew/exsurge).
- **GABC Transcription Tool** (`transcriber.html`) — converts text into GABC
  notation for typesetting Gregorian chant.
- **Psalm Tone Tool** (`psalmtone.html`) — applies psalm tones to Latin and
  English texts, with automatic pointing.
- **Readings Tool** (`readings.html`) — generates chanted Mass readings.

Chant data sourced from [GregoBase](http://gregobase.selapa.net/), originally
transcribed by Andrew Hinkley.

## Local modifications

Compared to upstream, this mirror has had the following removed for privacy:

- Google Analytics (`gtag.js`) injection.
- Google Fonts external stylesheet (Crimson Text).
- Chrome Web Store install link.

Everything else is untouched. The PDF export feature still posts to
`sourceandsummit.com` when the user clicks "PDF" — this is the only outbound
call and only fires on explicit user action.
