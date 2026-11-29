/* Baran Hukuk ve Danışmanlık — miras, kira, nafaka, yasal faiz, tapu harcı ve kıdem hesapları
   Saf hesap fonksiyonlarıdır; ekrana bir şey yazmaz. Tarifeler tarifeler.js dosyasından gelir. */
(function (kok, fabrika) {
  var tarih = (typeof module === 'object' && module.exports) ? require('./hesap-tarih.js') : kok.HesapTarih;
  var m = fabrika(tarih);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.HesapGenel = m;
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var EN_FAZLA_TUTAR = 1e12, EN_FAZLA_ORAN = 200;
  function tutarGecerli(n) { return typeof n === 'number' && n > 0 && n <= EN_FAZLA_TUTAR; }
  function oranGecerli(n) { return typeof n === 'number' && !isNaN(n) && n >= 0 && n <= EN_FAZLA_ORAN; }
  var SINIR = ' Tutar en fazla 1 trilyon TL, oran en fazla %200 olabilir.';

  // Bir tarihte geçerli tarife dönemi (yoksa null)
  function donem(liste, gun) {
    var bulunan = null;
    liste.forEach(function (d) { if (D.gunNo(d.baslangic) <= gun) bulunan = d; });
    return bulunan;
  }

  // ---- Kesir hesabı ----
  function ebob(a, b) { while (b) { var t = b; b = a % b; a = t; } return a; }
  function kesir(p, q) { var g = ebob(p, q) || 1; return { p: p / g, q: q / g }; }
  function carp(a, b) { return kesir(a.p * b.p, a.q * b.q); }
  function topla(a, b) { return kesir(a.p * b.q + b.p * a.q, a.q * b.q); }
  function cikar(a, b) { return kesir(a.p * b.q - b.p * a.q, a.q * b.q); }
  var BIR = { p: 1, q: 1 }, SIFIR = { p: 0, q: 1 };

  // 1. Yasal miras payı (TMK m. 495-499, basitleştirilmiş)
  // g = { es: bool, cocuk: n, anne: bool, baba: bool, kardes: n }
  function miras(g) {
    var cocuk = g.cocuk | 0, kardes = g.kardes | 0;
    if (cocuk < 0 || kardes < 0 || cocuk > 30 || kardes > 30) return { hata: 'Çocuk ve kardeş sayısı 0 ile 30 arasında olmalıdır.' };
    var paylar = [], notlar = [], esPay = null;
    if (cocuk > 0) {
      esPay = g.es ? kesir(1, 4) : null;
      var kalan = g.es ? cikar(BIR, esPay) : BIR;
      paylar.push({ ad: cocuk === 1 ? 'Çocuk' : 'Her bir çocuk', tur: 'cocuk', kisi: cocuk, pay: carp(kalan, kesir(1, cocuk)) });
    } else if (g.anne || g.baba || kardes > 0) {
      esPay = g.es ? kesir(1, 2) : null;
      var ikinci = g.es ? cikar(BIR, esPay) : BIR, yari = carp(ikinci, kesir(1, 2));
      var anne = SIFIR, baba = SIFIR, kardesPay = SIFIR;
      // Ölen ebeveynin payı altsoyuna (kardeşlere), altsoy yoksa diğer tarafa geçer (TMK m.496)
      if (g.anne) anne = topla(anne, yari); else if (kardes > 0) kardesPay = topla(kardesPay, yari); else baba = topla(baba, yari);
      if (g.baba) baba = topla(baba, yari); else if (kardes > 0) kardesPay = topla(kardesPay, yari); else anne = topla(anne, yari);
      if (!g.anne && !g.baba && kardes === 0) { anne = SIFIR; baba = SIFIR; }
      if (anne.p) paylar.push({ ad: 'Anne', tur: 'anne', kisi: 1, pay: anne });
      if (baba.p) paylar.push({ ad: 'Baba', tur: 'baba', kisi: 1, pay: baba });
      if (kardesPay.p) paylar.push({ ad: kardes === 1 ? 'Kardeş' : 'Her bir kardeş', tur: 'kardes', kisi: kardes, pay: carp(kardesPay, kesir(1, kardes)) });
    } else if (g.es) {
      esPay = kesir(3, 4);
      notlar.push('Çocuk, anne-baba ve kardeş yoksa eş mirasın 3/4\'ünü alır; kalan 1/4 büyükanne-büyükbaba zümresine geçer. Bu zümrede de mirasçı yoksa mirasın tamamı eşe kalır.');
    } else {
      notlar.push('Girilen bilgilere göre birinci ve ikinci zümrede mirasçı yoktur. Miras büyükanne-büyükbaba zümresine, o da yoksa Devlete geçer.');
    }
    var r = { esPay: esPay, paylar: paylar, notlar: notlar, birinciVeyaIkinci: cocuk > 0 || !!(g.anne || g.baba || kardes > 0) };
    sakliPay(r);
    return r;
  }

  // Saklı pay (TMK m.506): altsoy yasal payın 1/2'si; ana ve babanın her biri 1/4'ü; kardeşlerin saklı payı yoktur;
  // eş, altsoy veya ana-baba zümresiyle mirasçıysa yasal payın tamamı, diğer hallerde 3/4'ü.
  var SAKLI_ORAN = { cocuk: kesir(1, 2), anne: kesir(1, 4), baba: kesir(1, 4), kardes: SIFIR };
  function sakliPay(r) {
    var toplam = SIFIR;
    r.paylar.forEach(function (p) {
      p.sakli = carp(p.pay, SAKLI_ORAN[p.tur]);
      toplam = topla(toplam, carp(p.sakli, kesir(p.kisi, 1)));
    });
    if (r.esPay) {
      r.esSakli = carp(r.esPay, r.birinciVeyaIkinci ? BIR : kesir(3, 4));
      toplam = topla(toplam, r.esSakli);
    }
    r.toplamSakli = toplam;
    r.nisap = cikar(BIR, toplam); // mirasbırakanın serbestçe tasarruf edebileceği kısım
    return r;
  }

  // Tenkis: kazandırma tasarruf nisabını aşıyorsa aşan kısım tenkis edilebilir (TMK m.560 vd., basitleştirilmiş)
  // degerler = { tereke: hesaba katılacak toplam değer, kazandirma: vasiyet/bağışla verilen toplam }
  function tenkis(r, degerler) {
    if (!tutarGecerli(degerler.tereke)) return { hata: 'Tenkis hesabı için mirasın toplam değerini giriniz.' };
    if (!tutarGecerli(degerler.kazandirma)) return { hata: 'Lütfen vasiyet veya bağışla verilen tutarı rakamla giriniz.' };
    if (degerler.kazandirma > degerler.tereke) return { hata: 'Kazandırma tutarı mirasın toplam değerinden büyük olamaz.' };
    var nisapTL = degerler.tereke * r.nisap.p / r.nisap.q;
    return { nisapTL: nisapTL, tenkis: Math.max(0, degerler.kazandirma - nisapTL) };
  }

  // 2-3. Kira ve nafaka artışı
  function artis(tutar, oran) {
    if (!tutarGecerli(tutar) || !oranGecerli(oran)) return { hata: 'Lütfen tutarı ve oranı rakamla giriniz.' + SINIR };
    var a = tutar * oran / 100;
    return { artis: a, yeni: tutar + a };
  }

  // 4. Yasal faiz: ana para × oran × gün / 365. Oran verilmezse tarifedeki dönemlere bölünür.
  function faiz(g, T) {
    if (!tutarGecerli(g.tutar)) return { hata: 'Lütfen ana parayı rakamla giriniz.' + SINIR };
    var bas = D.gunNo(g.bas), bit = D.gunNo(g.bit);
    if (bas === null || bit === null) return { hata: 'Lütfen geçerli başlangıç ve bitiş tarihleri giriniz.' };
    if (bit <= bas) return { hata: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır.' };
    var dilimler = [];
    if (g.oran !== null && g.oran !== undefined && !isNaN(g.oran)) {
      if (!oranGecerli(g.oran)) return { hata: 'Oran 0 ile 200 arasında olmalıdır.' };
      dilimler.push({ bas: bas, bit: bit, oran: g.oran, kaynak: 'Kullanıcının girdiği oran' });
    } else {
      var liste = T.yasalFaiz;
      if (bas < D.gunNo(liste[0].baslangic)) return { hata: 'Tarifede ' + D.yazKisa(D.gunNo(liste[0].baslangic)) + ' öncesi oran yok; lütfen oranı kendiniz giriniz.' };
      for (var i = 0; i < liste.length; i++) {
        var db = D.gunNo(liste[i].baslangic), ds = i + 1 < liste.length ? D.gunNo(liste[i + 1].baslangic) : Infinity;
        var b = Math.max(bas, db), s = Math.min(bit, ds);
        if (s > b) {
          if (liste[i].deger === null) return { hata: D.yazKisa(db) + ' sonrası yasal faiz oranı doğrulanmadı; lütfen oranı kendiniz giriniz.' };
          dilimler.push({ bas: b, bit: s, oran: liste[i].deger, kaynak: liste[i].kaynak });
        }
      }
    }
    var toplam = 0;
    dilimler.forEach(function (d) { d.gun = d.bit - d.bas; d.faiz = g.tutar * d.oran / 100 * d.gun / 365; toplam += d.faiz; });
    return { gun: bit - bas, dilimler: dilimler, faiz: toplam, toplam: g.tutar + toplam };
  }

  // 5. Tapu harcı
  function tapu(bedel, T, gun) {
    if (!tutarGecerli(bedel)) return { hata: 'Lütfen satış bedelini rakamla giriniz.' + SINIR };
    var d = donem(T.tapuHarci, gun);
    if (!d || d.deger === null) return { hata: 'Tapu harcı oranı doğrulanmadı.' };
    var h = bedel * d.deger;
    return { oran: d.deger, alici: h, satici: h, toplam: 2 * h, kaynak: d.kaynak };
  }

  // 6. Kıdem tazminatı (1475 s. Kanun m.14): her tam yıl için 30 günlük ücret, artan süre oranlanır
  // g = { giris, cikis, ucret, tavan (isteğe bağlı; boşsa tarifeden) }
  function kidem(g, T) {
    var giris = D.gunNo(g.giris), cikis = D.gunNo(g.cikis);
    if (giris === null || cikis === null) return { hata: 'Lütfen geçerli işe giriş ve çıkış tarihleri giriniz.' };
    if (cikis <= giris) return { hata: 'Çıkış tarihi giriş tarihinden sonra olmalıdır.' };
    if (!tutarGecerli(g.ucret)) return { hata: 'Lütfen aylık brüt ücreti rakamla giriniz.' + SINIR };
    var f = D.fark(giris, cikis);
    if (f.yil < 1) return { hakYok: true, sure: f };
    var tavan = g.tavan, tavanKaynak = 'Kullanıcının girdiği tavan';
    if (tavan === null || tavan === undefined || isNaN(tavan)) {
      var d = donem(T.kidemTavani, cikis);
      if (!d || d.deger === null) return { tavanGerekli: true, sure: f };
      tavan = d.deger; tavanKaynak = d.kaynak + ' (' + D.yazKisa(D.gunNo(d.baslangic)) + ' dönemi)';
    } else if (!tutarGecerli(tavan)) return { hata: 'Lütfen tavanı geçerli bir tutar olarak giriniz.' + SINIR };
    var dv = donem(T.damgaVergisiKidem, cikis);
    var esas = Math.min(g.ucret, tavan);
    var brut = esas * (f.yil + f.ay / 12 + f.gun / 365);
    var damga = brut * (dv ? dv.deger : 0);
    return { sure: f, esas: esas, tavan: tavan, tavanUygulandi: g.ucret > tavan, tavanKaynak: tavanKaynak,
      brut: brut, damga: damga, net: brut - damga, damgaOrani: dv ? dv.deger : 0 };
  }

  return { donem: donem, kesir: kesir, miras: miras, tenkis: tenkis, artis: artis, faiz: faiz, tapu: tapu, kidem: kidem };
});
