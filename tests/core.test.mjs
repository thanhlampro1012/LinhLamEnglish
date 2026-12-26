import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DAY, INTERVALS, REVIEW_GAPS, LEVELS,
  CLAUDE_DEFAULT, AI_MODELS, FIRESTORE_WARN_BYTES, FIRESTORE_MAX_BYTES,
  esc, escJs, safeHttpUrl, isAllowedDictUrl, validateFbConfig, cleanKey, safeName, mdLite, migrateAiModel,
  normEn, normVi, lev, sim, famOf, normPos, splitTermCell, parseSenses, plainDef,
  syllables, inflections, highlightTerm, blankTerm, cambridgeUrl, oxfordUrl, fixUS, isFormula, jsonRepair,
  parseDictApi, parseGoogle, defFromLookup, enFromLookup, posFromLookup,
  normalizeCard, cardState, isDue, strength, gradeCard,
  packProgress, unpackProgress, mergeP, mergeSnaps, normalizeLegacyBackup, parseAndMergeBackup, estimateDocBytes, checkFirestoreBudget, pruneSnapshotHistory,
  addDays, fmtDay, vnToday, isValidDayKey, mondayOfWeek, resolveLessonCycle, buildRollingSchedule, computeCycleReviews,
  scorePron, diffChars, normalizePhoneme, extractWeakPhonemes, mergePhonemeStats, topWeakPhonemes,
  cardsMatchingPhoneme, shadowingTips, evaluateTask2Sentence,
  rdNorm, ieltsBand, stripLetter, stripSeq, rdCheckAnswer, rdLemmas
} from '../core-utils.js';

import { TOPIC_BANK, PHRASE_BANK, ICONS } from '../vocab-bank.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('P0/P1 Security, XSS & URL sanitization', () => {
  it('esc() escapes HTML meta-characters safely', () => {
    assert.equal(esc('<img src=x onerror="alert(1)">\'&'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&#39;&amp;');
    assert.equal(esc(null), '');
  });

  it('escJs() neutralizes quotes, angle brackets, backslashes and line breaks', () => {
    const out = escJs("it's </script>\n\\x\"");
    assert.ok(!out.includes('</script>'));
    assert.ok(!out.includes('\n'));
    assert.ok(out.includes("\\'"));
    assert.ok(out.includes('\\u003c'));
  });

  it('safeHttpUrl() allows only http/https URLs and rejects javascript/data/vbscript/relative schemes', () => {
    assert.equal(safeHttpUrl('https://dictionary.cambridge.org/dictionary/english/test'), 'https://dictionary.cambridge.org/dictionary/english/test');
    assert.equal(safeHttpUrl('http://example.com/a?b=1'), 'http://example.com/a?b=1');
    assert.equal(safeHttpUrl('javascript:alert(1)'), '');
    assert.equal(safeHttpUrl('JAVASCRIPT:alert(1)'), '');
    assert.equal(safeHttpUrl('data:text/html,<script>alert(1)</script>'), '');
    assert.equal(safeHttpUrl('vbscript:msgbox(1)'), '');
    assert.equal(safeHttpUrl('//evil.com/x'), '');
    assert.equal(safeHttpUrl(''), '');
  });

  it('isAllowedDictUrl() validates strict Cambridge/Oxford hostnames', () => {
    assert.equal(isAllowedDictUrl('https://dictionary.cambridge.org/dictionary/english/habit'), true);
    assert.equal(isAllowedDictUrl('https://www.oxfordlearnersdictionaries.com/definition/english/habit'), true);
    assert.equal(isAllowedDictUrl('https://dictionary.cambridge.org.evil.com/fake'), false);
    assert.equal(isAllowedDictUrl('https://evil.com/dictionary.cambridge.org'), false);
    assert.equal(isAllowedDictUrl('javascript:alert(1)'), false);
  });

  it('validateFbConfig() accepts valid Firebase web config and rejects malformed/malicious objects', () => {
    const good = validateFbConfig({
      apiKey: 'AIzaSyTestKey123',
      authDomain: 'my-app.firebaseapp.com',
      projectId: 'my-app-123',
      appId: '1:12345:web:abcdef',
      ignoredEvil: '<script>'
    });
    assert.deepEqual(good, {
      apiKey: 'AIzaSyTestKey123',
      authDomain: 'my-app.firebaseapp.com',
      projectId: 'my-app-123',
      appId: '1:12345:web:abcdef'
    });
    assert.equal(validateFbConfig(null), null);
    assert.equal(validateFbConfig({ apiKey: 'x', authDomain: 'not a domain', projectId: 'ok', appId: '1' }), null);
    assert.equal(validateFbConfig({ apiKey: 'x', authDomain: 'a.firebaseapp.com', projectId: '../bad', appId: '1' }), null);
  });

  it('mdLite() escapes raw HTML before formatting bold/bullets', () => {
    const rendered = mdLite('<script>alert(1)</script> **hello**');
    assert.ok(!rendered.includes('<script>'));
    assert.ok(rendered.includes('&lt;script&gt;'));
    assert.ok(rendered.includes('<b>hello</b>'));
  });
});

describe('P1 Claude model IDs & migration', () => {
  it('uses valid Anthropic 4.5 model IDs (never invalid 5.5 IDs)', () => {
    assert.equal(CLAUDE_DEFAULT, 'claude-haiku-4-5');
    const ids = AI_MODELS.map(([id]) => id);
    assert.deepEqual(ids, ['claude-haiku-4-5', 'claude-sonnet-4-5']);
  });

  it('migrates legacy invalid 5-5 IDs cleanly', () => {
    assert.equal(migrateAiModel('claude-haiku-5-5'), 'claude-haiku-4-5');
    assert.equal(migrateAiModel('claude-sonnet-5-5'), 'claude-sonnet-4-5');
    assert.equal(migrateAiModel('claude-sonnet-4-5'), 'claude-sonnet-4-5');
    assert.equal(migrateAiModel(''), 'claude-haiku-4-5');
  });
});

describe('SRS grading, card normalization & progress packing', () => {
  it('gradeCard() promotes box on correct answers and lapses to box 1 on wrong answers', () => {
    const c = normalizeCard({ term: 'sustainable', definition: '[adj] bền vững' });
    assert.equal(cardState(c), 'new');
    assert.equal(strength(c), 0);

    const t0 = 1_700_000_000_000;
    const g1 = gradeCard(c, true, t0);
    assert.equal(g1.wasNew, true);
    assert.equal(c.srs.box, 1);
    assert.equal(c.srs.due, t0 + INTERVALS[1] * DAY);
    assert.equal(cardState(c), 'learning');

    gradeCard(c, true, t0 + DAY);
    gradeCard(c, true, t0 + 4 * DAY);
    assert.equal(c.srs.box, 3);
    assert.equal(cardState(c), 'familiar');
    assert.equal(isDue(c, t0 + 4 * DAY + 1000), false);
    assert.equal(isDue(c, c.srs.due + 1), true);

    gradeCard(c, true, t0 + 12 * DAY);
    gradeCard(c, true, t0 + 30 * DAY);
    assert.equal(c.srs.box, 5);
    assert.equal(cardState(c), 'mastered');
    assert.equal(strength(c), 1);

    // Wrong answer lapses to box 1 with 10-minute retry delay
    gradeCard(c, false, t0 + 60 * DAY);
    assert.equal(c.srs.box, 1);
    assert.equal(c.srs.wrong, 1);
    assert.equal(c.srs.due, t0 + 60 * DAY + 10 * 60 * 1000);
  });

  it('packProgress / unpackProgress round-trips SRS and pronunciation state', () => {
    const c = normalizeCard({ term: 'mitigate' });
    gradeCard(c, true, 123456);
    c.pron = { best: 91, last: 88, tries: 3, t: 123999 };
    const packed = packProgress(c);
    const target = normalizeCard({ term: 'mitigate' });
    unpackProgress(target, packed);
    assert.deepEqual(target.srs, c.srs);
    assert.deepEqual(target.pron, c.pron);
  });
});

describe('P1/P3 Rolling 7-Day Lesson Schedule', () => {
  const sampleTemplates = [
    { so: 1, title: 'Buổi 1', dayOffset: 0, words: ['a', 'b'] },
    { so: 2, title: 'Buổi 2', dayOffset: 1, words: ['c', 'd'] },
    { so: 3, title: 'Buổi 3', dayOffset: 2, words: ['e', 'f'] },
    { so: 4, title: 'Buổi 4', dayOffset: 3, words: ['g', 'h'] },
    { so: 5, title: 'Buổi 5', dayOffset: 4, words: ['i', 'j'] },
    { so: 6, title: 'Buổi 6', dayOffset: 5, words: ['k', 'l'] },
    { so: 7, title: 'Buổi 7 (Ôn tập)', dayOffset: 6, review: true, words: [] }
  ];

  it('mondayOfWeek() resolves Vietnam-date Mondays accurately including 2026-12-25', () => {
    assert.equal(mondayOfWeek('2026-12-25'), '2026-12-21'); // Friday -> Monday
    assert.equal(mondayOfWeek('2026-12-21'), '2026-12-21'); // Monday -> same Monday
    assert.equal(mondayOfWeek('2026-12-27'), '2026-12-21'); // Sunday -> Monday of that week
  });

  it('resolveLessonCycle() rolls expired or unset dates to current week Monday', () => {
    const rUnset = resolveLessonCycle('2026-12-25', null, 7);
    assert.equal(rUnset.start, '2026-12-21');
    assert.equal(rUnset.dayIndex, 4);
    assert.equal(rUnset.autoRolled, true);

    // Expired old hardcoded cycle (2026-11-23) auto-rolls to current active week
    const rExpired = resolveLessonCycle('2026-12-25', '2026-11-23', 7);
    assert.equal(rExpired.start, '2026-12-21');
    assert.equal(rExpired.dayIndex, 4);
    assert.equal(rExpired.resetSuggested, true);

    // Active custom start date stays anchored
    const rActive = resolveLessonCycle('2026-12-25', '2026-12-24', 7);
    assert.equal(rActive.start, '2026-12-24');
    assert.equal(rActive.dayIndex, 1);
    assert.equal(rActive.autoRolled, false);
  });

  it('buildRollingSchedule() & computeCycleReviews() activate today and pull [1, 3, 7, 14]-day reviews', () => {
    const today = '2026-12-25';
    const cycle = resolveLessonCycle(today, null, 7);
    const sched = buildRollingSchedule(sampleTemplates, cycle.start);
    assert.equal(sched[0].date, '2026-12-21');
    assert.equal(sched[4].date, '2026-12-25');
    assert.equal(sched[6].date, '2026-12-27');

    // Create a card studied 7 days ago and another currently due
    const now = new Date('2026-12-25T10:00:00Z').getTime();
    const card7d = normalizeCard({ term: 'resilient' });
    card7d.srs = { box: 2, due: now + 5 * DAY, seen: 2, right: 2, wrong: 0, last: now - 7 * DAY };
    const cardDue = normalizeCard({ term: 'congestion' });
    cardDue.srs = { box: 1, due: now - 1000, seen: 1, right: 1, wrong: 0, last: now - 2 * DAY };
    const cardFresh = normalizeCard({ term: 'brandnew' });

    const rev = computeCycleReviews(today, sched, [card7d, cardDue, cardFresh], now);
    assert.equal(rev.todayLesson.so, 5);
    assert.deepEqual(rev.gaps, REVIEW_GAPS);
    // Day 5 (2026-12-25): -1d = Day 4 (so 4), -3d = Day 2 (so 2)
    assert.deepEqual(rev.lessonReviews.map(x => [x.g, x.lesson.so]), [[1, 4], [3, 2]]);
    assert.deepEqual(rev.dueCards.map(c => c.term), ['resilient', 'congestion']);

    // On Day 7 (review day 2026-12-27), pulls all 6 earlier days
    const revSun = computeCycleReviews('2026-12-27', sched, [], now);
    assert.equal(revSun.todayLesson.so, 7);
    assert.equal(revSun.lessonReviews.length, 6);
  });

  it('vnToday(), isValidDayKey(), addDays(), fmtDay() format dates reliably', () => {
    assert.equal(isValidDayKey('2026-12-25'), true);
    assert.equal(isValidDayKey('bad-date'), false);
    assert.equal(addDays('2026-12-25', 7), '2027-01-01');
    assert.match(vnToday(), /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(fmtDay('2026-12-25'), 'T6 25/12');
  });
});

describe('P2 Sync merge & Firestore 950 KB budget pruning', () => {
  it('mergeSnaps() merges progress, keeps latest timestamps, and respects deletions', () => {
    const a = {
      v: 5, updatedAt: 100, prefs: { accent: 'uk' },
      progress: { c1: [2, 500, 2, 2, 0, 200, 80, 80, 1, 150] },
      dailyDev: { d1: { '2026-12-25': { seen: 5 } } },
      deleted: { oldSet: 300 },
      mine: [{ id: 's1', updatedAt: 200, cards: [{ id: 'k1', srs: { box: 2, last: 200 }, pron: { best: 70, t: 100 } }] }]
    };
    const b = {
      v: 5, updatedAt: 250, prefs: { accent: 'us' },
      progress: { c1: [4, 900, 4, 4, 0, 350, 60, 60, 1, 120] },
      dailyDev: { d1: { '2026-12-25': { seen: 8 } }, d2: { '2026-12-25': { seen: 3 } } },
      deleted: {},
      mine: [
        { id: 'oldSet', updatedAt: 150, cards: [] },
        { id: 's1', updatedAt: 180, cards: [{ id: 'k1', srs: { box: 1, last: 100 }, pron: { best: 95, t: 300 } }] }
      ]
    };
    const m = mergeSnaps(a, b);
    assert.equal(m.prefs.accent, 'us');
    assert.equal(m.progress.c1[0], 4); // newer srs from b
    assert.equal(m.progress.c1[6], 80); // newer pron from a
    assert.equal(m.dailyDev.d1['2026-12-25'].seen, 8);
    assert.equal(m.dailyDev.d2['2026-12-25'].seen, 3);
    assert.equal(m.mine.length, 1); // oldSet deleted at t=300 > 150
    assert.equal(m.mine[0].cards[0].srs.box, 2);
    assert.equal(m.mine[0].cards[0].pron.best, 95);
  });

  it('checkFirestoreBudget() detects warning & overLimit thresholds and pruneSnapshotHistory() trims bloat', () => {
    const small = checkFirestoreBudget('{"ok":true}');
    assert.equal(small.warn, false);
    assert.equal(small.overLimit, false);

    const bigWarn = checkFirestoreBudget('x'.repeat(FIRESTORE_WARN_BYTES + 10));
    assert.equal(bigWarn.warn, true);
    assert.equal(bigWarn.overLimit, false);

    const over = checkFirestoreBudget('x'.repeat(FIRESTORE_MAX_BYTES + 10));
    assert.equal(over.overLimit, true);

    const prefs = {
      chat: Array.from({ length: 30 }, (_, i) => ({ role: 'user', text: 'msg ' + i })),
      aiHistory: Array.from({ length: 12 }, (_, i) => ({ query: 'q' + i })),
      readHist: Array.from({ length: 25 }, (_, i) => ({ topic: 't' + i })),
      readSeen: Array.from({ length: 200 }, (_, i) => 'w' + i)
    };
    const res = pruneSnapshotHistory(prefs);
    assert.equal(res.removed, 20 + 7 + 10 + 80);
    assert.equal(prefs.chat.length, 10);
    assert.equal(prefs.aiHistory.length, 5);
    assert.equal(prefs.readHist.length, 15);
    assert.equal(prefs.readSeen.length, 120);
    assert.equal(estimateDocBytes('tiếng Việt') > 'tiếng Việt'.length, true);
  });
});

describe('P3 Pronunciation, Phoneme Weakness Notebook & IELTS Task 2', () => {
  it('scorePron() & diffChars() score pronunciation accurately', () => {
    const perfect = scorePron('sustainable', [{ t: 'sustainable', c: 0.95 }]);
    assert.ok(perfect.score >= 95);
    const partial = scorePron('sustainable', [{ t: 'sustain', c: 0.8 }]);
    assert.ok(partial.score > 30 && partial.score < 80);
    const diff = diffChars('cat', 'cut');
    assert.deepEqual(diff, [true, false, true]);
  });

  it('extractWeakPhonemes(), mergePhonemeStats(), topWeakPhonemes() & cardsMatchingPhoneme() work end-to-end', () => {
    const c1 = normalizeCard({ term: 'thought', ipaUK: '/θɔːt/', ipaUS: '/θɔːt/' });
    const c2 = normalizeCard({ term: 'achieve', ipaUK: '/əˈtʃiːv/', ipaUS: '/əˈtʃiːv/' });
    const c3 = normalizeCard({ term: 'pollution', ipaUK: '/pəˈluːʃn/', ipaUS: '/pəˈluːʃn/' });

    // Gemini AI sound breakdown
    const aiWeak = extractWeakPhonemes(c1, {
      ai: true, score: 62,
      data: { sounds: [{ ipa: '/θ/', status: 'bad' }, { ipa: '/ɔː/', status: 'good' }, { ipa: '/t/', status: 'ok' }] }
    });
    assert.deepEqual(aiWeak, [{ phoneme: 'θ', weight: 2 }, { phoneme: 't', weight: 1 }]);

    // Browser SpeechRecognition fallback
    const srWeak = extractWeakPhonemes(c2, { ai: false, score: 55, heard: 'achiv' }, 'uk');
    assert.ok(srWeak.some(x => x.phoneme === 'tʃ'));

    let stats = mergePhonemeStats({}, aiWeak, 'thought', 1000);
    stats = mergePhonemeStats(stats, [{ phoneme: 'θ', weight: 2 }], 'through', 2000);
    stats = mergePhonemeStats(stats, srWeak, 'achieve', 3000);

    const top = topWeakPhonemes(stats, 5);
    assert.equal(top[0].phoneme, 'θ');
    assert.equal(top[0].count, 4);
    assert.deepEqual(top[0].words, ['through', 'thought']);
    assert.ok(top[0].tip.length > 10);

    const matched = cardsMatchingPhoneme([c1, c2, c3], ['θ', 'tʃ']);
    assert.deepEqual(matched.map(c => c.term), ['thought', 'achieve']);
    assert.equal(normalizePhoneme('/ˈtʃiː/'), 'tʃiː');
  });

  it('shadowingTips() detects consonant-to-vowel linking and chunking', () => {
    const tips = shadowingTips('Public transport is an effective solution to urban congestion in modern cities.', 'congestion');
    assert.ok(tips.some(t => t.includes('‿')));
    assert.ok(tips.some(t => t.includes('congestion')));
    assert.ok(tips.some(t => t.includes('chunking')));
  });

  it('evaluateTask2Sentence() rewards strong academic Task 2 sentences and flags weak/informal ones', () => {
    const card = normalizeCard({ term: 'congestion', family: { n: 'congestion', v: 'congest', adj: 'congested', adv: '' } });
    const strong = evaluateTask2Sentence(
      'However, investing heavily in reliable public transport can substantially reduce traffic congestion in major metropolitan areas.',
      card
    );
    assert.equal(strong.score, 100);
    assert.equal(strong.usesTerm, true);

    const weak = evaluateTask2Sentence("i don't like traffic stuff", card);
    assert.ok(weak.score < 40);
    assert.equal(weak.usesTerm, false);
  });
});

describe('Dictionary, Text & IELTS Reading helpers', () => {
  it('handles vocab parsing, inflections, highlighting, blanking and dict parsers', () => {
    assert.equal(normEn('Don’t  stop!'), "don't stop");
    assert.equal(normVi('Đánh giá'), 'danh gia');
    assert.equal(lev('kitten', 'sitting'), 3);
    assert.ok(sim('habit', 'habit') === 1);
    assert.deepEqual(famOf('n=economy; adj=economic'), { n: 'economy', v: '', adj: 'economic', adv: '' });
    assert.equal(normPos('Noun / Verb'), 'n, v');
    assert.deepEqual(splitTermCell('habit (n.) /ˈhæb.ɪt/'), { term: 'habit', pos: 'n', ipa: ['/ˈhæb.ɪt/'] });
    assert.equal(plainDef('[n] thói quen; [v] quen'), 'thói quen; quen');
    assert.ok(syllables('/əˈtʃiːv/').some(s => s.st === 1));
    assert.ok(inflections('study').includes('studied'));
    assert.ok(highlightTerm('She studied hard.', 'study').includes('<b'));
    assert.equal(blankTerm('She studied hard.', 'study'), 'She _____ hard.');
    assert.equal(isFormula('S + have + V3'), true);
    assert.equal(isFormula('sustainable'), false);
    assert.equal(cleanKey('AIza Sy\n123!'), 'AIzaSy123');
    assert.equal(safeName('Từ vựng IELTS 7.0!'), 'Tu-vung-IELTS-70');
    assert.equal(fixUS('/ˈbiːt/'), '/ˈbiːt/');
    assert.equal(jsonRepair('```json\n{"a": 1,}\n```'), '{"a": 1}');
    assert.equal(cambridgeUrl('carry out'), 'https://dictionary.cambridge.org/dictionary/english-vietnamese/carry-out');
    assert.equal(oxfordUrl('carry out'), 'https://www.oxfordlearnersdictionaries.com/definition/english/carry-out');

    const dict = parseDictApi([{
      phonetics: [{ text: '/tɛst/', audio: '//a.com/test-uk.mp3' }],
      meanings: [{ partOfSpeech: 'noun', definitions: [{ definition: 'an exam', example: 'take a test' }] }]
    }]);
    assert.equal(dict.uk, '/tɛst/');
    assert.equal(dict.audio.uk, 'https://a.com/test-uk.mp3');

    const g = parseGoogle([[['bài kiểm tra']], [['noun', ['bài kiểm tra', 'thử nghiệm']]]]);
    assert.equal(g.primary, 'bài kiểm tra');
    const merged = { term: 'test', primary: g.primary, groups: [{ pos: 'n', en: dict.groups[0].en, vi: g.groups[0].vi }] };
    assert.ok(defFromLookup(merged).includes('[n]'));
    assert.ok(enFromLookup(merged).includes('an exam'));
    assert.equal(posFromLookup(merged), 'n');
  });

  it('handles IELTS Reading scoring, band conversion, answer checking & lemmas', () => {
    assert.equal(ieltsBand(39, 40), 9);
    assert.equal(ieltsBand(30, 40), 7);
    assert.equal(ieltsBand(0, 0), 2);
    assert.equal(rdNorm('The Solar Energy!'), 'solar energy');
    assert.equal(stripLetter('A. First option'), 'First option');
    assert.deepEqual(stripSeq(['A. One', 'B. Two'], ['A', 'B']), ['One', 'Two']);
    assert.equal(rdCheckAnswer({ type: 'gap' }, { answer: 'solar panel', accept: ['panels'] }, 'the solar panel'), 1);
    assert.equal(rdCheckAnswer({ type: 'multi' }, { answer: 'A, C', span: 2 }, 'A, B'), 1);
    assert.equal(rdCheckAnswer({ type: 'tfng' }, { answer: 'TRUE' }, 'true'), 1);
    assert.ok(rdLemmas('policies').includes('policy'));
    assert.ok(rdLemmas('running').includes('run'));
  });
});

describe('P2 Vocab bank, Service Worker, Firestore rules & Manifest integrity', () => {
  it('vocab-bank.js preserves full vocabulary bank (>= 1,950 words across A1-C2) and SVG icons', () => {
    let total = 0;
    const levels = new Set();
    for (const topic of TOPIC_BANK) {
      for (const [lv, items] of Object.entries(topic.levels || {})) {
        levels.add(lv);
        total += items.length;
      }
    }
    assert.ok(TOPIC_BANK.length >= 15, `Expected >= 15 categories, got ${TOPIC_BANK.length}`);
    assert.ok(PHRASE_BANK.length >= 5);
    assert.ok(total >= 1950, `Expected >= 1950 vocab items, got ${total}`);
    for (const lv of LEVELS) assert.ok(levels.has(lv), `Missing CEFR level ${lv}`);
    assert.ok(Object.keys(ICONS).length >= 80);
  });

  it('index.html & app.js preserve warm notebook palette, A11y attributes, and zero security regressions', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

    // Warm paper notebook identity preserved
    assert.ok(html.includes('#f7f5f0'));
    assert.ok(html.includes('#fffdf8'));
    assert.ok(html.includes('#24507a'));
    assert.ok(html.includes('Source Serif 4'));
    assert.ok(html.includes('Be Vietnam Pro'));

    // Privacy & model invariants
    assert.ok(!/pollinations\.ai/i.test(html + appJs));
    assert.ok(!/claude-(haiku|sonnet)-5-5/i.test(html + appJs));
    assert.ok(!/function\s+autoBtnIcons/i.test(html + appJs));

    // Zero interpolated inline event handlers
    assert.equal(/on(click|change|input|keydown|submit)=["'][^"']*\$\{/.test(appJs), false);
    assert.equal(/on(click|change|input|keydown|submit)=["'][^"']*\$\{/.test(html), false);

    // Accessibility landmarks & modal dialog roles
    assert.ok(html.includes('aria-label="Điều hướng chính"'));
    assert.ok(appJs.includes('role="dialog" aria-modal="true"'));
    assert.ok(appJs.includes('URL.revokeObjectURL'));
    assert.ok(appJs.includes("addEventListener('beforeunload'"));
    assert.match(html, /serviceWorker\.register\(["']\.\/sw\.js["']/);

    // Single unified importBackup/exportBackup definitions (no shadowed duplicate, no temporary STORE_KEY overwrite)
    assert.equal((appJs.match(/^\s*importBackup\s*\(/gm) || []).length, 1);
    assert.equal((appJs.match(/^\s*exportBackup\s*\(/gm) || []).length, 1);
    assert.equal(appJs.includes('localStorage.setItem(STORE_KEY,JSON.stringify(obj))'), false);
  });

  it('parseAndMergeBackup handles legacy, STORE5 and malformed files cleanly without overwriting newer progress', () => {
    const newerCard = normalizeCard({ id: 'card-vn', term: 'bền vững', definition: '[adj] bền vững lâu dài' });
    gradeCard(newerCard, true, 2_000_000_000);
    gradeCard(newerCard, true, 2_000_100_000);
    const currentSnap = {
      v: 5,
      updatedAt: 2_000_200_000,
      owner: 'owner-uid',
      mine: [{ id: 'set-mine', title: 'Bộ Tiếng Việt', updatedAt: 2_000_200_000, cards: [newerCard] }],
      progress: { 'preset-1': packProgress(newerCard) },
      presetMeta: {},
      dailyDev: { 'dev-a': { '2026-12-26': { r: 5, ok: 5, bad: 0, nw: 2, pron: 0, pronSum: 0 } } },
      prefs: { accent: 'uk', lessonSteps: { '2026-12-26': { s1: true } } },
      deleted: {},
      presetResetAt: 0
    };

    // 1. Malformed JSON / wrong shape / corrupted nested STORE5 fields rejected cleanly without throwing
    assert.equal(parseAndMergeBackup('{broken', currentSnap, 'dev-legacy').ok, false);
    assert.equal(parseAndMergeBackup(JSON.stringify({ hello: 'world' }), currentSnap, 'dev-legacy').ok, false);
    assert.equal(parseAndMergeBackup(JSON.stringify({ v: 5, mine: 'bad', progress: {} }), currentSnap, 'dev-legacy').ok, false);
    assert.equal(parseAndMergeBackup(JSON.stringify({ v: 5, mine: [null], progress: {} }), currentSnap, 'dev-legacy').ok, false);
    assert.equal(parseAndMergeBackup(JSON.stringify({ v: 5, mine: [], progress: 'bad' }), currentSnap, 'dev-legacy').ok, false);

    // 2. Legacy pre-v5 backup with Vietnamese diacritics, older card progress on shared set, plus separate legacy set
    const olderCard = normalizeCard({ id: 'card-vn', term: 'bền vững', definition: '[adj] bền vững' });
    gradeCard(olderCard, true, 1_500_000_000);
    const extraLegacyCard = normalizeCard({ id: 'card-extra', term: 'phát triển', definition: '[v] phát triển' });
    gradeCard(extraLegacyCard, true, 1_800_000_000);
    const legacyJson = JSON.stringify({
      updatedAt: 1_800_000_000,
      sets: [
        { id: 'set-mine', preset: false, title: 'Bộ Tiếng Việt', updatedAt: 1_500_000_000, cards: [olderCard] },
        { id: 'set-legacy-only', preset: false, title: 'Bộ Đọc Hiểu Cũ', updatedAt: 1_800_000_000, cards: [extraLegacyCard] },
        { id: 'preset-a1', preset: true, bestMatchTime: 18, cards: [{ ...extraLegacyCard, id: 'preset-2' }] }
      ],
      daily: { '2026-12-26': { r: 3, ok: 3, bad: 0, nw: 1, pron: 0, pronSum: 0 } },
      prefs: { accent: 'us', lessonSteps: { '2026-12-25': { s2: true } } }
    });
    const resLegacy = parseAndMergeBackup(legacyJson, currentSnap, 'dev-legacy');
    assert.equal(resLegacy.ok, true);
    assert.equal(resLegacy.kind, 'legacy');
    assert.equal(resLegacy.merged.owner, 'owner-uid');
    assert.equal(resLegacy.merged.prefs.accent, 'uk'); // older prefs did not overwrite newer prefs
    assert.equal(resLegacy.merged.prefs.lessonSteps['2026-12-26'].s1, true);
    assert.equal(resLegacy.merged.prefs.lessonSteps['2026-12-25'].s2, true);
    assert.equal(resLegacy.merged.dailyDev['dev-a']['2026-12-26'].r, 5); // current device daily preserved
    assert.equal(resLegacy.merged.dailyDev['dev-legacy']['2026-12-26'].r, 3); // legacy daily isolated for additive dayStat
    assert.equal(resLegacy.merged.presetMeta['preset-a1'].bm, 18);
    assert.ok(resLegacy.merged.progress['preset-2']);
    const mergedMine = resLegacy.merged.mine.find(s => s.id === 'set-mine');
    assert.equal(mergedMine.title, 'Bộ Tiếng Việt');
    assert.equal(mergedMine.cards.find(c => c.id === 'card-vn').srs.box, 2); // newer SRS preserved
    const importedLegacySet = resLegacy.merged.mine.find(s => s.id === 'set-legacy-only');
    assert.equal(importedLegacySet.title, 'Bộ Đọc Hiểu Cũ');
    assert.equal(importedLegacySet.cards[0].term, 'phát triển');

    // 3. STORE5 backup with newer prefs does NOT wipe newer SRS progress on another card
    const v5Backup = JSON.stringify({
      v: 5,
      updatedAt: 2_500_000_000,
      owner: 'other-user',
      mine: [],
      progress: { 'preset-1': [1, 1_000_000, 1, 1, 0, 1_000_000, 0, 0, 0, 0] },
      presetMeta: {},
      dailyDev: {},
      prefs: { accent: 'us' },
      deleted: {},
      presetResetAt: 0
    });
    const resV5 = parseAndMergeBackup(v5Backup, currentSnap, 'dev-a');
    assert.equal(resV5.ok, true);
    assert.equal(resV5.kind, 'v5');
    assert.equal(resV5.merged.owner, 'owner-uid'); // active owner kept
    assert.equal(resV5.merged.progress['preset-1'][0], 2); // newer SRS box=2 kept despite older progress in newer-prefs backup
  });

  it('sw.js, firestore.rules & manifest.webmanifest are valid and complete', () => {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(sw.includes('APP_SHELL'));
    assert.ok(sw.includes('./core-utils.js'));
    assert.ok(sw.includes('./vocab-bank.js'));
    assert.ok(sw.includes('./app.js'));
    assert.ok(sw.includes('ignoreSearch: true'));
    assert.ok(sw.includes('caches.delete'));

    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    assert.ok(rules.includes('request.auth.uid == uid'));
    assert.ok(rules.includes('allow read, write: if false'));
    assert.ok(rules.includes('blob.size()'));

    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    assert.ok(manifest.name && manifest.start_url && Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    for (const ic of manifest.icons) {
      assert.ok(fs.existsSync(path.join(ROOT, ic.src)), `Missing icon ${ic.src}`);
    }
  });
});
