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
  // 어떤 단계에서 실패해도 500 대신 빈 목록을 돌려줌 (화면은 정적 연혁만 표시)
  let cache: Cache | undefined
  let key: Request | undefined
  let winId = ''
  try {
    const win = refreshWindow()
    winId = win.id
    try { cache = (globalThis as any).caches?.default as Cache | undefined } catch { cache = undefined }
    key = new Request(new URL('/api/history?week=' + win.id, c.req.url).toString())
    if (cache) {
      try { const hit = await cache.match(key); if (hit) return hit } catch { cache = undefined }
    }
    const feed = await buildHistoryFeed()
    const res = new Response(JSON.stringify(feed), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': `public, max-age=${Math.min(3600, win.secondsLeft)}, s-maxage=${win.secondsLeft}`,
        'x-history-week': win.id,
      },
    })
    if (cache && key) {
      const put = cache.put(key, res.clone()).catch(() => {})
      try { c.executionCtx.waitUntil(put) } catch { /* executionCtx 없음 */ }
    }
    return res
  } catch (e) {
    const msg = String((e as any)?.message || e).slice(0, 160)
    return c.json({ updated: null, items: [], error: msg }, 200, {
      'cache-control': 'public, max-age=600',
      'x-history-week': winId,
    })
  }
})

// llms.txt — AI용 사이트 안내 파일. public/llms.txt 본문을 그대로 반환 (catch-all 보다 먼저)
app.get('/llms.txt', async (c) => {
  const res = await c.env.ASSETS.fetch(new Request(new URL('/llms.txt', c.req.url).toString()))
  if (!res.ok) return c.notFound()
  const headers = new Headers(res.headers)
  headers.set('content-type', 'text/plain; charset=utf-8')
  return new Response(res.body, { status: 200, headers })
})

// robots.txt — 검색엔진·AI 크롤러 안내 파일. public/robots.txt 본문을 그대로 반환 (catch-all 보다 먼저)
app.get('/robots.txt', async (c) => {
  const res = await c.env.ASSETS.fetch(new Request(new URL('/robots.txt', c.req.url).toString()))
  if (!res.ok) return c.notFound()
  const headers = new Headers(res.headers)
  headers.set('content-type', 'text/plain; charset=utf-8')
  return new Response(res.body, { status: 200, headers })
})

// 원페이지 홈페이지: public/index.html 정적 파일을 그대로 서빙
app.get('*', async (c) => {
  const url = new URL(c.req.url)
  url.pathname = '/'
  return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw))
})

export default app
