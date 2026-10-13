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
    if (src) {
      var v = document.createElement("video");
      v.src = src; v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute("playsinline", ""); v.setAttribute("muted", "");
      v.addEventListener("playing", function () { bg.classList.add("is-ready"); });
      bg.appendChild(v);
      v.play && v.play().catch(function () {});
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
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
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

    var auto = null;
    function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
    if (!reduceMotion) {
      auto = setInterval(function () {
        var r = slider.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {   // 화면에 보일 때만
          if (atEnd()) track.scrollTo({ left: 0, behavior: "smooth" }); else go(1);
        }
      }, 5000);
    }
    update();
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
