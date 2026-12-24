// Writes the current subject and question totals into the homepage pills.
// Vercel runs this on every deploy (see vercel.json), so nobody edits the numbers by hand.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

let subjects = 0, questions = 0;
for (const cls of JSON.parse(read('data/catalog.json')).classes) {
  for (const subject of cls.subjects) {
    subjects++;
    for (const ch of subject.chapters) questions += (JSON.parse(read(ch.file)).questions || []).length;
  }
}

const bn = (s) => s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
let html = read('index.html');
for (const [key, value] of Object.entries({ subjects, questions })) {
  const en = value.toLocaleString('en-US');
  const re = new RegExp(`<b data-stat="${key}" data-en="[^"]*">[^<]*</b>`);
  if (!re.test(html)) throw new Error('index.html: missing data-stat="' + key + '"');
  html = html.replace(re, `<b data-stat="${key}" data-en="${en}">${bn(en)}</b>`);
}
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log(`subjects: ${subjects}, questions: ${questions}`);
