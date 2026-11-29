/* Baran Hukuk — hesaplama araçları
   Tüm hesaplar tarayıcıda yapılır; hiçbir veri gönderilmez veya saklanmaz.
   Formüller genel bilgilendirme amaçlıdır; yayından önce Av. Gündüz Baran tarafından onaylanmalıdır. */
(function () {
  'use strict';

  // ---- Sabit oranlar (mevzuat değişirse yalnızca burayı güncelleyin) ----
  var TAPU_HARC_ORANI = 0.02;      // 492 sayılı Harçlar Kanunu: alıcı ve satıcı için ayrı ayrı binde 20
  var DAMGA_VERGISI_ORANI = 0.00759; // kıdem tazminatından kesilen damga vergisi (binde 7,59)

  // ---- Akla yatkın sınırlar (yanıltıcı sonuçları önlemek için) ----
  var EN_FAZLA_TUTAR = 1e12;  // 1 trilyon TL
  var EN_FAZLA_ORAN = 200;    // yüzde
  function tutarGecerli(n) { return n > 0 && n <= EN_FAZLA_TUTAR; }
  function oranGecerli(n) { return !isNaN(n) && n >= 0 && n <= EN_FAZLA_ORAN; }
  var SINIR_MESAJI = ' Tutar en fazla 1 trilyon TL, oran en fazla %200 olabilir.';

  // ---- Yardımcılar ----
  var $ = function (id) { return document.getElementById(id); };

  // "15.000", "15.000,50", "15000.5", "35,5" gibi girişleri sayıya çevirir
  function sayiOku(id) {
    var v = ($(id).value || '').replace(/\s/g, '').replace(/TL|%/gi, '');
    if (v === '') return NaN;
    if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    return /^-?\d*\.?\d+$/.test(v) ? parseFloat(v) : NaN;
  }
  function tamSayi(id) { var n = parseInt($(id).value, 10); return isNaN(n) || n < 0 ? 0 : n; }
  function tarihOku(id) {
    var v = $(id).value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
    var p = v.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  function tl(n) { return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; }
  function yuzde(n) { return '%' + n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }); }

  // Sonuç kutusunu satırlarla doldurur: [[etiket, değer, vurgu?], ...] ; metin satırı için [metin]
  function goster(kutuId, satirlar) {
    var kutu = $(kutuId);
    kutu.textContent = '';
    var tablo = document.createElement('table');
    satirlar.forEach(function (s) {
      var tr = document.createElement('tr');
      if (s.length === 1) {
        var td = document.createElement('td'); td.colSpan = 2; td.className = 'not'; td.textContent = s[0]; tr.appendChild(td);
      } else {
        var th = document.createElement('th'); th.scope = 'row'; th.textContent = s[0];
        var deger = document.createElement('td'); deger.textContent = s[1];
        if (s[2]) tr.className = 'vurgu';
        tr.appendChild(th); tr.appendChild(deger);
      }
      tablo.appendChild(tr);
    });
    kutu.appendChild(tablo);
    kutu.hidden = false;
  }
  function hata(kutuId, mesaj) {
    var kutu = $(kutuId);
    kutu.textContent = '';
    var p = document.createElement('p'); p.className = 'hata'; p.textContent = mesaj;
    kutu.appendChild(p); kutu.hidden = false;
  }
  function baglan(formId, fn) {
    var f = $(formId); if (!f) return;
    f.addEventListener('submit', function (e) { e.preventDefault(); fn(); });
  }

  // ---- Kesir hesabı (miras payları için) ----
  function ebob(a, b) { while (b) { var t = b; b = a % b; a = t; } return a; }
  function kesir(p, q) { var g = ebob(p, q) || 1; return { p: p / g, q: q / g }; }
  function carp(a, b) { return kesir(a.p * b.p, a.q * b.q); }
  function topla(a, b) { return kesir(a.p * b.q + b.p * a.q, a.q * b.q); }
  function cikar(a, b) { return kesir(a.p * b.q - b.p * a.q, a.q * b.q); }
  function kesirYaz(k) { return k.p === k.q ? 'Tamamı' : k.p + '/' + k.q; }
  var BIR = { p: 1, q: 1 };

  // 1. Miras payı (TMK m. 495-499, basitleştirilmiş)
  baglan('miras', function () {
    var tereke = sayiOku('m-tereke');
    var es = $('m-es').value === '1';
    var cocuk = tamSayi('m-cocuk');
    var anne = $('m-anne').value === '1', baba = $('m-baba').value === '1';
    var kardes = tamSayi('m-kardes');
    if (!isNaN(tereke) && !tutarGecerli(tereke)) return hata('miras-sonuc', 'Lütfen tereke değerini geçerli bir tutar olarak giriniz veya boş bırakınız.' + SINIR_MESAJI);
    if (cocuk > 30 || kardes > 30) return hata('miras-sonuc', 'Çocuk ve kardeş sayısı en fazla 30 olabilir.');
    var paylar = []; // [ad, kesir]
    var notlar = [];
    var esPay = null;

    if (cocuk > 0) {
      // Birinci zümre: altsoy. Eş ile birlikte eşe 1/4
      esPay = es ? kesir(1, 4) : null;
      var kalan = es ? cikar(BIR, esPay) : BIR;
      paylar.push([cocuk === 1 ? 'Çocuk' : 'Her bir çocuk', carp(kalan, kesir(1, cocuk))]);
    } else if (anne || baba || kardes > 0) {
      // İkinci zümre: anne-baba ve altsoyları. Eş ile birlikte eşe 1/2
      esPay = es ? kesir(1, 2) : null;
      var ikinci = es ? cikar(BIR, esPay) : BIR;
      var yari = carp(ikinci, kesir(1, 2));
      var annePay = { p: 0, q: 1 }, babaPay = { p: 0, q: 1 }, kardesPay = { p: 0, q: 1 };
      // Her ebeveyn yarı payı alır; ölmüşse payı altsoyuna (kardeşlere), altsoy yoksa diğer tarafa geçer
      [[anne, 'anne'], [baba, 'baba']].forEach(function (x) {
        if (x[0]) { if (x[1] === 'anne') annePay = topla(annePay, yari); else babaPay = topla(babaPay, yari); }
        else if (kardes > 0) kardesPay = topla(kardesPay, yari);
        else if (x[1] === 'anne') babaPay = topla(babaPay, yari);
        else annePay = topla(annePay, yari);
      });
      if (annePay.p) paylar.push(['Anne', annePay]);
      if (babaPay.p) paylar.push(['Baba', babaPay]);
      if (kardesPay.p) paylar.push([kardes === 1 ? 'Kardeş' : 'Her bir kardeş', carp(kardesPay, kesir(1, kardes))]);
    } else if (es) {
      esPay = kesir(3, 4);
      notlar.push('Çocuk, anne-baba ve kardeş yoksa eş mirasın 3/4\'ünü alır; kalan 1/4 büyükanne-büyükbaba zümresine geçer. Bu zümrede de mirasçı yoksa mirasın tamamı eşe kalır.');
    } else {
      notlar.push('Girilen bilgilere göre birinci ve ikinci zümrede mirasçı yoktur. Miras büyükanne-büyükbaba zümresine, o da yoksa Devlete geçer. Bu durum için ayrıntılı inceleme gerekir.');
    }

    var satirlar = [];
    if (esPay) satirlar.push(['Eş', kesirYaz(esPay) + ' (' + yuzde(esPay.p / esPay.q * 100) + ')' + (isNaN(tereke) ? '' : ' · ' + tl(tereke * esPay.p / esPay.q)), true]);
    paylar.forEach(function (x) {
      satirlar.push([x[0], kesirYaz(x[1]) + ' (' + yuzde(x[1].p / x[1].q * 100) + ')' + (isNaN(tereke) ? '' : ' · ' + tl(tereke * x[1].p / x[1].q)), true]);
    });
    notlar.forEach(function (n) { satirlar.push([n]); });
    goster('miras-sonuc', satirlar);
  });

  // 2. Kira artışı
  baglan('kira', function () {
    var kira = sayiOku('k-kira'), oran = sayiOku('k-oran');
    if (!tutarGecerli(kira) || !oranGecerli(oran)) return hata('kira-sonuc', 'Lütfen mevcut kirayı ve oranı rakamla giriniz.' + SINIR_MESAJI);
    var artis = kira * oran / 100;
    goster('kira-sonuc', [
      ['Mevcut kira', tl(kira)],
      ['Uygulanan oran', yuzde(oran)],
      ['Aylık artış (en fazla)', tl(artis)],
      ['Yeni aylık kira (en fazla)', tl(kira + artis), true],
      ['Yıllık toplam (yeni kira ile)', tl((kira + artis) * 12)]
    ]);
  });

  // 3. Nafaka artışı
  baglan('nafaka', function () {
    var tutar = sayiOku('n-tutar'), oran = sayiOku('n-oran');
    if (!tutarGecerli(tutar) || !oranGecerli(oran)) return hata('nafaka-sonuc', 'Lütfen nafaka tutarını ve oranı rakamla giriniz.' + SINIR_MESAJI);
    var artis = tutar * oran / 100;
    goster('nafaka-sonuc', [
      ['Mevcut nafaka', tl(tutar)],
      ['Artış oranı', yuzde(oran)],
      ['Aylık artış', tl(artis)],
      ['Yeni aylık nafaka', tl(tutar + artis), true]
    ]);
  });

  // 4. Yasal faiz (basit faiz: ana para × oran × gün / 365)
  baglan('faiz', function () {
    var tutar = sayiOku('f-tutar'), oran = sayiOku('f-oran');
    var bas = tarihOku('f-bas'), bit = tarihOku('f-bit');
    if (!tutarGecerli(tutar) || !oranGecerli(oran)) return hata('faiz-sonuc', 'Lütfen ana parayı ve yıllık oranı rakamla giriniz.' + SINIR_MESAJI);
    if (bas === null || bit === null) return hata('faiz-sonuc', 'Lütfen başlangıç ve bitiş tarihlerini seçiniz.');
    var gun = Math.round((bit - bas) / 864e5);
    if (gun <= 0) return hata('faiz-sonuc', 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır.');
    var faiz = tutar * oran / 100 * gun / 365;
    goster('faiz-sonuc', [
      ['Süre', gun.toLocaleString('tr-TR') + ' gün'],
      ['Yıllık oran', yuzde(oran)],
      ['İşlemiş faiz', tl(faiz), true],
      ['Ana para + faiz', tl(tutar + faiz)]
    ]);
  });

  // 5. Tapu harcı
  baglan('tapu', function () {
    var bedel = sayiOku('t-bedel');
    if (!tutarGecerli(bedel)) return hata('tapu-sonuc', 'Lütfen satış bedelini rakamla giriniz.' + SINIR_MESAJI);
    var harc = bedel * TAPU_HARC_ORANI;
    goster('tapu-sonuc', [
      ['Satış bedeli', tl(bedel)],
      ['Alıcının ödeyeceği harç (binde 20)', tl(harc)],
      ['Satıcının ödeyeceği harç (binde 20)', tl(harc)],
      ['Toplam tapu harcı', tl(harc * 2), true]
    ]);
  });

  // 6. Kıdem tazminatı (4857 s. Kanun geçici 6 / 1475 s. Kanun m. 14)
  baglan('kidem', function () {
    var giris = tarihOku('kd-giris'), cikis = tarihOku('kd-cikis');
    var ucret = sayiOku('kd-ucret'), tavan = sayiOku('kd-tavan');
    if (giris === null || cikis === null) return hata('kidem-sonuc', 'Lütfen işe giriş ve çıkış tarihlerini seçiniz.');
    if (!tutarGecerli(ucret)) return hata('kidem-sonuc', 'Lütfen aylık brüt ücreti rakamla giriniz.' + SINIR_MESAJI);
    if (!isNaN(tavan) && !tutarGecerli(tavan)) return hata('kidem-sonuc', 'Lütfen tavanı geçerli bir tutar olarak giriniz veya boş bırakınız.' + SINIR_MESAJI);
    var gun = Math.round((cikis - giris) / 864e5);
    if (gun <= 0) return hata('kidem-sonuc', 'Çıkış tarihi giriş tarihinden sonra olmalıdır.');
    // Takvime göre yıl / ay / gün farkı
    var g = new Date(giris), c = new Date(cikis);
    var yil = c.getUTCFullYear() - g.getUTCFullYear(), ay = c.getUTCMonth() - g.getUTCMonth(), kalanGun = c.getUTCDate() - g.getUTCDate();
    if (kalanGun < 0) { ay--; kalanGun += new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth(), 0)).getUTCDate(); }
    if (ay < 0) { yil--; ay += 12; }
    var sure = yil + ' yıl ' + ay + ' ay ' + kalanGun + ' gün';
    if (yil < 1) return goster('kidem-sonuc', [['Çalışma süresi', sure], ['Kıdem tazminatı', 'Hak kazanılmadı (bir yıldan az çalışma)', true]]);
    var tavanVar = tavan > 0, esas = tavanVar ? Math.min(ucret, tavan) : ucret;
    // Her tam yıl için bir aylık ücret; artan ay ve günler oranlanır
    var brut = esas * (yil + ay / 12 + kalanGun / 365), damga = brut * DAMGA_VERGISI_ORANI;
    var satirlar = [
      ['Çalışma süresi', sure + ' (' + gun.toLocaleString('tr-TR') + ' gün)'],
      ['Hesaba esas ücret', tl(esas) + (tavanVar && ucret > tavan ? ' (tavan uygulandı)' : '')],
      ['Brüt kıdem tazminatı', tl(brut)],
      ['Damga vergisi (binde 7,59)', '− ' + tl(damga)],
      ['Net kıdem tazminatı (yaklaşık)', tl(brut - damga), true]
    ];
    if (!tavanVar) satirlar.push(['Tavan girilmediği için tavan uygulanmadı. Ücret tavanı aşıyorsa sonuç olduğundan yüksek çıkar.']);
    goster('kidem-sonuc', satirlar);
  });
})();
