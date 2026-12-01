export type Case = {
  title: string;
  labels: [string, string];
  values: [number, number];
  unit: string;
  claim: string;
  baseline: number;
  kind: 'count' | 'rate';
  source: 'practice' | 'file';
};
export const cases: Case[] = [
  {
    title: '전시 관람객',
    labels: ['지난주', '이번 주'],
    values: [100, 104],
    unit: '명',
    claim: '이번 주 관람객이 다섯 배가 됐다.',
    baseline: 99,
    kind: 'count',
    source: 'practice',
  },
  {
    title: '재방문 비율',
    labels: ['봄', '가을'],
    values: [30, 45],
    unit: '%',
    claim: '재방문 비율이 15% 증가했다.',
    baseline: 0,
    kind: 'rate',
    source: 'practice',
  },
  {
    title: '워크숍 신청',
    labels: ['6월', '7월'],
    values: [40, 80],
    unit: '명',
    claim: '7월 신청자가 6월의 두 배다.',
    baseline: 0,
    kind: 'count',
    source: 'practice',
  },
];
export const fmt = (n: number) => new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 3 }).format(n);
export function evidence(c: Case) {
  const [a, b] = c.values,
    diff = b - a,
    dir = diff < 0 ? '감소' : diff > 0 ? '증가' : '변화 없음';
  const delta =
    diff === 0 ? '변화 없음' : fmt(Math.abs(diff)) + (c.kind === 'rate' ? '%p' : c.unit) + ' ' + dir;
  const change =
    a === 0
      ? '시작값이 0이어서 증가율을 계산할 수 없어요.'
      : diff === 0
        ? '두 값이 같아요.'
        : '시작값 대비 ' + fmt(Math.abs((diff / a) * 100)) + '% ' + dir + '했어요.';
  return {
    delta,
    change,
    unknown: c.kind === 'rate' ? '각 비율의 표본 수와 변화 원인' : '수집 방법과 변화 원인',
  };
}
// Two labelled rows, optionally preceded by the documented header. Quoted labels may contain commas.
export function csvCase(text: string): Case {
  const lines = text
    .replace(/^\uFEFF/, '')
    .trim()
    .split(/\r?\n/);
  if (lines[0]?.trim() === '항목,값' || lines[0]?.toLowerCase().trim() === 'label,value') lines.shift();
  if (lines.length !== 2) throw Error();
  const rows = lines.map((line) => {
    const m = line.match(/^\s*(?:"((?:[^"]|"")*)"|([^",]+))\s*,\s*(\d+(?:\.\d{1,3})?)\s*$/);
    if (!m) throw Error();
    const label = (m[1] ?? m[2]).replace(/""/g, '"').trim(),
      value = Number(m[3]);
    if (!label || label.length > 40 || !Number.isFinite(value) || value > 1e9) throw Error();
    return { label, value };
  });
  if (rows[0].label === rows[1].label) throw Error();
  return {
    title: '내가 가져온 수치',
    labels: [rows[0].label, rows[1].label],
    values: [rows[0].value, rows[1].value],
    unit: '',
    claim: '두 수치의 차이를 어떻게 설명할까요?',
    baseline: 0,
    kind: 'count',
    source: 'file',
  };
}
