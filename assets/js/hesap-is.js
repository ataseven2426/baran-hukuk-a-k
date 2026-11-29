/* Baran Hukuk ve Danışmanlık — iş hukuku hesapları: ihbar tazminatı, fazla çalışma ücreti, yıllık izin
   Saf hesap fonksiyonlarıdır; ekrana bir şey yazmaz. */
(function (kok, fabrika) {
  var tarih = (typeof module === 'object' && module.exports) ? require('./hesap-tarih.js') : kok.HesapTarih;
  var m = fabrika(tarih);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.HesapIs = m;
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var EN_FAZLA = 1e12;
  function tutarGecerli(n) { return typeof n === 'number' && n > 0 && n <= EN_FAZLA; }
  function donem(liste, gun) { var b = null; liste.forEach(function (d) { if (D.gunNo(d.baslangic) <= gun) b = d; }); return b; }

  // İhbar süresi (4857 m.17): 6 aydan az 2 hafta; 6 ay – 1,5 yıl 4; 1,5 – 3 yıl 6; 3 yıldan fazla 8 hafta
  function ihbarHafta(f) {
    var ay = f.yil * 12 + f.ay, artan = f.gun > 0;
    if (ay < 6) return 2;
    if (ay < 18 || (ay === 18 && !artan)) return 4;
    if (ay < 36 || (ay === 36 && !artan)) return 6;
    return 8;
  }

  // g = { giris, cikis, ucret (aylık giydirilmiş brüt), gelirVergisi (%; isteğe bağlı) }
  function ihbar(g, T) {
    var giris = D.gunNo(g.giris), cikis = D.gunNo(g.cikis);
    if (giris === null || cikis === null) return { hata: 'Lütfen geçerli işe giriş ve çıkış tarihleri giriniz.' };
    if (cikis <= giris) return { hata: 'Çıkış tarihi giriş tarihinden sonra olmalıdır.' };
    if (!tutarGecerli(g.ucret)) return { hata: 'Lütfen aylık brüt ücreti rakamla giriniz.' };
    var gv = g.gelirVergisi;
    if (gv !== null && gv !== undefined && !isNaN(gv) && !(gv >= 0 && gv <= 40)) return { hata: 'Gelir vergisi oranı 0 ile 40 arasında olmalıdır.' };
    var f = D.fark(giris, cikis), hafta = ihbarHafta(f);
    var gunluk = g.ucret / 30, brut = gunluk * hafta * 7;
    var dv = donem(T.damgaVergisiKidem, cikis), damga = brut * (dv ? dv.deger : 0);
    var gelir = (gv === null || gv === undefined || isNaN(gv)) ? null : brut * gv / 100;
    return { sure: f, hafta: hafta, gun: hafta * 7, gunluk: gunluk, brut: brut, damga: damga, gelirVergisi: gelir,
      net: gelir === null ? null : brut - damga - gelir };
  }

  // Fazla çalışma (4857 m.41): saat ücreti = aylık brüt / 225; haftalık 45 saati aşan her saat %50 zamlı,
  // sözleşmede 45 saatten az süre varsa 45'e kadar olan "fazla sürelerle çalışma" %25 zamlı ödenir.
  function fazlaCalisma(g) {
    if (!tutarGecerli(g.ucret)) return { hata: 'Lütfen aylık brüt ücreti rakamla giriniz.' };
    var s = Number(g.saat || 0), fs = Number(g.fazlaSure || 0);
    if (!(s >= 0) || !(fs >= 0) || s > 10000 || fs > 10000) return { hata: 'Saat alanları 0 ile 10.000 arasında olmalıdır.' };
    if (s === 0 && fs === 0) return { hata: 'Lütfen fazla çalışma veya fazla süre saatini giriniz.' };
    var saatUcret = g.ucret / 225;
    var fazla = s * saatUcret * 1.5, fazlaSureUcret = fs * saatUcret * 1.25;
    var uyarilar = [];
    if (s > 270) uyarilar.push('Kanunda fazla çalışma süresi yılda 270 saati geçemez; girilen süre bu sınırı aşıyor. Uzun dönemli alacaklarda yıl yıl ayrı hesap gerekir.');
    return { saatUcret: saatUcret, fazla: fazla, fazlaSureUcret: fazlaSureUcret, toplam: fazla + fazlaSureUcret, uyarilar: uyarilar };
  }

  // Yıllık izin (4857 m.53): 1–5 yıl (dahil) 14 gün; 5–15 yıl 20 gün; 15 yıl ve üzeri 26 gün;
  // 18 yaş ve altı ile 50 yaş ve üzerindekilere en az 20 gün.
  function izinGunu(kidemYili, yas) {
    var g = kidemYili <= 5 ? 14 : kidemYili < 15 ? 20 : 26;
    if (yas !== null && (yas <= 18 || yas >= 50)) g = Math.max(g, 20);
    return g;
  }
  // g = { giris, bitis, dogum (isteğe bağlı), kullanilan (gün), ucret (aylık brüt, isteğe bağlı) }
  function yillikIzin(g) {
    var giris = D.gunNo(g.giris), bitis = D.gunNo(g.bitis);
    if (giris === null || bitis === null) return { hata: 'Lütfen geçerli işe giriş ve hesap (çıkış) tarihleri giriniz.' };
    if (bitis <= giris) return { hata: 'Hesap tarihi işe giriş tarihinden sonra olmalıdır.' };
    var dogum = g.dogum ? D.gunNo(g.dogum) : null;
    if (g.dogum && dogum === null) return { hata: 'Lütfen geçerli bir doğum tarihi giriniz veya boş bırakınız.' };
    if (dogum !== null && dogum >= giris) return { hata: 'Doğum tarihi işe giriş tarihinden önce olmalıdır.' };
    var kullanilan = Number(g.kullanilan || 0);
    if (!(kullanilan >= 0) || Math.floor(kullanilan) !== kullanilan) return { hata: 'Kullanılan izin günü sıfır veya pozitif tam sayı olmalıdır.' };
    if (g.ucret !== null && g.ucret !== undefined && !isNaN(g.ucret) && !tutarGecerli(g.ucret)) return { hata: 'Lütfen ücreti geçerli bir tutar olarak giriniz veya boş bırakınız.' };
    var f = D.fark(giris, bitis), yillar = [], toplam = 0;
    for (var i = 1; i <= f.yil; i++) {
      var yildonumu = D.yilEkle(giris, i);
      var yas = dogum === null ? null : D.fark(dogum, yildonumu).yil;
      var gun = izinGunu(i, yas);
      yillar.push({ yil: i, tarih: yildonumu, gun: gun, yas: yas });
      toplam += gun;
    }
    var kalan = Math.max(0, toplam - kullanilan);
    var ucretli = (g.ucret === null || g.ucret === undefined || isNaN(g.ucret)) ? null : kalan * g.ucret / 30;
    return { sure: f, yillar: yillar, toplam: toplam, kullanilan: kullanilan, kalan: kalan, fazlaKullanim: kullanilan > toplam, ucret: ucretli };
  }

  return { ihbarHafta: ihbarHafta, ihbar: ihbar, fazlaCalisma: fazlaCalisma, izinGunu: izinGunu, yillikIzin: yillikIzin };
});
