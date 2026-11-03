/**
 * 교회 역사 자동 반영 — Notion 캘린더(공개 페이지)에서 지난 행사를 읽어 옵니다.
 *
 * - 정적 연혁(index.html)의 마지막 날짜(LAST_STATIC_DATE) 이후 ~ 오늘까지의 일정만 가져옵니다.
 * - 매주 토요일 오전 6시(KST)에 캐시가 바뀌어, 그 뒤 첫 방문 때 Notion 에서 새로 읽습니다.
 * - Notion 연결이 실패하면 빈 목록을 돌려주고, 사이트는 정적 연혁만 보여 줍니다.
 *
 * 규칙을 바꾸려면 아래 INCLUDE_TYPES / EXCLUDE_TITLE / EXCLUDE_DATES 만 고치면 됩니다.
 */

const NOTION_API = 'https://www.notion.so/api/v3/queryCollection'
const COLLECTION = { id: '1c45f05b-32e8-8034-baa8-000b4464deff', spaceId: 'e1d86494-42c2-4ccc-9b64-18d85e13213d' }
const VIEW = { id: '2d55f05b-32e8-8007-b982-000c5c72ca40', spaceId: 'e1d86494-42c2-4ccc-9b64-18d85e13213d' }
const PROP = { date: 'DlLv', type: 'SqbJ', note: '{~Xf', title: 'title' }

/** 정적 연혁에 이미 들어간 마지막 날짜 — 이 날짜 '다음날'부터 자동 반영 */
export const LAST_STATIC_DATE = '2026-10-24'

/** 샬롬나잇 회차 기준점: 2026-09-27 종리스찬 = 19번째. 이후는 Notion 달력 순서대로 +1 */
const SHALOM_BASE = { date: '2026-09-27', no: 19 }

/** 연혁에 넣을 유형 (Notion '유형' 값) */
const INCLUDE_TYPES = ['행사', '예배', '절기', '캠프 / 수련회', '세미나']
/** 제목에 이 단어가 있으면 제외 */
const EXCLUDE_TITLE = [/^새벽기도/, /^주일낮/, /^주일저녁예배/, /^수요(저녁)?예배/, /^수요저녁/, /^금요(심야|저녁)?예배/, /새벽기도 설교/, /\[삭제예정\]/, /취소/, /휴가/, /심방/, /풋살/, /명찰/, /^케어$/]
/** 특정 날짜를 통째로 빼고 싶을 때 'YYYY-MM-DD' 추가 */
const EXCLUDE_DATES: string[] = []

export const CACHE_TTL = 60 * 60 * 24 * 7 // 최대 7일

/** 갱신 시각: 매주 토요일 오전 6시 (한국시간) */
const REFRESH_DOW = 6 // 0=일 … 6=토
const REFRESH_HOUR = 6

/** 가장 최근 '토요일 06:00 KST' 시각(UTC ms)과 다음 갱신까지 남은 초 */
export function refreshWindow(now = Date.now()) {
  const kst = new Date(now + 9 * 3600 * 1000) // KST 를 UTC 필드로 다룸
  const last = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), REFRESH_HOUR))
  let back = (kst.getUTCDay() - REFRESH_DOW + 7) % 7
  if (back === 0 && kst.getUTCHours() < REFRESH_HOUR) back = 7
  last.setUTCDate(last.getUTCDate() - back)
  const lastUtc = last.getTime() - 9 * 3600 * 1000
  const nextUtc = lastUtc + 7 * 24 * 3600 * 1000
  return { id: new Date(lastUtc + 9 * 3600 * 1000).toISOString().slice(0, 10), secondsLeft: Math.max(60, Math.floor((nextUtc - now) / 1000)) }
}

type Row = { date: string; end?: string; title: string; types: string[]; note: string }
export type HistoryItem = { date: string; label: string; text: string }

function text(prop: any): string {
  if (!Array.isArray(prop)) return ''
  return prop.map((x: any) => (Array.isArray(x) ? x[0] : '')).join('').trim()
}
function dateOf(prop: any): { start: string; end?: string } | null {
  if (!Array.isArray(prop)) return null
  for (const seg of prop) {
    if (Array.isArray(seg) && Array.isArray(seg[1])) {
      for (const a of seg[1]) if (a[0] === 'd' && a[1]?.start_date) return { start: a[1].start_date, end: a[1].end_date }
    }
  }
  return null
}
function todayKST(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)
}
function dot(d: string) { return d.replace(/-/g, '.') }
function rangeLabel(start: string, end?: string) {
  if (!end || end === start) return dot(start)
  const [y1, m1] = start.split('-'); const [y2, m2, d2] = end.split('-')
  if (y1 === y2 && m1 === m2) return `${dot(start)}–${d2}`
  if (y1 === y2) return `${dot(start)}–${m2}.${d2}`
  return `${dot(start)}–${dot(end)}`
}

async function queryNotion(from: string, to: string): Promise<Row[]> {
  const body = {
    collection: COLLECTION,
    collectionView: VIEW,
    loader: {
      type: 'reducer',
      reducers: { collection_group_results: { type: 'results', limit: 300 } },
      filter: {
        operator: 'and',
        filters: [
          { property: PROP.date, filter: { operator: 'date_is_on_or_after', value: { type: 'exact', value: { type: 'date', start_date: from } } } },
          { property: PROP.date, filter: { operator: 'date_is_on_or_before', value: { type: 'exact', value: { type: 'date', start_date: to } } } },
        ],
      },
      sort: [{ property: PROP.date, direction: 'ascending' }],
      searchQuery: '',
      userTimeZone: 'Asia/Seoul',
    },
  }
  const res = await fetch(NOTION_API, { method: 'POST', headers: { 'content-type': 'application/json', accept: '*/*', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', origin: 'https://www.notion.so', referer: 'https://www.notion.so/' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error('notion ' + res.status)
  const data: any = await res.json()
  const ids: string[] = data?.result?.reducerResults?.collection_group_results?.blockIds ?? []
  const blocks = data?.recordMap?.block ?? {}
  const rows: Row[] = []
  for (const id of ids) {
    let v = blocks[id]?.value
    if (v?.value) v = v.value
    const p = v?.properties
    if (!p) continue
    const d = dateOf(p[PROP.date])
    if (!d) continue
    rows.push({
      date: d.start, end: d.end,
      title: text(p[PROP.title]),
      types: text(p[PROP.type]).split(',').map((s) => s.trim()).filter(Boolean),
      note: text(p[PROP.note]).split('\n')[0],
    })
  }
  return rows
}

/** Notion 행 → 연혁 항목 (같은 날짜는 한 줄로 합침) */
export function toHistory(rows: Row[], shalomBefore: number): HistoryItem[] {
  const picked = rows.filter((r) =>
    r.title &&
    r.date > LAST_STATIC_DATE &&
    !EXCLUDE_DATES.includes(r.date) &&
    r.types.some((t) => INCLUDE_TYPES.includes(t)) &&
    !EXCLUDE_TITLE.some((re) => re.test(r.title)),
  )
  let shalomNo = shalomBefore
  const byDate = new Map<string, { label: string; parts: string[] }>()
  for (const r of picked) {
    let t = r.title.replace(/\s+/g, ' ').trim()
    if (/샬롬\s?나잇/.test(t)) {
      shalomNo += 1
      // 제목의 숫자·구분자를 걷어내고 남은 말(게스트 등)을 살림
      const rest = t.replace(/샬롬\s?나잇/, '').replace(/^[\s\d_\-·,]+/, '').replace(/^-\s*/, '').trim()
      const guest = [rest, r.note].filter(Boolean).join(' · ')
      t = `샬롬나잇 ${shalomNo}번째 이야기` + (guest ? ` · 게스트 ${guest}` : '')
    } else if (r.note && r.note.length <= 30 && !/심방|요청|http/.test(r.note)) {
      t = `${t} · ${r.note}`
    }
    const key = r.date
    const cur = byDate.get(key) ?? { label: rangeLabel(r.date, r.end), parts: [] }
    if (!cur.parts.includes(t)) cur.parts.push(t)
    byDate.set(key, cur)
  }
  return [...byDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, v]) => ({ date, label: v.label, text: v.parts.join(' / ') }))
}

export async function buildHistoryFeed(): Promise<{ updated: string; items: HistoryItem[] }> {
  const today = todayKST()
  // 샬롬나잇 회차 계산을 위해 기준일(2026-09-27) 다음날부터 읽음
  const from = SHALOM_BASE.date < LAST_STATIC_DATE ? nextDay(SHALOM_BASE.date) : nextDay(LAST_STATIC_DATE)
  const rows = await queryNotion(from, today)
  // 정적 연혁 이전에 있었던 샬롬나잇 수(기준일 이후 ~ LAST_STATIC_DATE)
  const before = rows.filter((r) => r.date <= LAST_STATIC_DATE && /샬롬\s?나잇/.test(r.title) && !/취소/.test(r.title)).length
  return { updated: today, items: toHistory(rows, SHALOM_BASE.no + before) }
}

function nextDay(d: string) {
  const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1)
  return t.toISOString().slice(0, 10)
}
