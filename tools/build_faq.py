import json, html, re
FAQ = [
 ("처음 방문", [
  ("국제새명성교회는 어느 교단인가요?", "대한예수교장로회(통합) 소속 교회입니다. 2024년에 세워졌습니다."),
  ("교회는 어디에 있나요?", "경기도 평택시 고덕갈평10길 161, 평택 고덕국제신도시에 있습니다."),
  ("대중교통으로 갈 수 있나요?", "지하철 1호선 서정리역에서 가깝습니다. 2번 출구(고덕국제신도시 방면)로 나와 공중보행교를 건너오시면 됩니다."),
  ("주차할 수 있나요?", "교회 건물 주차장과 야외 주차장이 있고, 길가에도 주차할 수 있어 편리합니다."),
  ("예배 시간은 언제인가요?", "주일 1부 오전 10:00, 2부 오전 11:30, 주일저녁 7:00(3층 본당). 새벽기도 월–금 6:00, 토요새벽기도 7:00(2층 중예배실). 수요저녁 8:00(3층 본당), 금요저녁 8:00(2층 중예배실)."),
  ("처음 가면 어디로 가야 하나요?", "주일예배는 3층 본당에서 드립니다. 새가족팀이 여러분을 환영하려고 기다리고 있습니다."),
  ("어떤 옷을 입고 가면 되나요?", "자유롭게 오세요. 예배하기 가장 행복한 옷이면 충분합니다."),
 ]),
 ("등록 · 새가족", [
  ("등록은 언제 하나요?", "방문카드와 등록카드가 따로 있습니다. 등록은 하나님이 원하시는 때, 마음이 움직이실 때 하시면 됩니다. 등록하시면 누리실 것이 정말 많습니다."),
  ("새가족 과정이 있나요?", "Welcome SMS 새가족반이 있습니다. 4주 동안 복음의 기초를 함께 세웁니다."),
  ("다른 교회에서 옮겨 오려고 해요.", "모든 이동이 결국 하나님께로 향하는 수직이동이 되기를 기도합니다. 떠나온 교회도 축복하게 되실 거예요."),
  ("세례는 어떻게 받나요?", "부활절, 성탄절, 추수감사절 절기에 신청하시면 됩니다."),
 ]),
 ("자녀 · 다음세대", [
  ("아이와 함께 예배할 수 있나요?", "네. 4층 자모실에서 영유아와 보호자가 편하게 예배할 수 있습니다."),
  ("주일학교와 청년부 예배는 언제인가요?", "모두 주일 오전 11:30입니다. 유아부·유치부·초등부·중고등부는 2층, 청년부는 3층 본당에서 모입니다."),
 ]),
 ("예배 · 교회생활", [
  ("온라인으로 예배 드릴 수 있나요?", "모든 예배가 유튜브로 중계됩니다. 지난 예배도 다시 보실 수 있습니다."),
  ("소그룹 모임이 있나요?", "여전도회, 남선교회, 청년부, 목장모임이 있습니다. 교재 『복음을 함께 누리다』(1–5권)로 함께 나눕니다."),
  ("담임목사님은 어떤 분인가요?", "주영광 목사입니다. 장로회신학대학교와 미국 Talbot 신학교에서 공부했고, 『예배드리기 5분 전에 읽는 책』, 『우리에게 필요한 예배』 등을 썼습니다."),
  ("헌금 계좌가 있나요?", "농협 301-0376-7835-71 (예금주 국제새명성교회)입니다. 보내실 때 헌금 목적과 이름을 함께 적어주세요. 예: 십일조 김명성"),
  ("문의는 어떻게 하나요?", "인스타그램 DM(@gukje_saemyungsung)이나 전화 031-668-9182로 편하게 연락주세요."),
 ]),
]
links = {
 "온라인으로 예배 드릴 수 있나요?": ('https://www.youtube.com/@saemyungsung_church_GD/streams','유튜브 예배 보기 ↗'),
 "문의는 어떻게 하나요?": ('https://ig.me/m/gukje_saemyungsung','인스타그램 DM 보내기 ↗'),
 "새가족 과정이 있나요?": ('https://churchmatch-sb3n2np3.manus.space/','새가족반 신청하기 ↗'),
 "대중교통으로 갈 수 있나요?": ('https://map.naver.com/p/search/%EA%B2%BD%EA%B8%B0%EB%8F%84%20%ED%8F%89%ED%83%9D%EC%8B%9C%20%EA%B3%A0%EB%8D%95%EA%B0%88%ED%8F%8910%EA%B8%B8%20161','네이버 지도 길찾기 ↗'),
}
out=['    <!-- ======================= 자주 묻는 질문 (FAQ) =======================','      질문 수정: 아래 HTML과 <head>의 FAQPage JSON-LD를 함께 고쳐야 합니다 (tools/build_faq.py 수정 후 python3 tools/build_faq.py 실행).','    -->',
 '    <section class="section faq-section" id="faq" aria-labelledby="faq-title">','      <div class="container">',
 '        <div class="section-head">','          <p class="eyebrow">FAQ · 자주 묻는 질문</p>','          <h2 id="faq-title">자주 묻는 질문</h2>','        </div>','        <div class="faq-groups">']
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
out += ['        </div>','      </div>','    </section>','']
section='\n'.join(out)+'\n'
ld = {"@context":"https://schema.org","@graph":[
 {"@type":"Church","name":"국제새명성교회","alternateName":["평택 국제새명성교회","고덕국제새명성교회","평택 고덕 새명성교회"],
  "description":"대한예수교장로회(통합) 소속, 평택 고덕국제신도시의 교회입니다.",
  "address":{"@type":"PostalAddress","streetAddress":"고덕갈평10길 161","addressLocality":"평택시","addressRegion":"경기도","addressCountry":"KR"},
  "telephone":"+82-31-668-9182","email":"baloche21@naver.com","foundingDate":"2024",
  "sameAs":["https://www.instagram.com/gukje_saemyungsung","https://www.youtube.com/@saemyungsung_church_GD"]},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for _,qs in FAQ for q,a in qs]}
]}
ldtxt='  <!-- 검색엔진·AI용 구조화 데이터 (교회 정보 + FAQ) -->\n  <script type="application/ld+json">\n'+json.dumps(ld,ensure_ascii=False,indent=1)+'\n  </script>\n'
p='public/index.html'; s=open(p).read()
s=re.sub(r'  <!-- 검색엔진·AI용 구조화 데이터.*?</script>\n','',s,flags=re.S)
s=re.sub(r'    <!-- ======================= 자주 묻는 질문 \(FAQ\).*?</section>\n\n','',s,flags=re.S)
s=s.replace('  <link rel="stylesheet" href="/static/styles.css" />\n','  <link rel="stylesheet" href="/static/styles.css" />\n'+ldtxt,1)
anchor='    <!-- ======================= 담임목사 소개'
assert anchor in s
s=s.replace(anchor, section+anchor,1)
open(p,'w').write(s); print(n,'questions')
