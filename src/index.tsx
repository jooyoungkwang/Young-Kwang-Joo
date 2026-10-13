import { Hono } from 'hono'

type Bindings = { ASSETS: Fetcher }

const app = new Hono<{ Bindings: Bindings }>()

// 헬스 체크
app.get('/api/health', (c) => c.json({ ok: true }))

// 원페이지 홈페이지: public/index.html 정적 파일을 그대로 서빙
app.get('*', async (c) => {
  const url = new URL(c.req.url)
  url.pathname = '/'
  return c.env.ASSETS.fetch(new Request(url.toString(), c.req.raw))
})

export default app
