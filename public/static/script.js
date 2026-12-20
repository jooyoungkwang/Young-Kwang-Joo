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

  /* ---------- 랜딩 배경 영상 ----------
     data-bg-src (mp4 파일) 가 있으면 <video>, 없으면 data-bg-yt (유튜브) 를 음소거·반복 재생.
     영상이 준비되기 전까지는 썸네일(background-image)이 보이고, 준비되면 부드럽게 전환됩니다.
     '동작 줄이기' 설정 사용자에게는 영상 대신 정지 이미지만 보여줍니다. */
  var bg = document.getElementById("landingBg");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (bg && !reduceMotion) {
    var src = bg.getAttribute("data-bg-src");
    var ytId = bg.getAttribute("data-bg-yt");
    var start = parseInt(bg.getAttribute("data-bg-start") || "0", 10) || 0;
    var srcMobile = bg.getAttribute("data-bg-src-mobile");
    if (srcMobile && window.matchMedia("(max-width: 720px)").matches) src = srcMobile;
    // 데이터 절약 모드에서는 영상 대신 정지 이미지만
    var saveData = navigator.connection && navigator.connection.saveData;
    if (src && !saveData) {
      var v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", "");
      v.setAttribute("preload", "auto"); v.setAttribute("disablepictureinpicture", ""); v.tabIndex = -1;
      v.poster = "/static/images/hero-poster.jpg";
      v.src = src;
      v.addEventListener("playing", function () { bg.classList.add("is-ready"); });
      bg.appendChild(v);
      var tryPlay = function () { var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); };
      tryPlay();
      // 일부 모바일에서 첫 터치 후에만 재생되는 경우 대비
      window.addEventListener("touchstart", tryPlay, { once: true, passive: true });
      // 화면 밖이면 일시정지 → 배터리·데이터 절약
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) tryPlay(); else v.pause(); });
        }).observe(bg);
      }
      document.addEventListener("visibilitychange", function () { if (!document.hidden) tryPlay(); });
    } else if (ytId) {
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + ytId +
        "?autoplay=1&mute=1&controls=0&loop=1&playlist=" + ytId +
        "&playsinline=1&rel=0&modestbranding=1&disablekb=1&iv_load_policy=3&start=" + start;
      f.title = "배경 영상"; f.tabIndex = -1;
      f.setAttribute("aria-hidden", "true");
      f.allow = "autoplay; encrypted-media";
      // 유튜브 로딩 화면이 보이지 않도록 조금 기다렸다가 노출
      f.addEventListener("load", function () {
        setTimeout(function () { bg.classList.add("is-ready"); }, 1800);
      });
      bg.appendChild(f);
    }
  }

  /* ---------- 유튜브 파사드 ----------
     <div class="yt" data-yt="영상ID" data-title="제목"></div>
     → 썸네일 + 재생 버튼을 먼저 그리고, 클릭하면 iframe으로 교체 (페이지가 가벼워짐) */
  var PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  document.querySelectorAll(".yt[data-yt]").forEach(function (el) {
    var id = el.getAttribute("data-yt");
    var title = el.getAttribute("data-title") || "유튜브 영상";

    var img = document.createElement("img");
    // data-thumb 가 있으면 그 이미지를 썸네일로 사용 (쇼츠 등 가로 썸네일이 없는 영상용)
    img.src = el.getAttribute("data-thumb") || ("https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg");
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
      var list = el.getAttribute("data-list");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1" + (list ? "&list=" + list : "");
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      el.innerHTML = "";
      el.appendChild(iframe);
      el.classList.add("is-playing");
    });
  });

  /* ---------- 교재 슬라이드 ----------
     좌우 버튼 / 손가락 스와이프 / 키보드(←→) 로 넘김. 5초마다 자동으로 넘어가며, 사용자가 만지면 멈춥니다. */
  var slider = document.getElementById("bookSlider");
  if (slider) {
    var track = slider.querySelector(".slider-track");
    var slides = track.querySelectorAll(".slide");
    var nowEl = document.getElementById("slideNow");
    var totalEl = document.getElementById("slideTotal");
    var btns = document.querySelectorAll(".slider-btn");
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    totalEl.textContent = pad(slides.length);

    var currentIndex = function () {
      var x = track.scrollLeft, best = 0, bestD = Infinity;
      slides.forEach(function (s, i) {
        var d = Math.abs(s.offsetLeft - track.offsetLeft - x);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    };
    var atEnd = function () { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
    var update = function () {
      var i = atEnd() ? slides.length - 1 : currentIndex();
      nowEl.textContent = pad(i + 1);
      btns[0].disabled = track.scrollLeft <= 4;
      btns[1].disabled = atEnd();
    };
    var go = function (dir) {
      var i = currentIndex() + dir;
      if (dir > 0 && atEnd()) i = 0;                 // 끝에서 다음 → 처음으로
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: "smooth" });
    };
    btns.forEach(function (b) {
      b.addEventListener("click", function () { stopAuto(); go(parseInt(b.getAttribute("data-dir"), 10)); });
    });
    slider.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { stopAuto(); go(1); }
      if (e.key === "ArrowLeft") { stopAuto(); go(-1); }
    });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener("pointerdown", function () { stopAuto(); });
    track.addEventListener("touchstart", function () { stopAuto(); }, { passive: true });

    /* 자동 넘김: 5초마다. 사용자가 만지면 잠시 멈췄다가 8초 뒤 다시 시작 (마우스를 올려 둔 동안은 대기) */
    var auto = null, resumeT = null, hovering = false;
    function tick() {
      if (hovering || document.hidden) return;
      var r = slider.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {   // 화면에 보일 때만
        if (atEnd()) track.scrollTo({ left: 0, behavior: "smooth" }); else go(1);
      }
    }
    function startAuto() { if (!reduceMotion && !auto) auto = setInterval(tick, 5000); }
    function stopAuto() {
      if (auto) { clearInterval(auto); auto = null; }
      clearTimeout(resumeT);
      resumeT = setTimeout(startAuto, 8000);
    }
    slider.addEventListener("mouseenter", function () { hovering = true; });
    slider.addEventListener("mouseleave", function () { hovering = false; });
    startAuto();
    update();
  }

  /* ---------- 돌봄 상세 패널 (모바일 바텀시트 / 데스크톱 모달) ----------
     열기: [data-sheet="템플릿ID"] 버튼
     닫기: 닫기 버튼 · 바깥(배경) 클릭 · ESC · 모바일에서 아래로 스와이프 */
  var sheet = document.getElementById("careSheet");
  if (sheet) {
    var panel = sheet.querySelector(".sheet-panel");
    var body = document.getElementById("sheetBody");
    var titleEl = document.getElementById("sheetTitle");
    var labelEl = document.getElementById("sheetLabel");
    var lastFocus = null;
    var isMobile = function () { return window.matchMedia("(max-width: 720px)").matches; };

    var bindTabs = function () {
      var tabs = body.querySelectorAll(".prog-tab");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
          body.querySelectorAll(".prog-panel").forEach(function (p) {
            p.hidden = p.getAttribute("data-panel") !== tab.getAttribute("data-tab");
          });
        });
      });
    };

    var openSheet = function (tplId, trigger) {
      var tpl = document.getElementById(tplId);
      if (!tpl) return;
      lastFocus = trigger || document.activeElement;
      titleEl.textContent = tpl.getAttribute("data-title") || "";
      labelEl.textContent = tpl.getAttribute("data-label") || "";
      body.innerHTML = "";
      body.appendChild(tpl.content.cloneNode(true));
      body.scrollTop = 0;
      bindTabs();
      panel.style.removeProperty("--drag");
      sheet.hidden = false;
      document.body.classList.add("sheet-open");
      // 다음 프레임에 열림 클래스 → 트랜지션 동작
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        sheet.classList.add("is-open");
        panel.focus({ preventScroll: true });
      }); });
    };

    var closeSheet = function () {
      if (sheet.hidden) return;
      sheet.classList.remove("is-open");
      panel.style.removeProperty("--drag");
      var done = function () {
        sheet.hidden = true;
        document.body.classList.remove("sheet-open");
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      };
      if (reduceMotion) done(); else setTimeout(done, 340);
    };

    document.querySelectorAll("[data-sheet]").forEach(function (btn) {
      btn.addEventListener("click", function () { openSheet(btn.getAttribute("data-sheet"), btn); });
    });
    sheet.querySelectorAll("[data-close]").forEach(function (el) { el.addEventListener("click", closeSheet); });
    document.addEventListener("keydown", function (e) {
      if (sheet.hidden) return;
      if (e.key === "Escape") { closeSheet(); return; }
      // 포커스가 패널 밖으로 나가지 않도록
      if (e.key === "Tab") {
        var f = panel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // 모바일 스와이프로 닫기: 손잡이·헤더는 언제나, 본문은 맨 위까지 스크롤된 상태에서 아래로 끌면
    var startY = 0, dy = 0, dragging = false, startT = 0;
    var onStart = function (e) {
      if (!isMobile()) return;
      var inBody = body.contains(e.target);
      if (inBody && body.scrollTop > 0) return;
      dragging = true; dy = 0; startY = e.touches[0].clientY; startT = Date.now();
    };
    var onMove = function (e) {
      if (!dragging) return;
      dy = e.touches[0].clientY - startY;
      if (dy <= 0) { panel.classList.remove("dragging"); panel.style.setProperty("--drag", "0px"); return; }
      if (e.cancelable) e.preventDefault();
      panel.classList.add("dragging");
      panel.style.setProperty("--drag", dy + "px");
    };
    var onEnd = function () {
      if (!dragging) return;
      dragging = false;
      panel.classList.remove("dragging");
      var fast = dy > 60 && (Date.now() - startT) < 250;
      if (dy > panel.offsetHeight * 0.25 || fast) closeSheet();
      else panel.style.setProperty("--drag", "0px");
    };
    panel.addEventListener("touchstart", onStart, { passive: true });
    panel.addEventListener("touchmove", onMove, { passive: false });
    panel.addEventListener("touchend", onEnd);
    panel.addEventListener("touchcancel", onEnd);
  }

  /* ---------- 플로팅 DM 버튼: 첫 화면을 지나면 표시, 연락처 박스가 보이면 숨김 ---------- */
  var dm = document.getElementById("dmFloat");
  var contactBox = document.getElementById("contact");
  if (dm) {
    var toggleDm = function () {
      var past = window.scrollY > window.innerHeight * 0.8;
      var r = contactBox ? contactBox.getBoundingClientRect() : null;
      var contactVisible = r && r.top < window.innerHeight && r.bottom > 0;
      dm.classList.toggle("show", past && !contactVisible);
    };
    window.addEventListener("scroll", toggleDm, { passive: true });
    toggleDm();
  }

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

/* ---------- 주보 (최신 + 지난 주보 선택 + 크게 보기) ---------- */
(function () {
  var dataEl = document.getElementById("bulletinData");
  if (!dataEl) return;
  var list;
  try { list = JSON.parse(dataEl.textContent); } catch (e) { return; }
  list.sort(function (a, b) { return b.date.localeCompare(a.date); });
  var sel = document.getElementById("bulletinSelect");
  var pagesEl = document.getElementById("bulletinPages");
  var dateEl = document.getElementById("bulletinDate");
  var viewer = document.getElementById("bulletinViewer");
  var vImg = document.getElementById("bvImg");
  var vTitle = document.getElementById("bvTitle");
  var vCount = document.getElementById("bvCount");
  var current = null, idx = 0;

  function fmt(d) { var p = d.split("-"); return p[0] + "년 " + (+p[1]) + "월 " + (+p[2]) + "일"; }

  list.forEach(function (b, i) {
    var o = document.createElement("option");
    o.value = i; o.textContent = fmt(b.date) + (i === 0 ? " (최신)" : "");
    sel.appendChild(o);
  });

  function render(i) {
    current = list[i];
    dateEl.innerHTML = '<span class="caption-label' + (i === 0 ? ' is-latest">Latest' : '">Archive') + "</span> " + fmt(current.date) + " 주보";
    pagesEl.innerHTML = "";
    current.pages.forEach(function (src, n) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "bulletin-page";
      btn.setAttribute("aria-label", fmt(current.date) + " 주보 " + (n + 1) + "쪽 크게 보기");
      var img = document.createElement("img");
      img.src = src; img.alt = fmt(current.date) + " 주보 " + (n + 1) + "쪽"; img.loading = "lazy";
      btn.appendChild(img);
      btn.addEventListener("click", function () { open(n); });
      pagesEl.appendChild(btn);
    });
  }
  var stage = document.getElementById("bvStage");
  vImg.addEventListener("click", function (e) { e.stopPropagation(); stage.classList.toggle("zoomed"); });
  function show() {
    stage.classList.remove("zoomed"); stage.scrollTo(0, 0);
    vImg.src = current.pages[idx];
    vImg.alt = fmt(current.date) + " 주보 " + (idx + 1) + "쪽";
    vTitle.textContent = fmt(current.date) + " 주보";
    vCount.textContent = (idx + 1) + " / " + current.pages.length;
  }
  function open(n) {
    idx = n; show();
    if (viewer.showModal) viewer.showModal(); else viewer.setAttribute("open", "");
    document.body.style.overflow = "hidden";
  }
  function close() { if (viewer.close) viewer.close(); else viewer.removeAttribute("open"); }
  function step(d) { idx = (idx + d + current.pages.length) % current.pages.length; show(); }

  viewer.addEventListener("close", function () { document.body.style.overflow = ""; });
  document.getElementById("bvClose").addEventListener("click", close);
  document.getElementById("bvPrev").addEventListener("click", function () { step(-1); });
  document.getElementById("bvNext").addEventListener("click", function () { step(1); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer || e.target.classList.contains("bv-stage")) close(); });
  viewer.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  var sx = null;
  viewer.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (stage.classList.contains("zoomed")) return;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
  sel.addEventListener("change", function () { render(+sel.value); });
  render(0);
})();

/* ---------- 교회 역사: Notion 캘린더 자동 반영 (/api/history, 주 1회 갱신) ---------- */
(function () {
  var col = document.getElementById("history");
  if (!col || !window.fetch) return;
  var topList = col.querySelector(":scope > .hist-list");
  var moreList = col.querySelector(".hist-more .hist-list");
  if (!topList || !moreList) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  fetch("/api/history").then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
    if (!data || !data.items || !data.items.length) return;
    var existing = {};
    col.querySelectorAll(".hist-list time").forEach(function (t) { existing[t.textContent.trim().slice(0, 10)] = true; });
    var frag = document.createDocumentFragment();
    data.items.forEach(function (it) {
      if (existing[it.label.slice(0, 10)]) return;
      var li = document.createElement("li");
      li.className = "hist-auto";
      li.innerHTML = "<time>" + esc(it.label) + "</time><p>" + esc(it.text) + "</p>";
      frag.appendChild(li);
    });
    topList.insertBefore(frag, topList.firstChild);
    // 위 목록은 최근 4개만, 나머지는 '전체 보기'로
    while (topList.children.length > 4) {
      var moved = topList.lastElementChild;
      moved.classList.add("tx-in");
      moreList.insertBefore(moved, moreList.firstChild);
    }
    topList.querySelectorAll(".hist-auto").forEach(function (li) { li.classList.add("tx-rise"); requestAnimationFrame(function () { li.classList.add("tx-in"); }); });
  }).catch(function () {});
})();

/* ---------- 텍스트 스크롤 애니메이션 (제목·라벨·본문이 살짝 떠오르며 나타남) ---------- */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;
  var sel = [
    "main .section-head > *",
    ".pastor-body > *",
    ".wvideo-text > *",
    ".orig-meta > *",
    ".orig-media-body > *",
    ".intro-head > *",
    ".intro-block > .card-num", ".intro-block > .intro-title", ".intro-block > .intro-desc",
    ".nf-col > .card-num", ".nf-col > .intro-title", ".nf-steps > li",
    ".hist-col > .card-num", ".hist-col > .intro-title", ".hist-col > .hist-list > li",
    ".info-card > *", ".contact-text > *",
    ".care-main .care-tile",
    ".bulletin-date"
  ].join(",");
  var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) {
    return !el.closest(".landing") && !el.closest("#hero-section") && !el.classList.contains("reveal") && !el.closest(".reveal");
  });
  // 같은 부모 안에서는 순서대로 조금씩 늦게
  var counter = new Map();
  els.forEach(function (el) {
    var p = el.parentElement, n = counter.get(p) || 0;
    counter.set(p, n + 1);
    el.classList.add("tx-rise");
    el.style.transitionDelay = Math.min(n * 70, 420) + "ms";
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("tx-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });
  els.forEach(function (el) { io.observe(el); });
})();

/* ---------- 교재 시리즈: 권 번호 버튼으로 표지 전환 ---------- */
(function () {
  document.querySelectorAll(".vol-tabs").forEach(function (tabs) {
    var cover = tabs.previousElementSibling;
    if (!cover) return;
    var imgs = cover.querySelectorAll("img");
    var btns = tabs.querySelectorAll("button");
    btns.forEach(function (b, i) {
      b.addEventListener("click", function (e) {
        imgs.forEach(function (im, k) { im.classList.toggle("on", k === i); if (k === i) im.loading = "eager"; });
        btns.forEach(function (x, k) { x.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      });
    });
  });
})();

/* ---------- 03 책·교재 4대 카테고리 탭 (클릭 · 좌우 화살표 키) ---------- */
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".book-tab"));
  if (!tabs.length) return;
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t, false); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
})();

/* ---------- 유아유치부 52주 커리큘럼 라이트박스 (핀치줌 · +/− · 더블탭) ---------- */
(function () {
  var dlg = document.getElementById("curriViewer");
  if (!dlg) return;
  var stage = document.getElementById("cvStage"), img = document.getElementById("cvImg"), pct = document.getElementById("cvPct");
  var scale = 1, MIN = 1, MAX = 5, lastTap = 0;
  function baseW() {
    var r = (img.naturalWidth || 1024) / (img.naturalHeight || 749);
    var cs = getComputedStyle(stage), pw = parseFloat(cs.paddingLeft) * 2;
    return Math.max(120, Math.min(stage.clientWidth - pw, (stage.clientHeight - pw) * r));
  }
  function apply(s, cx, cy) {
    s = Math.min(MAX, Math.max(MIN, s));
    var k = s / scale;
    if (cx == null) { cx = stage.clientWidth / 2; cy = stage.clientHeight / 2; }
    var sl = stage.scrollLeft, st = stage.scrollTop;
    scale = s;
    img.style.width = Math.round(baseW() * scale) + "px";
    stage.scrollLeft = (sl + cx) * k - cx;
    stage.scrollTop = (st + cy) * k - cy;
    pct.textContent = Math.round(scale * 100) + "%";
  }
  function open() {
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
    document.body.style.overflow = "hidden";
    scale = 1; requestAnimationFrame(function () { apply(1); stage.scrollTo(0, 0); });
  }
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  document.querySelectorAll("[data-curri-open]").forEach(function (b) { b.addEventListener("click", open); });
  dlg.addEventListener("close", function () { document.body.style.overflow = ""; });
  document.getElementById("cvClose").addEventListener("click", close);
  document.getElementById("cvIn").addEventListener("click", function () { apply(scale * 1.5); });
  document.getElementById("cvOut").addEventListener("click", function () { apply(scale / 1.5); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target === stage) close(); });
  img.addEventListener("load", function () { if (dlg.open) apply(scale); });
  window.addEventListener("resize", function () { if (dlg.open) apply(scale); });
  img.addEventListener("dblclick", function (e) {
    var r = stage.getBoundingClientRect();
    apply(scale > 1.2 ? 1 : 2.5, e.clientX - r.left, e.clientY - r.top);
  });
  stage.addEventListener("wheel", function (e) {
    if (!e.ctrlKey) return; e.preventDefault();
    var r = stage.getBoundingClientRect();
    apply(scale * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  // 핀치줌 · 더블탭 (모바일)
  var pd = 0, ps = 1;
  function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
  stage.addEventListener("touchstart", function (e) {
    if (e.touches.length === 2) { pd = dist(e.touches); ps = scale; }
    else if (e.touches.length === 1) {
      var now = Date.now();
      if (now - lastTap < 300) {
        var r = stage.getBoundingClientRect();
        apply(scale > 1.2 ? 1 : 2.5, e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
        e.preventDefault(); lastTap = 0;
      } else lastTap = now;
    }
  }, { passive: false });
  stage.addEventListener("touchmove", function (e) {
    if (e.touches.length !== 2 || !pd) return;
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    var cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
    var cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
    apply(ps * dist(e.touches) / pd, cx, cy);
  }, { passive: false });
  stage.addEventListener("touchend", function (e) { if (e.touches.length < 2) pd = 0; });
})();

/* ---------- 사진 크게 보기 (공동체 사진 벽 · ReviveP 갤러리: [data-photo-open] 버튼) ---------- */
(function () {
  var viewer = document.getElementById("photoViewer");
  if (!viewer) return;
  var btns = Array.prototype.slice.call(document.querySelectorAll("[data-photo-open]"));
  if (!btns.length) return;
  var img = document.getElementById("pvImg");
  var title = document.getElementById("pvTitle");
  var cap = document.getElementById("pvCaption");
  var count = document.getElementById("pvCount");
  var stage = document.getElementById("pvStage");
  var idx = 0;
  function info(i) {
    var btn = btns[i], fig = btn.closest("figure"), im = btn.querySelector("img");
    var t = fig ? fig.querySelector("strong") : null;
    var l = fig ? fig.querySelector(".pw-label") : null;
    var d = fig ? fig.querySelector("figcaption > span:last-child:not(.pw-label)") : null;
    return {
      src: im ? im.getAttribute("src") : "",
      alt: im ? (im.getAttribute("alt") || "") : "",
      title: ((l && l.textContent) ? l.textContent + " · " : "") + (t ? t.textContent : ""),
      desc: d ? d.textContent : ""
    };
  }
  function show() {
    var d = info(idx);
    img.src = d.src; img.alt = d.alt;
    title.textContent = d.title;
    cap.textContent = d.desc;
    cap.style.visibility = d.desc ? "visible" : "hidden";
    count.textContent = (idx + 1) + " / " + btns.length;
    stage.scrollTo(0, 0);
  }
  function open(i) {
    idx = i; show();
    if (viewer.showModal) viewer.showModal(); else viewer.setAttribute("open", "");
    document.body.style.overflow = "hidden";
  }
  function close() { if (viewer.close) viewer.close(); else viewer.removeAttribute("open"); }
  function step(d) { idx = (idx + d + btns.length) % btns.length; show(); }
  btns.forEach(function (b, i) { b.addEventListener("click", function () { open(i); }); });
  viewer.addEventListener("close", function () { document.body.style.overflow = ""; });
  document.getElementById("pvClose").addEventListener("click", close);
  document.getElementById("pvPrev").addEventListener("click", function () { step(-1); });
  document.getElementById("pvNext").addEventListener("click", function () { step(1); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer || e.target === stage) close(); });
  viewer.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  var sx = null;
  viewer.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
})();
