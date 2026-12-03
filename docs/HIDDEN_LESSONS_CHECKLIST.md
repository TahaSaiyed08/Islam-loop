# Hidden lessons: owner checklist

Generated from `content/tier-*.json`, `docs/verify-report.md` and `scripts/verify-lib.ts` (`pageCacheName`). No page on al-islam.org was fetched to make this file.

> [!IMPORTANT]
> Only the owner (Taha) can set a lesson to `APPROVED`. The verifier only ever moves `DRAFT` to `PREVIEW`. Nobody (agent or script) may change the status by hand.

## (a) Summary

Verify report: Lessons 178 · PREVIEW 109 · APPROVED 0 · DRAFT 69. Quote checks failed: 32, all "source unreachable: HTTP 403".

| Group | Reason hidden | Lessons | Slugs |
|---|---|---|---|
| 1 | Written, quote present, source unreachable (HTTP 403) | 24 | 1.1.2, 1.2.2, 1.2.3, 1.3.1, 1.3.2, 1.3.3, 1.4.1, 1.4.2, 2.2.1, 2.2.2, 2.2.3, 2.3.2, 2.3.3, 3.1.1, 3.1.2, 3.1.3, 3.2.1, 3.2.2, 3.2.3, 3.3.1, 3.3.2, 3.3.3, 3.4.1, 3.4.2 |
| 2 | Stub: no source read, no quote yet | 45 | see section (d) |
| 3 | Hidden checkpoint (`boss_checkpoint`) | 0 | none |
| | **Total DRAFT** | **69** | matches the report |

Notes on the numbers:
- Older docs (FINAL_REPORT.md) say "25 written, 46 stubs, 71 DRAFT". Those figures are out of date; the current JSON and report give 24 / 45 / 69.
- The report lists 32 failed quote checks. 27 belong to the 24 group 1 lessons; 5 belong to lessons that are already PREVIEW (1.4.3, 2.1.2, 2.4.2, 2.4.3, 3.4.3) whose extra "cross"/"family" quote is unreachable. Those lessons show, but the unreachable quote is not displayed until its page is saved.
- Group 3 is empty: every `boss_checkpoint` (including 3.4.3 and 6.4.3) is PREVIEW now because each tier has verified lessons. Tier 3 and 6 checkpoints therefore are not hidden; the Tier 3 lessons themselves are (group 1, 3.1.1 to 3.4.2).

## (b) Group 1: written lessons, waiting for the source page

Cache file rule (from `pageCacheName` in `scripts/verify-lib.ts`): take the lesson `url`, drop `https://`, replace every run of non-letters/digits with one `_`, trim leading/trailing `_`, append `.html`. Case is kept. Save into `.cache/pages/` at the repo root (git-ignored; the folder does not exist yet, create it).

| Done | Slug | Title | Book | Page URL in JSON | Cache filename under `.cache/pages/` |
|---|---|---|---|---|---|
| [ ] | 1.1.2 | Wisdom, Refinement & Consultation | Nahj al-Balagha (Saying 54) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 1.2.2 | With Everything, Beyond Physical Limits | Nahj al-Balagha (Sermon 1) | https://al-islam.org/nahjul-balagha-part-1-sermons/sermon-1-praise-due-allah-whose-worth-cannot-be-described | `al_islam_org_nahjul_balagha_part_1_sermons_sermon_1_praise_due_allah_whose_worth_cannot_be_described.html` |
| [ ] | 1.2.3 | Acknowledgement Leads to Testimony | Nahj al-Balagha (Sermon 1) | https://al-islam.org/nahjul-balagha-part-1-sermons/sermon-1-praise-due-allah-whose-worth-cannot-be-described | `al_islam_org_nahjul_balagha_part_1_sermons_sermon_1_praise_due_allah_whose_worth_cannot_be_described.html` |
| [ ] | 1.3.1 | The Courage to Say "I Do Not Know" | Nahj al-Balagha (Saying 82) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 1.3.2 | Testing What You Hear | Nahj al-Balagha (Saying 98) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 1.3.3 | Heart, Tongue, and Limbs | Nahj al-Balagha (Saying 227) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 1.4.1 | Created Free | Nahj al-Balagha (Letter 31) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/letter-31-advice-one-his-sons-after-returning-battle | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_letter_31_advice_one_his_sons_after_returning_battle.html` |
| [ ] | 1.4.1 | Created Free | Nahj al-Balagha (Letter 31) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/letter-31-advice-one-his-sons-after-returning-battle | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_letter_31_advice_one_his_sons_after_returning_battle.html` |
| [ ] | 1.4.2 | The Worship of Free People | Nahj al-Balagha (Saying 237) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 2.2.1 | Names of Mercy: al-Rahman and al-Rahim | Al-Mizan: An Exegesis of the Qur'an, Vol. 1 (Vol. 1, Surah al-Fatiha 1:1-5 (Traditions)) | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/surah-al-fatiha-verses-1-5 | `al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_surah_al_fatiha_verses_1_5.html` |
| [ ] | 2.2.2 | Presence in Worship (1:5) | Al-Mizan: An Exegesis of the Qur'an, Vol. 1 (Vol. 1, Surah al-Fatiha, verse 5 commentary) | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/surah-al-fatiha-verses-1-5 | `al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_surah_al_fatiha_verses_1_5.html` |
| [ ] | 2.2.3 | Reading a Chapter as a Unified Whole | Al-Mizan: An Exegesis of the Qur'an, Vol. 1 (Vol. 1, Surah al-Fatiha, verse 1 commentary) | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/surah-al-fatiha-verses-1-5 | `al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_surah_al_fatiha_verses_1_5.html` |
| [ ] | 2.3.2 | Explaining the Qur'an with the Qur'an | Al-Mizan: An Exegesis of the Qur'an, Vol. 1 (Vol. 1, Foreword) | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/foreword | `al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_foreword.html` |
| [ ] | 2.3.3 | Past, Future, and Present | Nahj al-Balagha (Saying 313) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` |
| [ ] | 2.3.3 | Past, Future, and Present | Nahj al-Balagha (Letter 53) | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/letter-53-order-malik-al-ashtar | `al_islam_org_nahjul_balagha_part_2_letters_and_sayings_letter_53_order_malik_al_ashtar.html` |
| [ ] | 3.1.1 | The Shepherd's School of Patience | The Message (Ch. 9) | https://al-islam.org/message-jafar-subhani/chapter-9-sheperd-merchant | `al_islam_org_message_jafar_subhani_chapter_9_sheperd_merchant.html` |
| [ ] | 3.1.2 | Earned Trust: Khadijah's Regard | The Message (Ch. 9) | https://al-islam.org/message-jafar-subhani/chapter-9-sheperd-merchant | `al_islam_org_message_jafar_subhani_chapter_9_sheperd_merchant.html` |
| [ ] | 3.1.3 | Character Over Wealth | The Message (Ch. 9) | https://al-islam.org/message-jafar-subhani/chapter-9-sheperd-merchant | `al_islam_org_message_jafar_subhani_chapter_9_sheperd_merchant.html` |
| [ ] | 3.2.1 | Seeking Refuge Under a Just Ruler | The Message (Ch. 17) | https://al-islam.org/message-jafar-subhani/chapter-17-first-migration | `al_islam_org_message_jafar_subhani_chapter_17_first_migration.html` |
| [ ] | 3.2.2 | Ja'far's Portrait of Prophetic Ethics | The Message (Ch. 17) | https://al-islam.org/message-jafar-subhani/chapter-17-first-migration | `al_islam_org_message_jafar_subhani_chapter_17_first_migration.html` |
| [ ] | 3.2.3 | Integrity That Cannot Be Bought | The Message (Ch. 17) | https://al-islam.org/message-jafar-subhani/chapter-17-first-migration | `al_islam_org_message_jafar_subhani_chapter_17_first_migration.html` |
| [ ] | 3.3.1 | Prayer in the Garden of Ta'if | The Message (Ch. 23) | https://al-islam.org/message-jafar-subhani/chapter-23-journey-taif | `al_islam_org_message_jafar_subhani_chapter_23_journey_taif.html` |
| [ ] | 3.3.1 | Prayer in the Garden of Ta'if | The Message (Ch. 23) | https://al-islam.org/message-jafar-subhani/chapter-23-journey-taif | `al_islam_org_message_jafar_subhani_chapter_23_journey_taif.html` |
| [ ] | 3.3.2 | Kinship Across Faith: The Encounter with 'Adas | The Message (Ch. 23) | https://al-islam.org/message-jafar-subhani/chapter-23-journey-taif | `al_islam_org_message_jafar_subhani_chapter_23_journey_taif.html` |
| [ ] | 3.3.3 | Never Forgetting a Kindness | The Message (Ch. 23) | https://al-islam.org/message-jafar-subhani/chapter-23-journey-taif | `al_islam_org_message_jafar_subhani_chapter_23_journey_taif.html` |
| [ ] | 3.4.1 | Tears of Mercy: Gentleness Toward Children | The Message (Ch. 55) | https://al-islam.org/message-jafar-subhani/chapter-55-prophet-mourning-his-son | `al_islam_org_message_jafar_subhani_chapter_55_prophet_mourning_his_son.html` |
| [ ] | 3.4.2 | Excellence in Every Task | The Message (Ch. 55) | https://al-islam.org/message-jafar-subhani/chapter-55-prophet-mourning-his-son | `al_islam_org_message_jafar_subhani_chapter_55_prophet_mourning_his_son.html` |

Qur'an sources inside these lessons (e.g. 1.2.2, 42:11) are checked against `content/sources/en.qarai.txt` and need nothing.

### Pages to save (one save unlocks every lesson listed)

| Done | Page | Save as | Lessons it unlocks | Flags |
|---|---|---|---|---|
| [ ] | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali | `.cache/pages/al_islam_org_nahjul_balagha_part_2_letters_and_sayings_selections_sayings_and_preaching_amir_al_muminin_ali.html` | 1.1.2, 1.3.1, 1.3.2, 1.3.3, 1.4.2, 2.1.2, 2.3.3 | one URL for the whole Sayings section; al-Islam.org may split it over several sub-pages, so confirm each saying number appears in the saved page |
| [ ] | https://al-islam.org/nahjul-balagha-part-1-sermons/sermon-1-praise-due-allah-whose-worth-cannot-be-described | `.cache/pages/al_islam_org_nahjul_balagha_part_1_sermons_sermon_1_praise_due_allah_whose_worth_cannot_be_described.html` | 1.2.2, 1.2.3 | looks like an exact chapter page |
| [ ] | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/letter-31-advice-one-his-sons-after-returning-battle | `.cache/pages/al_islam_org_nahjul_balagha_part_2_letters_and_sayings_letter_31_advice_one_his_sons_after_returning_battle.html` | 1.4.1, 2.4.2 | looks like an exact chapter page |
| [ ] | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/surah-al-fatiha-verses-1-5 | `.cache/pages/al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_surah_al_fatiha_verses_1_5.html` | 2.2.1, 2.2.2, 2.2.3, 2.4.3 | serves several lessons (verse 1 and verse 5 commentary, "Traditions"); confirm all commentary sits on this single page |
| [ ] | https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/foreword | `.cache/pages/al_islam_org_al_mizan_exegesis_quran_volume_1_sayyid_muhammad_husayn_tabatabai_foreword.html` | 2.3.2 | front-matter page; confirm it is a page of its own |
| [ ] | https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/letter-53-order-malik-al-ashtar | `.cache/pages/al_islam_org_nahjul_balagha_part_2_letters_and_sayings_letter_53_order_malik_al_ashtar.html` | 1.4.3, 2.3.3 | looks like an exact chapter page |
| [ ] | https://al-islam.org/message-jafar-subhani/chapter-9-sheperd-merchant | `.cache/pages/al_islam_org_message_jafar_subhani_chapter_9_sheperd_merchant.html` | 3.1.1, 3.1.2, 3.1.3 | looks like an exact chapter page |
| [ ] | https://al-islam.org/message-jafar-subhani/chapter-17-first-migration | `.cache/pages/al_islam_org_message_jafar_subhani_chapter_17_first_migration.html` | 3.2.1, 3.2.2, 3.2.3 | looks like an exact chapter page |
| [ ] | https://al-islam.org/message-jafar-subhani/chapter-23-journey-taif | `.cache/pages/al_islam_org_message_jafar_subhani_chapter_23_journey_taif.html` | 3.3.1, 3.3.2, 3.3.3 | looks like an exact chapter page |
| [ ] | https://al-islam.org/message-jafar-subhani/chapter-55-prophet-mourning-his-son | `.cache/pages/al_islam_org_message_jafar_subhani_chapter_55_prophet_mourning_his_son.html` | 3.4.1, 3.4.2, 3.4.3 | looks like an exact chapter page |

### URL check (no fetching)

- No URL is a bare book index (all have a book segment plus a page segment), so none is an obvious DECISIONS 10 failure.
- Still unconfirmed, because nobody has read the pages: the slugs were chosen from memory/the syllabus. If a saved page opens fine but `pnpm verify` says the quote was not found and the closest match is empty or unrelated, the URL is probably the wrong page: find the right chapter page in the browser and tell the agent to update the lesson `url` (a URL change also changes the filename).
- Watch list:
  - `https://al-islam.org/nahjul-balagha-part-2-letters-and-sayings/selections-sayings-and-preaching-amir-al-muminin-ali`: one URL for the whole Sayings section; al-Islam.org may split it over several sub-pages, so confirm each saying number appears in the saved page
  - `https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/surah-al-fatiha-verses-1-5`: serves several lessons (verse 1 and verse 5 commentary, "Traditions"); confirm all commentary sits on this single page
  - `https://al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai/foreword`: front-matter page; confirm it is a page of its own
- `chapter-9-sheperd-merchant` contains "sheperd" (sic). It matches the lesson JSON and looks like al-Islam.org's own spelling, but check the address bar when you open it; if it redirects, the filename still comes from the JSON `url`, not the final address.
- Quotes copy page text, so on a split page (Sayings, Mizan) you may need the sub-page that actually holds the quote.

## (c) How to unlock group 1, step by step

1. `cd` to the repo and run `mkdir -p .cache/pages`.
2. For each unchecked row in "Pages to save": open the URL in your normal browser (finish any Cloudflare check yourself, in the browser).
3. Confirm the page shows the passage (e.g. find "Saying 54" on the Sayings page).
4. File, Save Page As, format "Web Page, HTML only" (Chrome: "Webpage, HTML Only"; Safari: "Page Source"). Save into `.cache/pages/` using the exact filename in the table. Rename if the browser appends text or a folder. A "complete" save is fine as long as the file ends in `.html` with the exact name.
5. Tick the box. When all done, run:
   ```
   export PATH="/opt/homebrew/opt/node@20/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
   npx --yes pnpm@10 verify
   ```
6. Read the output and `docs/verify-report.md`.

**Pass:** the lesson no longer appears as a FAIL; its status changes from DRAFT to PREVIEW in `content/tier-N.json` with a `verification` block, and the summary line shows `DRAFT` dropping (by 24 if every page passes, leaving 45 stubs) and `PREVIEW` rising. The report has fewer rows. It is never set to APPROVED.

**Fail (page missing):** `FAIL <slug> ... source unreachable: HTTP 403 ... save the exact page by hand as .cache/pages/<name>.html`. The filename is wrong or the file is in the wrong folder. Copy the name printed there.

**Fail (quote not found):** `FAIL <slug> [<locator>] quote not found on the source page`, then `expected:` and `closest:`. The matching rule is an exact substring after only whitespace, curly-quote and non-breaking-space normalisation.

**If a quote fails:**
- Open the saved page and find the passage using the `closest:` text.
- If the page text differs (wrong wording, different translation edition, wrong page), do **not** edit the quote to make it pass and do not tweak the verifier. Recopy the exact words from the page into the lesson's `quote` (max 25 words, screened against SYLLABUS 1.2), and check that the summary and questions still follow from it. Better: leave it DRAFT and ask the agent to redo that lesson from the page.
- If the page is the wrong one (index page, other chapter), fix the lesson `url`, save the new page under the new filename.
- Anything you cannot match stays DRAFT. That is correct behaviour.
- Run `git diff content/` after each `verify`: it rewrites `content/tier-*.json` and `docs/verify-report.md`.

## (d) Group 2: stubs

Process (CLAUDE.md rule 1, SYLLABUS 1.1/1.2, FINAL_REPORT "Fill the stubs"):
1. Read the candidate source (the stub's `candidates` field names it) on the real page, in a normal browser.
2. Screen it against SYLLABUS 1.2: banned words, excluded topics (succession, Ziyarat, the named people, curses, blame, disputed verses), Tier 7 rules in SYLLABUS 1.3. If it fails screening, pick another passage or leave DRAFT.
3. Copy one exact quote of 25 words or fewer (Qur'an: from `en.qarai.txt`). Never write or paraphrase.
4. Add `sources` (book, author, edition, locator, exact page `url`, quote), a summary that restates only the quote and page, a hook, a familyNote, and 2 to 3 questions answerable from quote + summary only.
5. Save the page to `.cache/pages/<name>.html` as in (c) and run `pnpm verify`. DRAFT becomes PREVIEW only on pass.

| Slug | Title | Candidate source (from JSON) |
|---|---|---|
| 4.1.1 | Present in Worship | MIZAN Vol. 1, al-Fatiha 1:5 commentary (a passage not used in 2.2.2) |
| 4.2.1 | Beginning in God's Name | MIZAN Vol. 1, al-Fatiha 1:1 commentary |
| 4.3.1 | Morning and Evening | SAHIFA Supplication 6 (morning and evening, candidate) |
| 4.3.3 | Finishing the Book | SAHIFA Supplication 42 (completing the Qur'an, candidate) |
| 5.1.1 | Think Before You Speak | NAHJ Saying 40 (candidate: the wise person's tongue is behind his heart) |
| 5.2.1 | Asking for Noble Character | SAHIFA Supplication 20 (noble moral traits, candidate) |
| 5.3.3 | A Father's Advice | NAHJ Letter 31 (a passage not used in Tiers 1-2) |
| 6.1.1 | Khadijah's Trust | MESSAGE Ch. 9 (a passage not used in Tier 3) |
| 6.1.2 | The Year of Sorrow | MESSAGE Ch. 23 (passage on their deaths) |
| 6.1.3 | Abu Talib's Protection | MESSAGE Ch. 9 or Ch. 23 (Abu Talib passages) |
| 6.2.1 | A Simple Marriage | MESSAGE Ch. 28 (read in full and screen first; if it fails screening, the lesson stays DRAFT) |
| 6.2.2 | Habituate Your Heart to Mercy | NAHJ Letter 53 (candidate: passage on mercy toward the people) |
| 6.2.3 | Knowledge for the Young | NAHJ Letter 31 (passage on youth and learning) |
| 6.3.1 | Ja'far, the Spokesman | MESSAGE Ch. 17 (a passage not used in Tier 3) |
| 6.3.2 | Refugees With Dignity | MESSAGE Ch. 17 |
| 6.3.3 | Family in Hardship | MESSAGE Ch. 23 (or another cleared chapter) |
| 6.4.1 | The Teacher in Supplication | SAHIFA introduction or Supplication 1 |
| 6.4.2 | Praying for Others | SAHIFA (a supplication for others; confirm its number and title) |
| 7.1.1 | Reform, Not Ambition | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply), chapter "The Will" (his will stating his aim) |
| 7.1.2 | Refusing Coerced Allegiance | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply), "Departure from Medina" |
| 7.1.3 | Leaving With Family | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply), "Departure from Medina" |
| 7.2.1 | In Mecca | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply), "In Mecca" |
| 7.2.2 | Free to Leave | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply) (the night before 'Ashura, when he releases his companions) |
| 7.2.3 | Loyal Companions | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply) (the companions' reply) |
| 7.3.1 | An Appeal to Conscience | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply) (Husayn's address on 'Ashura) |
| 7.3.2 | Dignity Over Humiliation | MAQTAL (Tier 7 rules in SYLLABUS 1.3 apply) (candidate: his words on dignity and humiliation) |
| 7.4.2 | Prayer After Tragedy | SAHIFA (a supplication in hardship; confirm its number) |
| 8.1.1 | Knowledge Guards You | NAHJ Saying 147 (candidate: the saying to Kumayl) |
| 8.2.1 | Choice and Responsibility | NAHJ Saying 78 (candidate; check the OCR typo, and if the text is corrupted, pick another saying on this theme) |
| 8.3.1 | Beyond Comparison | NAHJ Sermon 1 (a passage not used in Tier 1) |
| 8.4.1 | Justice for the Weak | NAHJ Letter 53 (candidate: passage on the lowest classes) |
| 9.1.1 | The Qur'an Explains Itself | MIZAN Foreword (a passage not used in 2.3.2) |
| 9.1.2 | Chapters as Wholes | MIZAN Vol. 1, al-Fatiha commentary |
| 9.2.1 | Who Compiled Nahj al-Balagha | NAHJ Al-Islam.org introduction page |
| 9.2.2 | Numbers Differ by Edition | NAHJ introduction / edition note (if no source states it, the lesson stays DRAFT) |
| 9.2.3 | Reading a Saying Closely | NAHJ Saying 82 (full five teachings) |
| 9.3.1 | Reading Supplications | SAHIFA introduction |
| 9.3.2 | Ethics Inside Prayer | SAHIFA Supplication 20 (a passage not used in 5.2.1) |
| 9.3.3 | Praying in Your Own Words | SAHIFA Supplication 1 |
| 9.4.1 | Reading Biography Critically | MESSAGE (preface or a cleared chapter) |
| 10.1.2 | Viral Quotes | NAHJ Saying 98 (reuse, with a new scenario) |
| 10.1.3 | Saying "I Don't Know" Online | NAHJ Saying 82 |
| 10.2.2 | Brother in Faith, Equal in Creation | NAHJ Letter 53 (two kinds) |
| 10.3.1 | Truth Over Superstition | MESSAGE Ch. 55 (eclipse) |
| 10.3.3 | Do Every Job Well | MESSAGE Ch. 55 ("solid way") |

**Could any stub use the Qur'an file instead?** None of the 45 stubs has a Qur'an candidate; all point at al-Islam.org books (NAHJ, MIZAN, SAHIFA, MESSAGE, MAQTAL). `content/sources/en.qarai.txt` (format `surah|ayah|text`) can be used without any page save, but swapping source changes what the lesson teaches, so it is the owner's call and each verse must pass SYLLABUS 1.2 screening (no disputed verses). Stubs whose theme maps directly onto a verse in the file (suggestions only, nothing decided or written):
- 4.1.1 Present in Worship: the lesson theme is 1:5 ("You [alone] do we worship...") which is in the file.
- 4.2.1 Beginning in God's Name: 1:1 is in the file.
- 9.1.2 Chapters as Wholes: Surah 1 as a whole (1:1-7) is in the file.
- 4.3.3 Finishing the Book, 9.1.1 The Qur'an Explains Itself, 8.x/10.x ethics lessons: would need a verse chosen by the owner; no verse is pre-selected.
The rest (Tier 6 Prophet's family, Tier 7 Karbala/Maqtal, Sahifa supplications, Nahj sayings, Message chapters) need the real book text and so need a hand-saved page.

## (e) Approval

Verification only gets a lesson to `PREVIEW` ("Preview — under review" label). `APPROVED` (no label) can be set only by the owner after reading it. Agents must never set it.
