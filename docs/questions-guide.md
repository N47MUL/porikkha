# প্রশ্ন, বিষয় ও প্যাটার্ন যোগ করার গাইড

সব ডেটা `data/` ফোল্ডারে JSON ফাইলে থাকে। JSON মানে নির্দিষ্ট নিয়মে লেখা টেক্সট ফাইল। নিয়ম: লেখা `"..."` এর ভেতরে থাকে, প্রতিটি আইটেমের পর কমা `,` (শেষটিতে নয়)। সাধারণ টেক্সট এডিটর (Notepad, VS Code) দিয়ে খোলা যায়। প্রতিবার বদলানোর পর `tools/validate-data.html` খুলে যাচাই করুন।

> যদি আপনার Word/PDF ফাইল থাকে, সেগুলো আমাকে দিন — আমি JSON-এ রূপান্তর করে দেব, কোনো প্রশ্ন বা উত্তর নিজে বানাব না, অস্পষ্ট প্রশ্ন `needs-review` চিহ্ন দিয়ে আপনাকে দেখাব।

## ১. নতুন বিষয় ও অধ্যায় যোগ করা (`data/catalog.json`)

শ্রেণির `"subjects": [ ... ]` এর ভেতরে যোগ করুন:

```json
{
  "id": "physics",
  "name": "পদার্থবিজ্ঞান",
  "pattern": "data/patterns/class-9-physics.json",
  "questionTypes": { "mcq": "বহুনির্বাচনি", "cq": "সৃজনশীল", "short": "সংক্ষিপ্ত উত্তর" },
  "chapters": [
    { "id": "ch-01", "name": "প্রথম অধ্যায়ের নাম", "file": "data/questions/class-9/physics/ch-01.json" }
  ]
}
```

- `id` ইংরেজি ছোট হাতের অক্ষরে, ফাঁকা ছাড়া, একবার দিলে আর বদলাবেন না।
- `questionTypes` — এই বিষয়ে যেসব প্রশ্নের ধরন আছে, তার নাম (ডানে বাংলা লেখাটি পর্দায় দেখাবে)। নতুন ধরন (যেমন `"fill"`) যোগ করা যায়।
- নতুন অধ্যায় যোগ করতে `chapters`-এ আরেকটি লাইন দিন ও সেই ফাইলটি বানান।
- নতুন শ্রেণি দরকার হলে `classes`-এ একইভাবে (৬–১০ আগে থেকেই আছে)।

## ২. প্রশ্ন যোগ করা (`data/questions/class-9/physics/ch-01.json`)

`data/questions/_template-chapter.json` কপি করে নাম বদলান। প্রতিটি প্রশ্নের `id` সারা সাইটে **আলাদা** হতে হবে এবং একবার দিলে আর বদলাবেন না।

**MCQ:** `options` ও `answer` লাগে (`answer` অবশ্যই অপশনের একটি চাবি)। **সৃজনশীল:** `stimulus` একবার, তার নিচে `parts` (ক, খ, গ, ঘ)। **সংক্ষিপ্ত/লিখিত:** `text` ও `modelAnswer`।

| ক্ষেত্র | কী লিখবেন |
|---|---|
| `difficulty` | `easy`, `medium`, `hard` অথবা `unrated` (জানা না থাকলে) |
| `difficultySource` | `material` (আপনার উপাদানে ছিল) / `teacher` / `suggested` / খালি |
| `marks` | নম্বর (সৃজনশীলে প্রতিটি অংশে `marks`) |
| `answer`, `modelAnswer`, `explanation`, `rubric` | যা উপাদানে আছে। না থাকলে খালি রাখুন — **বানাবেন না** |
| `source` | উৎস (বোর্ড, স্কুল, বই, সাল) |
| `review` | `{ "status": "ok" }` অথবা `{ "status": "needs-review", "note": "কী অস্পষ্ট" }` |
| `images` | ছবির পথ, যেমন `["data/media/class-9/physics/ch01-q3.png"]` (ছবি `data/media/` এ রাখুন) |
| `tables` | `[{ "head": ["নাম","মান"], "rows": [["ক","১"]] }]` |

**গণিত:** `$` চিহ্নের মাঝে LaTeX লিখুন, যেমন `$x^2 + 2x = 0$` বা `$\frac{a}{b}$`।

শিক্ষক চাইলে সৃজনশীল প্রশ্নের পুরোটা বা আলাদা অংশ বাছাই করতে পারেন — উদ্দীপক সবসময় সঙ্গে ছাপা হয়।

## ৩. পরীক্ষার প্যাটার্ন (`data/patterns/class-9-physics.json`)

`data/patterns/_template-pattern.json` কপি করুন। প্যাটার্ন = বিভাগের তালিকা।

```json
{
  "patternId": "class-9-physics-v1", "class": 9, "subject": "physics",
  "title": "...", "fullMarks": null, "durationMinutes": 0, "source": "কোন নথি থেকে",
  "sections": [
    { "key": "objective", "heading": "ক-বিভাগ", "questionType": "mcq", "count": 0, "marksEach": 1, "instructions": "..." },
    { "key": "creative", "heading": "খ-বিভাগ", "questionType": "cq", "count": 0, "attempt": 0, "instructions": "..." }
  ]
}
```

- `questionType` — `catalog.json`-এর `questionTypes`-এর চাবির একটি।
- `count` — বিভাগে কয়টি প্রশ্ন থাকবে; `attempt` — কয়টির উত্তর দিতে হবে (ফাঁকা রাখলে সব)।
- `marksEach` — প্রতি প্রশ্নে নম্বর (ফাঁকা রাখলে প্রশ্নের নিজের নম্বর)। `fullMarks` ফাঁকা (`null`) রাখলে প্রশ্ন থেকে যোগ হয়।
- ইংরেজি ১ম/২য় পত্র বা অন্য কোনো বিষয়ের কাঠামো আলাদা হলে শুধু সেই বিষয়ের `sections` ভিন্নভাবে লিখুন — কোড বদলাতে হবে না।
- পরে প্যাটার্ন বদলাতে ফাইলটি বদলে দিন; বড় বদল হলে নতুন সংস্করণ (`-v2`) বানিয়ে `catalog.json`-এ তার নাম দিন।

## ৪. ডেমো মুছে ফেলা

`catalog.json` থেকে `"id": "demo"` বিষয়টি, আর `data/questions/class-6/demo/` ও `data/patterns/class-6-demo.json` ফাইলগুলো মুছুন।
