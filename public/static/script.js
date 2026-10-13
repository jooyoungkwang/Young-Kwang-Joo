/* ============================================================
   국제새명성교회 홈페이지 스크립트
   - 의존성 없음 (바닐라 JS)
   - 기능: 헤더 스크롤 상태 / 모바일 메뉴 / 유튜브 파사드 / 스크롤 리빌 / 현재 섹션 하이라이트
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 헤더 스크롤 상태 ---------- */
  var header = document.getElementById("siteHeader");
  function onScroll() {
    header.classList.toggle("scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 모바일 메뉴 토글 ---------- */
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    toggle.classList.toggle("open", open);
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  }
  toggle.addEventListener("click", function () {
    setMenu(!nav.classList.contains("open"));
  });
  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- 유튜브 파사드 ----------
     <div class="yt" data-yt="영상ID" data-title="제목"></div>
     → 썸네일 + 재생 버튼을 먼저 그리고, 클릭하면 iframe으로 교체 (페이지가 가벼워짐) */
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  document.querySelectorAll(".yt[data-yt]").forEach(function (el) {
    var id = el.getAttribute("data-yt");
    var title = el.getAttribute("data-title") || "유튜브 영상";

    var img = document.createElement("img");
    img.src = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg";
    img.alt = title;
    img.loading = "lazy";
    img.decoding = "async";
    // 고화질 썸네일이 없으면 기본 썸네일로 대체
    img.addEventListener("error", function () {
      if (img.src.indexOf("hqdefault") === -1) img.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    });

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "yt-play";
    btn.setAttribute("aria-label", title + " 재생");
    btn.innerHTML = PLAY_SVG + "<span>Play</span>";

    el.appendChild(img);
    el.appendChild(btn);

    el.addEventListener("click", function play() {
      if (el.classList.contains("is-playing")) return;
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      el.innerHTML = "";
      el.appendChild(iframe);
      el.classList.add("is-playing");
    });
  });

  /* ---------- 스크롤 리빌 애니메이션 ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- 현재 섹션 내비게이션 하이라이트 ---------- */
  var navLinks = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
  var sections = navLinks
    .map(function (link) { return document.querySelector(link.getAttribute("href")); })
    .filter(Boolean);
  function highlightNav() {
    // 메뉴 순서와 페이지 순서가 달라도 동작하도록, 기준선(140px)을 지난 섹션 중 가장 아래 것을 선택
    var current = null, best = -Infinity;
    sections.forEach(function (sec) {
      var top = sec.getBoundingClientRect().top;
      if (top <= 140 && top > best) { best = top; current = sec.id; }
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  }
  window.addEventListener("scroll", highlightNav, { passive: true });
  highlightNav();
})();
