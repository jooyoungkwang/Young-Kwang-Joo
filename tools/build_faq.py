# -*- coding: utf-8 -*-
"""06 FAQ & 문의 섹션과 <head> FAQPage JSON-LD의 mainEntity를 한곳(FAQ)에서 함께 만든다.

- 화면 문항과 JSON-LD 문항이 같은 목록이 되도록 FAQ 하나만 고치면 된다.
- Church·Person 등 나머지 JSON-LD(@graph의 다른 항목)는 그대로 둔다.

실행: (저장소 루트에서) python3 tools/build_faq.py
"""
import html
import json
import re

# (그룹명, [(질문, 답변), ...])  — 화면 문항 = JSON-LD 문항(같은 순서·같은 문장)
FAQ = [
    ("담임목사", [
        ("담임목사님은 어떤 분인가요?",
         "주영광 목사입니다. 장로회신학대학교에서 공부했고 미국 Talbot 신학교 목회학 박사 과정(KD.Min) 중이며, 『예배드리기 5분 전에 읽는 책』, 『우리에게 필요한 예배』 등을 썼습니다. 스무 살부터 신학교에서 공부했고 공군장교로 복무했으며, 2009년 전도사 사역을 시작한 뒤 담임목회를 맡기 전까지 교육부서를 섬겼습니다. 동탄새명성교회에서는 유치·초등 4명으로 시작해 부서를 분리해 세우는 과정을 함께했습니다."),
        ("찬양과 문화 사역도 하셨나요?",
         "셀베이션워십으로 2014년 『주님이 나를 사랑한 것처럼』 앨범을 냈고, 2022년에는 뮤지컬 『행복을 찾아서』를 제작했습니다. 청소년 셀베이션캠프 대표로도 섬기고 있습니다."),
        ("왜 \"복음을 누리다\"인가요?",
         "번아웃으로 목회를 그만둘 생각까지 했던 시기가 있었습니다. 박사 공부를 하며 제 삶이 '복음에 눌리는 삶'에서 '복음을 누리는 삶'으로 바뀌었습니다. 그래서 성도들에게도 '복음을 누린 사람'으로 기억되고 싶습니다."),
    ]),
    ("교회 · 말씀", [
        ("국제새명성교회는 어떤 교회인가요?",
         "평택 고덕국제신도시에서 \"복음을 누리다\"를 표어로 세워져 가는 교회입니다. 복음을 깊이 알아가고(Enjoy Gospel), 예배와 양육의 본질에 충실하며(Simple), 영·혼·육의 전 인격적인 돌봄이 있는(Care) 공동체를 지향합니다."),
        ("말씀은 어떻게 나누나요?",
         "유아부터 장년까지 같은 본문으로 말씀을 듣습니다. 성경을 인정·순종·감사의 세 구조로 읽으며, 부모와 자녀가 같은 말씀으로 대화할 수 있게 돕습니다."),
        ("처음 가도 괜찮을까요?",
         "네, 정말 잘 오셨습니다. 체크인은 관리가 아니라 환대입니다. 주일예배는 오전 10시와 11시 30분, 수요·금요 저녁예배는 저녁 8시에 드립니다. 주소는 평택시 고덕갈평10길 161, 3층 본당이며, 교회 건물 주차장과 야외 주차장, 주변 길가 주차를 이용하실 수 있습니다."),
        ("소그룹은 어떻게 참여하나요?",
         "교회를 구조선으로 보고 소그룹을 크루(Crew), Enjoy Crew — enCrew라고 부릅니다. 각 크루가 직접 이름을 짓고, 함께 말씀을 나누며 서로를 돌봅니다."),
    ]),
    ("등록 · 새가족", [
        ("등록은 언제 하나요?",
         "방문카드와 등록카드가 따로 있습니다. 등록은 하나님이 원하시는 때, 마음이 움직이실 때 하시면 됩니다."),
        ("새가족 과정이 있나요?",
         "Welcome SMS 새가족반이 있습니다. 4주 동안 복음의 기초를 함께 세웁니다. 이동한 페이지 아래쪽 '새가족반 신청'에서 신청하실 수 있습니다."),
        ("다른 교회에서 옮겨 오려고 해요.",
         "이전 교회에서의 시간도 소중합니다. 이곳에서 천천히 예배하며 알아가시면 됩니다."),
        ("세례는 어떻게 받나요?",
         "부활절, 성탄절, 추수감사절 절기에 신청하시면 됩니다."),
    ]),
    ("교회생활", [
        ("아이와 함께 예배할 수 있나요?",
         "네. 1부(10:00) 예배는 별도 다음세대 예배가 없으며, 4층 자모실에서 아이와 함께 예배하실 수 있습니다. 4층 자모실에는 수유실, 기저귀갈이대, 아이들 화장실이 마련되어 있으며, 예배 화면과 음향이 모두 송출됩니다. 다음세대 예배는 2부(11:30)에 엽니다."),
        ("온라인으로 예배 드릴 수 있나요?",
         "모든 예배가 유튜브로 중계됩니다. 지난 예배도 다시 보실 수 있습니다."),
        ("크루와 소그룹 모임이 있나요?",
         "여전도회, 남선교회, 청년부, 크루 모임이 있습니다. 각 크루는 가이드와 함께 모이며, 교재 『복음을 함께 누리다』(1–5권)로 함께 나눕니다."),
        ("헌금 계좌가 있나요?",
         "농협 301-0376-7835-71 (예금주 국제새명성교회)입니다. 보내실 때 헌금 목적과 이름을 함께 적어주세요. 예: 십일조 김명성"),
    ]),
]

links = {
    "온라인으로 예배 드릴 수 있나요?": ("https://www.youtube.com/@saemyungsung_church_GD/streams", "유튜브 예배 보기 ↗"),
    "새가족 과정이 있나요?": ("https://churchmatch-sb3n2np3.manus.space/", "새가족반 신청하기 ↗"),
}

CONTACT = '''        <!-- 문의 — 인스타그램 DM / 전화 (ig.me 링크는 앱이 있으면 앱 DM 창으로 열림) -->
        <div class="contact-box reveal" id="contact">
          <div class="contact-text">
            <p class="eyebrow eyebrow-light">Contact · 문의</p>
            <h3>궁금한 점이 있으면<br class="br-mob" /> 편하게 연락주세요</h3>
            <p>위 질문에 없는 것도 무엇이든 괜찮아요. 인스타그램 DM이나 전화로 연락주세요.</p>
          </div>
          <div class="contact-actions">
            <a class="btn btn-dm" href="https://ig.me/m/gukje_saemyungsung" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>
              인스타그램 DM 보내기
            </a>
            <a class="btn btn-ghost" href="tel:0316689182">전화 031-668-9182</a>
            <p class="contact-id mono-label">@gukje_saemyungsung</p>
          </div>
        </div>'''

FAQ_HEAD = '''    <!-- ======================= 06 · 자주 묻는 질문 (FAQ) & 문의 =======================
      질문 수정: 이 섹션과 <head>의 FAQPage JSON-LD는 tools/build_faq.py 가 함께 만듭니다 (FAQ 목록 수정 후 python3 tools/build_faq.py 실행).
    -->
    <section class="section faq-section" id="faq" aria-labelledby="faq-title">
      <div class="container">
        <div class="section-head">
          <p class="eyebrow">06 · FAQ · 자주 묻는 질문 &amp; 문의</p>
          <h2 id="faq-title">자주 묻는 질문</h2>
          <p class="lead">예배시간 · 오시는 길 · 주차 · 다음세대는 <a href="#worship">05 섹션</a>과 <a href="#newcomer">02 섹션</a>에 정리해 두었습니다.</p>
        </div>
        <div class="faq-groups">'''


def build_section():
    out = [FAQ_HEAD]
    for cat, qs in FAQ:
        out.append(f'          <div class="faq-group">\n            <h3 class="faq-cat mono-label">{html.escape(cat)}</h3>')
        for q, a in qs:
            extra = ''
            if q in links:
                u, t = links[q]
                extra = f' <a class="faq-link" href="{u}" target="_blank" rel="noopener">{t}</a>'
            out.append(
                f'            <details class="faq-item"><summary><span class="faq-q">{html.escape(q)}</span>'
                f'<span class="cw-sum-icon" aria-hidden="true"></span></summary>'
                f'<p class="faq-a">{html.escape(a)}{extra}</p></details>'
            )
        out.append('          </div>')
    out += ['        </div>', CONTACT, '      </div>', '    </section>']
    return '\n'.join(out) + '\n'


def build_main_entity():
    return [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}}
        for _, qs in FAQ for q, a in qs
    ]


def main():
    p = 'public/index.html'
    s = open(p, encoding='utf-8').read()

    # 1) 06 FAQ 섹션 교체
    pat = re.compile(r'    <!-- ======================= 06 · 자주 묻는 질문 \(FAQ\) & 문의 =======================.*?</section>\n+', re.S)
    assert pat.search(s), 'FAQ section not found'
    s = pat.sub(lambda m: build_section() + '\n', s, count=1)

    # 2) <head> JSON-LD의 FAQPage mainEntity 교체 (나머지 항목 보존)
    m = re.search(r'(  <script type="application/ld\+json">\n)(.*?)(\n  </script>\n)', s, re.S)
    assert m, 'JSON-LD not found'
    ld = json.loads(m.group(2))
    graph = ld.get('@graph', [])
    faqs = [g for g in graph if g.get('@type') == 'FAQPage']
    assert faqs, 'FAQPage not found in JSON-LD'
    faqs[0]['mainEntity'] = build_main_entity()
    new_ld = json.dumps(ld, ensure_ascii=False, indent=2)
    s = s[:m.start(2)] + new_ld + s[m.end(2):]

    open(p, 'w', encoding='utf-8').write(s)
    n = sum(len(qs) for _, qs in FAQ)
    print(n, 'questions; FAQ screen == JSON-LD FAQPage')


if __name__ == '__main__':
    main()
