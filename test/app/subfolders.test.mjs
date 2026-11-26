// 하위 폴더(11/26) 시험: subject '상위/하위'(2단까지) — 이름 다듬기·읽기·검사, 순서, 묶기·합계(첫 화면은 상위만), 자리(한 칸 위),
// 옮길 곳 줄·칩, 보관·꺼내기, 이름 바꾸기(상위면 하위 앞부분도). 도구(quiz-maker-notion lib/folders.mjs)와 같은 예시를 쓴다
// 실행: npm run test:app
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCHIVE_LABEL, HOME, INBOX_LABEL, archiveTooLong, buildSubject, cardsOfPlace, cardsUnder, chipFolderNames, compareFolderNames,
  folderLabel, folderNameError, folderNames, folderPathLabel, folderRows, folderStats, fromArchive, groupCardsByFolder, isSubFolder,
  joinFolder, normalizeFolder, normalizePlace, parentPlace, parseSubject, pickerOptions, placeKey, planCardCount, planMove, planRename,
  renameCardIds, renamedFolder, similarFolder, splitFolder, subFolderNames, subFolderRows, toArchive, topFolderNames, topFolderOf,
} from '../../src/utils/folders.js';
import { groupHardSets } from '../../src/utils/hardMode.js';

test("하위 폴더 이름: '/' 앞뒤 공백 빼기, '상위/하위'(조각 둘·둘 다 있음)만 하위 폴더, 이상한 꼴은 이름 통째가 상위", () => {
  assert.equal(normalizeFolder(' 재배지식 / 생육 · 착과 '), '재배지식/생육·착과');
  assert.equal(normalizeFolder('재배지식/'), '재배지식/'); // 빈 조각은 고치지 않음(이름 검사가 막음)
  assert.deepEqual(splitFolder('재배지식/생육·착과'), { top: '재배지식', sub: '생육·착과' });
  assert.deepEqual(splitFolder(' 재배지식 / 양액 · 배지 '), { top: '재배지식', sub: '양액·배지' });
  assert.deepEqual(splitFolder('재배지식'), { top: '재배지식', sub: '' });
  for (const odd of ['재배지식/', '/양액', 'a/b/c']) assert.deepEqual(splitFolder(odd), { top: odd, sub: '' }, odd);
  assert.equal(topFolderOf('재배지식/생육·착과'), '재배지식');
  assert.equal(isSubFolder('재배지식/생육·착과'), true);
  assert.equal(isSubFolder('재배지식'), false);
  assert.equal(joinFolder('재배지식', ' 생육 · 착과 '), '재배지식/생육·착과');
  assert.equal(joinFolder('재배지식', ''), '재배지식');
  assert.equal(joinFolder('', '양액·배지'), '양액·배지'); // 만들 곳 '맨 위'
  assert.equal(folderPathLabel('재배지식/생육·착과'), '재배지식 › 생육·착과');
  assert.equal(folderPathLabel('컨설팅'), '컨설팅');
  // subject 읽기·쓰기
  assert.deepEqual(parseSubject('재배지식 / 생육·착과'), { kind: 'folder', name: '재배지식/생육·착과' });
  assert.deepEqual(parseSubject('[보관] 재배지식 / 양액·배지'), { kind: 'archive', origin: '재배지식/양액·배지' });
  assert.equal(buildSubject({ kind: 'folder', name: '재배지식 / 생육·착과' }), '재배지식/생육·착과');
  assert.equal(buildSubject({ kind: 'archive', origin: '재배지식/생육·착과' }), '[보관] 재배지식/생육·착과');
  for (const s of ['재배지식/생육·착과', '[보관] 재배지식/생육·착과']) assert.equal(buildSubject(parseSubject(s)), s);
});

test("하위 폴더 이름 검사: 전체 40자, '/' 는 한 번, 빈 조각 없음, 조각마다 '[' 시작·예약 이름 금지", () => {
  for (const ok of ['재배지식/생육·착과', '재배지식/기타', '기타/양액', `${'가'.repeat(20)}/${'나'.repeat(19)}`]) assert.equal(folderNameError(ok), '', ok);
  assert.match(folderNameError(`${'가'.repeat(20)}/${'나'.repeat(20)}`), /상위·하위를 합쳐 40자/);
  assert.match(folderNameError('a/b/c'), /한 단계까지만/);
  for (const bad of ['재배지식/', '/양액', ' / ']) assert.match(folderNameError(bad), /'\/' 앞뒤에 폴더 이름/, bad);
  assert.match(folderNameError('재배지식/[시험]'), /'\[' 로 시작/);
  assert.equal(folderNameError('재배지식/보관함'), "'보관함'은 폴더 이름으로 쓸 수 없습니다.");
  assert.equal(folderNameError('복습 차례/양액'), "'복습 차례'는 폴더 이름으로 쓸 수 없습니다.");
  // 보관 표시를 더해도 subject 한도 안('[보관] ' 5자 + 40자)
  const longest = `${'가'.repeat(20)}/${'나'.repeat(19)}`;
  assert.equal(archiveTooLong({ kind: 'folder', name: longest }), false);
  assert.equal(buildSubject({ kind: 'archive', origin: longest }), `[보관] ${longest}`);
});

test('하위 폴더 순서: 상위 가나다 → 기타 맨 뒤, 같은 상위 안에서는 상위 → 하위 가나다 → 하위 기타', () => {
  const names = ['기타', '재배지식/기타', '재배지식/양액·배지', '재배지식', '컨설팅', '재배지식/생육·착과', '26년 11월 환경설정값', '기타/옛것'];
  assert.deepEqual([...names].sort(compareFolderNames),
    ['26년 11월 환경설정값', '재배지식', '재배지식/생육·착과', '재배지식/양액·배지', '재배지식/기타', '컨설팅', '기타', '기타/옛것']);
});

const SUB_SETS = [
  { id: 101, title: '[Notion] 정식', subject: '재배지식/생육·착과', createdAt: '2026-11-20T00:00:00.000Z' },
  { id: 102, title: '[하드] [Notion] 정식', subject: '재배지식', createdAt: '2026-11-20T00:00:00.000Z' }, // 짝인 하드: subject 는 안 봄
  { id: 103, title: '[Notion] 배액', subject: '재배지식 / 양액·배지', createdAt: '2026-11-24T00:00:00.000Z' },
  { id: 104, title: '[Notion] 관수', subject: '재배지식/양액·배지', createdAt: '2026-11-24T00:00:00.000Z' },
  { id: 105, title: '[Notion] 조조가온', subject: '재배지식', createdAt: '2026-11-01T00:00:00.000Z' },
  { id: 106, title: '[Notion] 육묘', subject: '[보관] 재배지식/생육·착과', createdAt: '2026-11-01T00:00:00.000Z' },
  { id: 107, title: '컨설팅 보통', subject: '컨설팅', createdAt: '2026-11-03T00:00:00.000Z' },
  { id: 108, title: '[Notion] 프리나이트', subject: '환경/제어', createdAt: '2026-11-19T00:00:00.000Z' }, // 상위 '환경' 에 바로 든 카드는 없음
];
const SUB_CARDS = groupHardSets(SUB_SETS);
const ids = (list) => list.map((c) => c.set.id);

test('하위 폴더 묶기: 첫 화면은 상위 폴더 줄만(자기 + 하위 폴더 카드를 합침, 하위만 있어도 줄), 상위를 열면 하위 폴더 줄', () => {
  const g = groupCardsByFolder(SUB_CARDS);
  assert.deepEqual([...g.folders.keys()], ['재배지식/생육·착과', '재배지식/양액·배지', '재배지식', '컨설팅', '환경/제어']);
  assert.deepEqual(folderNames(g), ['재배지식', '재배지식/생육·착과', '재배지식/양액·배지', '컨설팅', '환경', '환경/제어']);
  assert.deepEqual(topFolderNames(g), ['재배지식', '컨설팅', '환경']);
  assert.deepEqual(subFolderNames(g, '재배지식'), ['재배지식/생육·착과', '재배지식/양액·배지']);
  assert.deepEqual(subFolderNames(g, '컨설팅'), []);
  const rows = folderRows(g);
  assert.deepEqual(rows.map((r) => [r.key, r.label, ids(r.cards), r.subs]), [
    ['folder:재배지식', '재배지식', [105, 101, 103, 104], 2], // 바로 든 카드 → 하위 폴더 차례
    ['folder:컨설팅', '컨설팅', [107], 0],
    ['folder:환경', '환경', [108], 1],
    ['archive', ARCHIVE_LABEL, [106], 0],
  ]);
  const subs = subFolderRows(g, '재배지식');
  assert.deepEqual(subs.map((r) => [r.key, r.kind, r.name, r.label, ids(r.cards)]), [
    ['folder:재배지식/생육·착과', 'folder', '재배지식/생육·착과', '생육·착과', [101]],
    ['folder:재배지식/양액·배지', 'folder', '재배지식/양액·배지', '양액·배지', [103, 104]],
  ]);
  for (const r of subs) assert.equal(placeKey({ kind: 'folder', name: r.name }), r.key);
  // 상위 줄 통계 = 자기 + 하위 폴더(짝인 하드의 메모·공부도)
  const ctx = {
    studied: { 102: '2026-11-25T00:00:00.000Z', 105: '2026-11-02T00:00:00.000Z' },
    days: { 102: ['2026-11-25'] }, noteCounts: { 102: 2, 104: 1, 107: 5 }, today: '2026-11-26', now: new Date('2026-11-26T03:00:00.000Z'),
  };
  assert.deepEqual(folderStats(rows[0].cards, ctx), { count: 4, notes: 3, lastAt: '2026-11-25T00:00:00.000Z', week: 1, fresh: 2 }); // 새: 103·104
  assert.deepEqual(folderStats(subs[1].cards, ctx), { count: 2, notes: 1, lastAt: null, week: 0, fresh: 2 });
});

test('하위 폴더 자리: 상위는 바로 든 카드(cardsOfPlace)와 하위까지(cardsUnder), 한 칸 위는 하위 → 상위 → 첫 화면, 📚 표는 길', () => {
  const top = { kind: 'folder', name: '재배지식' };
  const sub = { kind: 'folder', name: '재배지식/생육·착과' };
  assert.deepEqual(ids(cardsOfPlace(SUB_CARDS, top)), [105]);
  assert.deepEqual(ids(cardsUnder(SUB_CARDS, top)), [101, 103, 104, 105]);
  assert.deepEqual(ids(cardsOfPlace(SUB_CARDS, sub)), [101]);
  assert.deepEqual(ids(cardsUnder(SUB_CARDS, sub)), [101]);
  assert.deepEqual(ids(cardsUnder(SUB_CARDS, { kind: 'folder', name: '환경' })), [108]);
  assert.deepEqual(ids(cardsUnder(SUB_CARDS, { kind: 'review' })), [101, 103, 104, 105, 107, 108]);
  assert.deepEqual(ids(cardsUnder(SUB_CARDS, { kind: 'archive' })), [106]);
  assert.deepEqual(parentPlace(sub), top);
  assert.equal(parentPlace(top), HOME);
  assert.equal(parentPlace({ kind: 'inbox' }), HOME);
  assert.deepEqual(normalizePlace({ kind: 'folder', name: ' 재배지식 / 생육 · 착과 ' }), sub);
  assert.equal(placeKey(sub), 'folder:재배지식/생육·착과');
  assert.deepEqual(SUB_CARDS.map(folderLabel), ['재배지식 › 생육·착과', '재배지식 › 양액·배지', '재배지식 › 양액·배지', '재배지식', ARCHIVE_LABEL, '컨설팅', '환경 › 제어']);
});

test('하위 폴더 고르기: 옮길 곳 줄은 상위 아래 하위(들여 씀 — 줄에는 하위 이름, 길은 label), 칩은 같은 순서에 제자리', () => {
  const names = folderNames(groupCardsByFolder(SUB_CARDS));
  const opts = pickerOptions(names, { kind: 'folder', name: '재배지식' });
  assert.deepEqual(opts.map((o) => [o.key, o.label, o.short, o.depth, o.disabled]), [
    ['inbox', INBOX_LABEL, INBOX_LABEL, 0, false],
    ['folder:재배지식', '재배지식', '재배지식', 0, true],
    ['folder:재배지식/생육·착과', '재배지식 › 생육·착과', '생육·착과', 1, false],
    ['folder:재배지식/양액·배지', '재배지식 › 양액·배지', '양액·배지', 1, false],
    ['folder:컨설팅', '컨설팅', '컨설팅', 0, false],
    ['folder:환경', '환경', '환경', 0, false], // 하위만 있는 상위도 옮길 곳
    ['folder:환경/제어', '환경 › 제어', '제어', 1, false],
  ]);
  for (const o of opts) assert.equal(o.key, placeKey(o.place));
  assert.deepEqual(pickerOptions(names, { kind: 'folder', name: '재배지식/생육·착과' }).filter((o) => o.disabled).map((o) => o.key), ['folder:재배지식/생육·착과']);
  assert.deepEqual(chipFolderNames(names, { kind: 'folder', name: '재배지식/정식' }),
    ['재배지식', '재배지식/생육·착과', '재배지식/양액·배지', '재배지식/정식', '컨설팅', '환경', '환경/제어']);
  assert.equal(similarFolder('재배지식 / 생육 착과', names), '재배지식/생육·착과');
});

test("하위 폴더 보관·꺼내기: '[보관] 상위/하위' 로 보관하고(하드 짝도), 꺼내면 원래 하위 폴더로", () => {
  const arch = planMove(SUB_CARDS, [101, 105], toArchive);
  assert.deepEqual(arch.map((it) => [it.id, it.to]), [
    [101, '[보관] 재배지식/생육·착과'], [102, '[보관] 재배지식/생육·착과'], [105, '[보관] 재배지식'],
  ]);
  assert.deepEqual(planMove(SUB_CARDS, [106], fromArchive).map((it) => [it.id, it.to]), [[106, '재배지식/생육·착과']]);
  // 상위 폴더 → 하위 폴더로 옮기기(글 목적지)
  assert.deepEqual(planMove(SUB_CARDS, [105], buildSubject({ kind: 'folder', name: '재배지식 / 생육·착과' })).map((it) => [it.id, it.from, it.to]),
    [[105, '재배지식', '재배지식/생육·착과']]);
});

test('하위 폴더 이름 바꾸기: 상위를 바꾸면 하위 폴더(와 거기서 보관한 카드)의 앞부분도, 하위를 바꾸면 그 폴더 카드만, 상위를 하위로 넣지는 않음', () => {
  assert.deepEqual(renameCardIds(SUB_CARDS, '재배지식'), [101, 103, 104, 105, 106]);
  assert.deepEqual(renameCardIds(SUB_CARDS, '재배지식/생육·착과'), [101, 106]);
  const top = planRename(SUB_CARDS, '재배지식', ' 재배 ');
  assert.deepEqual(top.map((it) => [it.id, it.to]), [
    [101, '재배/생육·착과'], [102, '재배/생육·착과'], [103, '재배/양액·배지'], [104, '재배/양액·배지'], [105, '재배'], [106, '[보관] 재배/생육·착과'],
  ]);
  assert.equal(planCardCount(top), 5);
  const sub = planRename(SUB_CARDS, '재배지식/양액·배지', '재배지식/양액');
  assert.deepEqual(sub.map((it) => [it.id, it.to]), [[103, '재배지식/양액'], [104, '재배지식/양액']]);
  // 합치기: 상위 '환경' → 있는 '재배지식' 이면 하위 '제어' 는 '재배지식/제어'
  assert.deepEqual(planRename(SUB_CARDS, '환경', '재배지식').map((it) => [it.id, it.to]), [[108, '재배지식/제어']]);
  // 상위를 '가/나' 꼴로(하위로 넣기 — 3단이 생김)는 빈 계획
  assert.deepEqual(planRename(SUB_CARDS, '재배지식', '공부/재배지식'), []);
  // 보던 자리 따라가기
  assert.equal(renamedFolder('재배지식/양액·배지', '재배지식', '재배'), '재배/양액·배지');
  assert.equal(renamedFolder('재배지식', '재배지식', '재배'), '재배');
  assert.equal(renamedFolder('재배지식/양액·배지', '재배지식/양액·배지', '재배지식/양액'), '재배지식/양액');
  assert.equal(renamedFolder('컨설팅', '재배지식', '재배'), null);
  assert.equal(renamedFolder('재배지식', '재배지식/양액·배지', '재배지식/양액'), null); // 하위를 바꿔도 상위 자리는 그대로
  assert.equal(renamedFolder('재배지식2/양액', '재배지식', '재배'), null); // 앞 글자만 같은 다른 폴더
});
