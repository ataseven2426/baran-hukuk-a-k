/* Baran Hukuk ve Danışmanlık — tarih yardımcıları ve hukuki süre hesabı
   Tarihler yalnızca 'YYYY-AA-GG' metni ve UTC gün numarasıyla işlenir; saat dilimi kayması olmaz.
   Tarayıcıda window.HesapTarih, Node'da require ile kullanılır. */
(function (kok, fabrika) {
  var m = fabrika();
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.HesapTarih = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var GUN_MS = 864e5;
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  // 'YYYY-AA-GG' → gün numarası (1970-01-01 = 0). Geçersiz veya var olmayan tarihte null.
  function gunNo(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    var y = +iso.slice(0, 4), a = +iso.slice(5, 7), g = +iso.slice(8, 10);
    if (y < 1900 || y > 2200 || a < 1 || a > 12 || g < 1) return null;
    var ms = Date.UTC(y, a - 1, g), d = new Date(ms);
    if (d.getUTCMonth() !== a - 1 || d.getUTCDate() !== g) return null; // 31 Şubat gibi
    return Math.round(ms / GUN_MS);
  }
  function iso(n) { return new Date(n * GUN_MS).toISOString().slice(0, 10); }
  function parca(n) { var d = new Date(n * GUN_MS); return { y: d.getUTCFullYear(), a: d.getUTCMonth() + 1, g: d.getUTCDate(), hg: d.getUTCDay() }; }
  function yaz(n) { var p = parca(n); return p.g + ' ' + AYLAR[p.a - 1] + ' ' + p.y + ', ' + GUNLER[p.hg]; }
  function yazKisa(n) { var p = parca(n); return p.g + ' ' + AYLAR[p.a - 1] + ' ' + p.y; }

  // Ay ekleme: hedef ayda aynı gün yoksa ayın son günü alınır (31 Ocak + 1 ay = 28/29 Şubat)
  function ayEkle(n, ay) {
    var p = parca(n);
    var hedef = (p.a - 1) + ay, y = p.y + Math.floor(hedef / 12), a = ((hedef % 12) + 12) % 12;
    var sonGun = new Date(Date.UTC(y, a + 1, 0)).getUTCDate();
    return Math.round(Date.UTC(y, a, Math.min(p.g, sonGun)) / GUN_MS);
  }
  function yilEkle(n, yil) { return ayEkle(n, yil * 12); }

  // İki tarih arasını takvime göre yıl / ay / gün olarak verir (bas <= bit)
  function fark(bas, bit) {
    var a = parca(bas), b = parca(bit);
    var yil = b.y - a.y, ay = b.a - a.a, gun = b.g - a.g;
    if (gun < 0) { ay--; gun += new Date(Date.UTC(b.y, b.a - 1, 0)).getUTCDate(); }
    if (ay < 0) { yil--; ay += 12; }
    return { yil: yil, ay: ay, gun: gun, toplamGun: bit - bas };
  }
  function farkYaz(f) {
    var p = [];
    if (f.yil) p.push(f.yil + ' yıl'); if (f.ay) p.push(f.ay + ' ay'); if (f.gun || !p.length) p.push(f.gun + ' gün');
    return p.join(' ');
  }

  // Bir günün tatil durumu: { tam: bool, yarim: bool, ad: '' }
  function tatil(n, T) {
    var p = parca(n), sonuc = { tam: false, yarim: false, ad: '', haftaSonu: false };
    if (p.hg === 0 || p.hg === 6) { sonuc.tam = true; sonuc.haftaSonu = true; sonuc.ad = GUNLER[p.hg]; }
    T.sabitTatiller.forEach(function (t) { if (t.ay === p.a && t.gun === p.g) { sonuc.tam = true; sonuc.ad = t.ad; } });
    T.sabitYarimGunler.forEach(function (t) { if (t.ay === p.a && t.gun === p.g && !sonuc.tam) { sonuc.yarim = true; sonuc.ad = t.ad; } });
    var dini = T.diniBayramlar[p.y] || [];
    var s = iso(n);
    dini.forEach(function (b) {
      if (b.gunler.indexOf(s) > -1) { sonuc.tam = true; sonuc.ad = b.ad; }
      else if (b.arife === s && !sonuc.tam) { sonuc.yarim = true; sonuc.ad = b.ad + ' arifesi (öğleden sonra)'; }
    });
    return sonuc;
  }
  function adliTatilde(n, T) {
    var p = parca(n), at = T.adliTatil;
    var bas = gunNo(p.y + '-' + pad(at.baslangic.ay) + '-' + pad(at.baslangic.gun));
    var bit = gunNo(p.y + '-' + pad(at.bitis.ay) + '-' + pad(at.bitis.gun));
    return n >= bas && n <= bit ? bit : null; // tatil içindeyse tatilin son gününü döndürür
  }
  function pad(x) { return (x < 10 ? '0' : '') + x; }

  /* Hukuki süre hesabı
     g = { baslangic: 'YYYY-AA-GG', sayi: n, birim: 'gun'|'hafta'|'ay'|'yil',
           usul: 'hukuk'|'idari'|'ceza'|'yok', eTebligat: bool }
     Kurallar: gün olarak belirlenen sürede başlangıç günü sayılmaz (HMK m.92);
     ay ve yılda karşılık gelen gün, yoksa ayın son günü; son gün tatilse izleyen ilk iş günü (HMK m.93);
     adli tatile rastlayan süre tatil bitiminden itibaren uzar (HMK m.104 vb.). */
  function sureHesapla(g, T) {
    var bas = gunNo(g.baslangic);
    if (bas === null) return { hata: 'Lütfen geçerli bir başlangıç tarihi giriniz.' };
    var n = Number(g.sayi);
    if (!(n >= 1 && n <= 3650) || Math.floor(n) !== n) return { hata: 'Süre 1 ile 3650 arasında bir tam sayı olmalıdır.' };
    if (['gun', 'hafta', 'ay', 'yil'].indexOf(g.birim) < 0) return { hata: 'Lütfen süre birimini seçiniz.' };
    var adimlar = [], uyarilar = [];
    var teblig = bas;
    if (g.eTebligat) {
      teblig = bas + T.eTebligat.gun;
      adimlar.push({ ad: 'E-tebligatın adrese ulaştığı gün', tarih: bas });
      adimlar.push({ ad: 'Tebliğ edilmiş sayıldığı gün (' + T.eTebligat.gun + '. günün sonu)', tarih: teblig });
    } else {
      adimlar.push({ ad: 'Tebliğ / başlangıç günü', tarih: bas });
    }
    var son;
    if (g.birim === 'gun') son = teblig + n;
    else if (g.birim === 'hafta') son = teblig + 7 * n;
    else if (g.birim === 'ay') son = ayEkle(teblig, n);
    else son = yilEkle(teblig, n);
    var ham = son;
    adimlar.push({ ad: 'Sürenin hesaplanan son günü', tarih: ham });

    if (g.usul && g.usul !== 'yok') {
      var tatilSonu = adliTatilde(son, T);
      if (tatilSonu !== null) {
        var u = T.adliTatil.uzatma[g.usul];
        son = tatilSonu + u.gun;
        adimlar.push({ ad: 'Adli tatile rastladığı için ' + u.gun + ' gün uzadı (' + u.kaynak + ')', tarih: son });
      }
    }
    var kaydi = false, ilk = son;
    for (var i = 0; i < 30; i++) {
      var t = tatil(son, T);
      if (!t.tam) break;
      if (!kaydi) adimlar.push({ ad: 'Son gün tatile rastladı: ' + t.ad, tarih: son });
      kaydi = true; son++;
    }
    if (kaydi) adimlar.push({ ad: 'Tatili izleyen ilk iş günü (HMK m.93)', tarih: son });
    var ty = tatil(son, T);
    if (ty.yarim) uyarilar.push('Son gün yarım gün tatildir (' + ty.ad + '). İşlemi öğleden önce yapmanız önerilir; bu durumu avukatınıza teyit ettiriniz.');
    var yillar = [];
    for (var yy = parca(bas).y; yy <= parca(son).y; yy++) yillar.push(yy);
    yillar.forEach(function (y) {
      if (!T.diniBayramlar[y]) uyarilar.push(y + ' yılının dini bayram tarihleri tabloda yok; bayram günleri hesaba katılmadı.');
    });
    return { teblig: teblig, hamSonGun: ham, sonGun: son, ilkUzama: ilk, adimlar: adimlar, uyarilar: uyarilar };
  }

  return { gunNo: gunNo, iso: iso, parca: parca, yaz: yaz, yazKisa: yazKisa, ayEkle: ayEkle, yilEkle: yilEkle,
    fark: fark, farkYaz: farkYaz, tatil: tatil, adliTatilde: adliTatilde, sureHesapla: sureHesapla };
});
