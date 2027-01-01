# Where `shabads.json` comes from

Each row is where a shabad begins: `[page, verse, author, raag]`. It runs until
the next row. The author and raag are keys in `src/lib/authorship.ts`.

The divisions, authors and raags are from the
[Shabad OS Database](https://github.com/shabados/database), version
5.0.0-next.0 (npm `@shabados/database`), matched to the verses in
`source-xlsx`. In a Vaar or a set of saloks, each pauri or salok is its own
entry, as it is there.

Checked against the text: of 3,565 headings that name a Mahala, 3,555 agree.
Eight of the rest are titles that take in more than one author, such as a Vaar
that opens with another Guru's salok. The other two are changed here to follow
the heading:

- Page 1136, verse 22: ਭੈਰਉ ਮਹਲਾ ੫, given there as Bhagat Kabir Ji.
- Page 1253, verse 15: ਸਾਰੰਗ ਮਹਲਾ ੫ ਸੂਰਦਾਸ, given there as Bhagat Surdas Ji.

Raag Maalaa is left without an author.

## Licence

MIT License

Copyright (c) Shabad OS Organization and Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHERLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.