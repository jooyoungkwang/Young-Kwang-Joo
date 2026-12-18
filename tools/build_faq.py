import json, html, re
FAQ = [
 ("등록 · 새가족", [
  ("등록은 언제 하나요?", "방문카드와 등록카드가 따로 있습니다. 등록은 하나님이 원하시는 때, 마음이 움직이실 때 하시면 됩니다. 등록하시면 누리실 것이 정말 많습니다."),
  ("새가족 과정이 있나요?", "Welcome SMS 새가족반이 있습니다. 4주 동안 복음의 기초를 함께 세웁니다."),
  ("다른 교회에서 옮겨 오려고 해요.", "모든 이동이 결국 하나님께로 향하는 수직이동이 되기를 기도합니다. 떠나온 교회도 축복하게 되실 거예요."),
  ("세례는 어떻게 받나요?", "부활절, 성탄절, 추수감사절 절기에 신청하시면 됩니다."),
 ]),
 ("교회생활", [
  ("온라인으로 예배 드릴 수 있나요?", "모든 예배가 유튜브로 중계됩니다. 지난 예배도 다시 보실 수 있습니다."),
  ("크루와 소그룹 모임이 있나요?", "여전도회, 남선교회, 청년부, 크루 모임이 있습니다. 각 크루는 가이드와 함께 모이며, 교재 『복음을 함께 누리다』(1–5권)로 함께 나눕니다."),
  ("담임목사님은 어떤 분인가요?", "주영광 목사입니다. 장로회신학대학교에서 공부했고 미국 Talbot 신학교 목회학 박사 과정(KD.Min) 중이며, 『예배드리기 5분 전에 읽는 책』, 『우리에게 필요한 예배』 등을 썼습니다."),
  ("헌금 계좌가 있나요?", "농협 301-0376-7835-71 (예금주 국제새명성교회)입니다. 보내실 때 헌금 목적과 이름을 함께 적어주세요. 예: 십일조 김명성"),
 ]),
]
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
links = {
 "온라인으로 예배 드릴 수 있나요?": ('https://www.youtube.com/@saemyungsung_church_GD/streams','유튜브 예배 보기 ↗'),
 "새가족 과정이 있나요?": ('https://churchmatch-sb3n2np3.manus.space/','새가족반 신청하기 ↗'),
}
out=['    <!-- ======================= 06 · 자주 묻는 질문 (FAQ) & 문의 =======================','      질문 수정: 이 섹션과 <head>의 FAQPage JSON-LD는 tools/build_faq.py 가 함께 만듭니다 (FAQ 목록·CONTACT 수정 후 python3 tools/build_faq.py 실행).','    -->',
 '    <section class="section faq-section" id="faq" aria-labelledby="faq-title">','      <div class="container">',
 '        <div class="section-head">','          <p class="eyebrow">06 · FAQ · 자주 묻는 질문 &amp; 문의</p>','          <h2 id="faq-title">자주 묻는 질문</h2>','          <p class="lead">예배시간 · 오시는 길 · 주차 · 다음세대는 <a href="#worship">05 섹션</a>과 <a href="#newcomer">02 섹션</a>에 정리해 두었습니다.</p>','        </div>','        <div class="faq-groups">']
n=0
for cat, qs in FAQ:
    out.append(f'          <div class="faq-group">\n            <h3 class="faq-cat mono-label">{cat}</h3>')
    for q,a in qs:
        n+=1
        extra=''
        if q in links:
            u,t=links[q]; extra=f' <a class="faq-link" href="{u}" target="_blank" rel="noopener">{t}</a>'
        out.append(f'            <details class="faq-item"><summary><span class="faq-q">{html.escape(q)}</span><span class="cw-sum-icon" aria-hidden="true"></span></summary><p class="faq-a">{html.escape(a)}{extra}</p></details>')
    out.append('          </div>')
out += ['        </div>', CONTACT, '      </div>','    </section>','']
section='\n'.join(out)+'\n'
ld = {"@context":"https://schema.org","@graph":[
 {"@type":"Church","name":"국제새명성교회","alternateName":["평택 국제새명성교회","평택 고덕 국제새명성교회"],
  "description":"대한예수교장로회(통합) 소속, 평택 고덕국제신도시의 교회입니다.",
  "address":{"@type":"PostalAddress","streetAddress":"고덕갈평10길 161","addressLocality":"평택시","addressRegion":"경기도","addressCountry":"KR"},
  "telephone":"+82-31-668-9182","email":"baloche21@naver.com","foundingDate":"2024",
  "sameAs":["https://www.instagram.com/gukje_saemyungsung","https://www.youtube.com/@saemyungsung_church_GD"]},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for _,qs in FAQ for q,a in qs]}
]}
ldtxt='  <!-- 검색엔진·AI용 구조화 데이터 (교회 정보 + FAQ) -->\n  <script type="application/ld+json">\n'+json.dumps(ld,ensure_ascii=False,indent=1)+'\n  </script>\n'
p='public/index.html'; s=open(p).read()
s=re.sub(r'  <!-- 검색엔진·AI용 구조화 데이터.*?</script>\n','',s,flags=re.S)
s=re.sub(r'    <!-- ======================= (06 · )?자주 묻는 질문 \(FAQ\).*?</section>\n\n','',s,flags=re.S)
s=s.replace('  <link rel="stylesheet" href="/static/styles.css" />\n','  <link rel="stylesheet" href="/static/styles.css" />\n'+ldtxt,1)
anchor='    <!-- ======================= 07 · 우리가 걸어온 길'
assert anchor in s
s=s.replace(anchor, section+anchor,1)
open(p,'w').write(s); print(n,'questions')
