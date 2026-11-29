// Baran Hukuk Bürosu — menü, belirme ve sayfa geçişleri (harici kütüphane yok)
(function () {
  'use strict';
  var kok = document.documentElement;
  var govde = document.body;

  // Mobil menü (hareket tercihinden bağımsız her zaman çalışır)
  var btn = document.querySelector('.menu-btn');
  var menu = document.getElementById('ana-menu');
  function menuKapat() {
    govde.classList.remove('menu-acik');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); btn.querySelector('.gizli').textContent = 'Menüyü aç'; }
  }
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var acik = govde.classList.toggle('menu-acik');
      btn.setAttribute('aria-expanded', acik ? 'true' : 'false');
      btn.querySelector('.gizli').textContent = acik ? 'Menüyü kapat' : 'Menüyü aç';
      if (acik) { var ilk = menu.querySelector('a'); if (ilk) ilk.focus(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && govde.classList.contains('menu-acik')) { menuKapat(); btn.focus(); }
    });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) menuKapat(); });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) menuKapat(); });
  }

  var azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // WhatsApp: düğme önce bilgilendirme kutusunu açar; WhatsApp'a geçiş kutudaki bağlantıyla olur.
  // Tarayıcıda hiçbir şey saklanmaz (çerez, localStorage, sessionStorage yok).
  var wpBtn = document.querySelector('.wp-btn');
  var wpKutu = document.getElementById('wp-kutu');
  var wpBalon = document.querySelector('.wp-balon');
  if (wpBtn && wpKutu) {
    var wpAc = function () {
      wpKutu.hidden = false; if (wpBalon) wpBalon.hidden = true;
      wpBtn.setAttribute('aria-expanded', 'true');
      wpKutu.querySelector('.wp-git').focus();
    };
    var wpKapat = function () { wpKutu.hidden = true; wpBtn.setAttribute('aria-expanded', 'false'); };
    wpBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (wpKutu.hidden) wpAc(); else wpKapat();
    });
    wpKutu.querySelector('.wp-kapat').addEventListener('click', function () { wpKapat(); wpBtn.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wpKutu.hidden) { wpKapat(); wpBtn.focus(); } });
    if (wpBalon) {
      wpBalon.addEventListener('click', wpAc);
      setTimeout(function () { if (wpKutu.hidden) wpBalon.hidden = false; }, 4000);
    }
  }

  // Yatay kaydırıcı ok düğmeleri (hareket tercihinden bağımsız çalışır)
  document.querySelectorAll('.alan-kaydir').forEach(function (bolum) {
    var iz = bolum.querySelector('.kaydir-iz');
    var oklar = bolum.querySelectorAll('.ok-btn');
    if (!iz || !oklar.length) return;
    function durum() {
      var son = iz.scrollWidth - iz.clientWidth - 2;
      oklar[0].disabled = iz.scrollLeft <= 2;
      oklar[oklar.length - 1].disabled = iz.scrollLeft >= son;
    }
    oklar.forEach(function (o) {
      o.addEventListener('click', function () {
        var kart = iz.querySelector('.alan-kart');
        var adim = kart ? kart.getBoundingClientRect().width + 20 : iz.clientWidth * 0.8;
        iz.scrollBy({ left: adim * parseInt(o.getAttribute('data-yon'), 10), behavior: azHareket ? 'auto' : 'smooth' });
      });
    });
    iz.addEventListener('scroll', durum, { passive: true });
    window.addEventListener('resize', durum);
    durum();
  });
  if (azHareket || !('IntersectionObserver' in window)) return; // içerik gizlenmeden olduğu gibi görünür

  kok.classList.add('js');

  // Sahneler: başlık harflere bölünür (Türkçe harfler tek tek korunur), bölüm görününce bir kez oynar
  function harfle(baslik) {
    var sira = 0;
    var etiket = baslik.cloneNode(true);
    etiket.querySelectorAll('br').forEach(function (br) { br.replaceWith(' '); });
    baslik.setAttribute('aria-label', etiket.textContent.replace(/\s+/g, ' ').trim());
    function isle(kaynak, hedef) {
      Array.prototype.slice.call(kaynak.childNodes).forEach(function (d) {
        if (d.nodeType === 3) {
          d.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { hedef.appendChild(document.createTextNode(' ')); return; }
            var kelime = document.createElement('span');
            kelime.className = 'kelime'; kelime.setAttribute('aria-hidden', 'true');
            Array.from(p).forEach(function (ch) {
              var h = document.createElement('span');
              h.className = 'h'; h.textContent = ch;
              h.style.transitionDelay = (sira++ * 25) + 'ms';
              kelime.appendChild(h);
            });
            hedef.appendChild(kelime);
          });
        } else if (d.nodeName === 'BR') {
          hedef.appendChild(document.createElement('br'));
        } else {
          var kopya = d.cloneNode(false);
          isle(d, kopya);
          hedef.appendChild(kopya);
        }
      });
    }
    var parca = document.createDocumentFragment();
    isle(baslik, parca);
    baslik.textContent = '';
    baslik.appendChild(parca);
    return sira;
  }
  var sahneIzleyici = new IntersectionObserver(function (girisler) {
    girisler.forEach(function (g) {
      if (!g.isIntersecting) return;
      g.target.classList.add('gorunur');
      sahneIzleyici.unobserve(g.target);
    });
  }, { rootMargin: '0px 0px -15% 0px', threshold: 0 }); // uzun bölümlerde de güvenle tetiklenir
  document.querySelectorAll('.sahne').forEach(function (s) {
    var b = s.querySelector('h2');
    var harf = b ? harfle(b) : 0;
    s.style.setProperty('--gecikme', (harf ? harf * 25 + 150 : 0) + 'ms');
    sahneIzleyici.observe(s);
  });

  // Kaydırdıkça kelime kelime boyanan paragraf
  var boyamalar = [];
  document.querySelectorAll('.boyama').forEach(function (el) {
    var kelimeler = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.textContent = '';
    kelimeler.forEach(function (k, i) {
      var s = document.createElement('span');
      s.className = 's'; s.setAttribute('aria-hidden', 'true'); s.textContent = k;
      el.appendChild(s);
      if (i < kelimeler.length - 1) el.appendChild(document.createTextNode(' '));
    });
    boyamalar.push({ el: el, s: el.querySelectorAll('.s') });
  });
  var bekliyor = false;
  function boya() {
    bekliyor = false;
    var vh = window.innerHeight;
    boyamalar.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      var ilerleme = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      var n = Math.round(ilerleme * b.s.length);
      for (var i = 0; i < b.s.length; i++) b.s[i].classList.toggle('dolu', i < n);
    });
  }
  if (boyamalar.length) {
    window.addEventListener('scroll', function () { if (!bekliyor) { bekliyor = true; requestAnimationFrame(boya); } }, { passive: true });
    boya();
  }

  // Giriş: aşağı kaydırdıkça fotoğraf kararır, yazılar yukarı kayarak solar (--g: 0 → 1)
  var giris = document.querySelector('.giris-bh');
  if (giris) {
    var girisBekliyor = false;
    var girisGuncelle = function () {
      girisBekliyor = false;
      var g = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      giris.style.setProperty('--g', g.toFixed(3));
    };
    window.addEventListener('scroll', function () { if (!girisBekliyor) { girisBekliyor = true; requestAnimationFrame(girisGuncelle); } }, { passive: true });
    girisGuncelle();
  }

  // İç sayfaların fotoğraflı başlığı: aşağı kaydırdıkça fotoğraf kararır, yazı solar (--g: 0 → 1)
  var fotoBas = document.querySelector('.foto-bas');
  if (fotoBas) {
    var fbBekliyor = false;
    var fbGuncelle = function () {
      fbBekliyor = false;
      var g = Math.min(1, Math.max(0, window.scrollY / fotoBas.offsetHeight));
      fotoBas.style.setProperty('--g', g.toFixed(3));
    };
    window.addEventListener('scroll', function () { if (!fbBekliyor) { fbBekliyor = true; requestAnimationFrame(fbGuncelle); } }, { passive: true });
    fbGuncelle();
  }

  // Son çağrı: sütunlar kaydırma ilerlemesine göre kenarlardan içeri girer
  var son = document.querySelector('.son');
  if (son && son.querySelector('.sutun')) {
    var sonBekliyor = false;
    var sonGuncelle = function () {
      sonBekliyor = false;
      var r = son.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.85)));
      son.style.setProperty('--p', p.toFixed(3));
    };
    window.addEventListener('scroll', function () { if (!sonBekliyor) { sonBekliyor = true; requestAnimationFrame(sonGuncelle); } }, { passive: true });
    sonGuncelle();
  }

  // Sıfırdan yukarı sayan sayaçlar
  var sayacIzleyici = new IntersectionObserver(function (girisler) {
    girisler.forEach(function (g) {
      if (!g.isIntersecting) return;
      sayacIzleyici.unobserve(g.target);
      var el = g.target, hedef = parseInt(el.getAttribute('data-hedef'), 10) || 0, bas = null, sure = 1400;
      function adim(t) {
        if (bas === null) bas = t;
        var p = Math.min(1, (t - bas) / sure);
        el.textContent = Math.round(hedef * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(adim);
      }
      requestAnimationFrame(adim);
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-hedef]').forEach(function (el) { el.textContent = '0'; sayacIzleyici.observe(el); });

  // Ekrana giren grupları bir kez göster
  var izleyici = new IntersectionObserver(function (girisler) {
    girisler.forEach(function (g) {
      if (g.isIntersecting) {
        g.target.classList.add('gorunur');
        izleyici.unobserve(g.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  document.querySelectorAll('.kademeli, .perde').forEach(function (el) { izleyici.observe(el); });

  // Site içi sayfalara geçerken yumuşak çıkış (yeni sekme, indirme ve PDF hariç)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    var hedef = a.getAttribute('href');
    if (!hedef || hedef.charAt(0) === '#' || a.hasAttribute('download') || /\.pdf$/i.test(hedef)) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    e.preventDefault();
    govde.classList.add('cikis');
    setTimeout(function () { location.href = url.href; }, 250);
  });

  // Geri tuşuyla dönülünce sayfa görünür kalsın
  window.addEventListener('pageshow', function () { govde.classList.remove('cikis'); });
})();
