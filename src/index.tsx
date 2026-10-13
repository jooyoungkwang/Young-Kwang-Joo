import { Hono } from 'hono'
import { buildHistoryFeed, refreshWindow } from './history'

type Bindings = { ASSETS: Fetcher }

const app = new Hono<{ Bindings: Bindings }>()

// 헬스 체크
app.get('/api/health', (c) => c.json({ ok: true }))

/**
 * 교회 역사 자동 반영 — Notion 캘린더의 지난 행사
 * 매주 토요일 오전 6시(KST)마다 캐시 키가 바뀌어, 그 뒤 첫 방문 때 Notion 에서 새로 읽어 옵니다.
 */
app.get('/api/history', async (c) => {
  const cache = (globalThis as any).caches?.default as Cache | undefined
  const win = refreshWindow()
  const key = new Request(new URL('/api/history?week=' + win.id, c.req.url).toString())
  if (cache) {
    const hit = await cache.match(key)
    if (hit) return hit
  }
  try {
    const feed = await buildHistoryFeed()
    const res = new Response(JSON.stringify(feed), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': `public, max-age=${Math.min(3600, win.secondsLeft)}, s-maxage=${win.secondsLeft}`,
        'x-history-week': win.id,
      },
    })
    if (cache) c.executionCtx.waitUntil(cache.put(key, res.clone()))
    return res
  } catch (e) {
    // Notion 연결 실패 시 빈 목록 (사이트는 정적 연혁만 표시) — 짧게만 캐시
    return c.json({ updated: null, items: [] }, 200, { 'cache-control': 'public, max-age=600' })
  }
})

// 원페이지 홈페이지: public/index.html 정적 파일을 그대로 서빙
app.get('*', async (c) => {
  const url = new URL(c.req.url)
  url.pathname = '/'
  return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw))
})

export default app
