/* Baran Hukuk ve Danışmanlık — infaz (yatar) hesabı
   TASLAK — AVUKAT ONAYI BEKLİYOR. Kurallar infaz-kurallar.js dosyasından okunur.
   Bağlayıcı olan, Cumhuriyet başsavcılığınca düzenlenen müddetnamedir. */
(function (kok, fabrika) {
  var tarih = (typeof module === 'object' && module.exports) ? require('./hesap-tarih.js') : kok.HesapTarih;
  var m = fabrika(tarih);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.HesapInfaz = m;
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';

  function tamSayi(x) { var n = Number(x || 0); return (n >= 0 && Math.floor(n) === n) ? n : NaN; }

  /* g = { sucTuru, sucTarihi, dogumTarihi, cezaTuru: 'sureli'|'muebbet'|'agirMuebbet',
           yil, ay, gun, girisTarihi, mahsupYil, mahsupAy, mahsupGun,
           mukerrir: bool, mukerrir2: bool, kadin06: bool, yas70: bool, agirHasta: bool } */
  function hesapla(g, K) {
    var kat = null;
    K.kategoriler.forEach(function (k) { if (k.anahtar === g.sucTuru) kat = k; });
    if (!kat) return { hata: 'Lütfen suç türünü seçiniz.' };
    var suc = D.gunNo(g.sucTarihi), dogum = D.gunNo(g.dogumTarihi), giris = D.gunNo(g.girisTarihi);
    if (dogum === null) return { hata: 'Lütfen geçerli bir doğum tarihi giriniz.' };
    if (suc === null) return { hata: 'Lütfen geçerli bir suç tarihi giriniz.' };
    if (giris === null) return { hata: 'Lütfen geçerli bir cezaevine giriş tarihi giriniz.' };
    if (suc <= dogum) return { hata: 'Suç tarihi doğum tarihinden sonra olmalıdır.' };
    if (giris < suc) return { hata: 'Cezaevine giriş tarihi suç tarihinden önce olamaz.' };
    var yasSuc = D.fark(dogum, suc).yil;
    if (yasSuc < K.cezaiSorumlulukYasi) return { hata: 'Suç tarihinde ' + K.cezaiSorumlulukYasi + ' yaşından küçük olanların ceza sorumluluğu yoktur (TCK m.31).' };

    var G = K.gunCevirme, cezaTuru = g.cezaTuru || 'sureli';
    var yil = tamSayi(g.yil), ay = tamSayi(g.ay), gun = tamSayi(g.gun);
    var mY = tamSayi(g.mahsupYil), mA = tamSayi(g.mahsupAy), mG = tamSayi(g.mahsupGun);
    if ([yil, ay, gun, mY, mA, mG].some(isNaN)) return { hata: 'Ceza ve mahsup süreleri sıfır veya pozitif tam sayı olmalıdır.' };
    if (ay > 11 || mA > 11) return { hata: 'Ay alanına en fazla 11 yazılabilir; 12 ay ve üzeri için yıl alanını kullanınız.' };
    if (gun > 29 || mG > 29) return { hata: 'Gün alanına en fazla 29 yazılabilir; 30 gün ve üzeri için ay alanını kullanınız.' };

    var tekerrur = g.mukerrir2 ? 2 : (g.mukerrir ? 1 : 0);
    var kural = tekerrur ? kat.mukerrir : kat;
    var ozelGrup = !!(g.kadin06 || g.yas70 || g.agirHasta);
    var uyarilar = [], dayanak = [kat.madde];
    var cezaGun, ksGun;

    if (cezaTuru === 'sureli') {
      cezaGun = yil * G.yil + ay * G.ay + gun;
      if (cezaGun <= 0) return { hata: 'Lütfen hapis cezasının süresini giriniz.' };
      if (yil > 60) return { hata: 'Süreli hapis cezası için girilen süre çok yüksek; lütfen kontrol ediniz.' };
    } else if (cezaTuru === 'muebbet' || cezaTuru === 'agirMuebbet') {
      cezaGun = null;
    } else return { hata: 'Lütfen ceza türünü seçiniz.' };

    var mahsup = mY * G.yil + mA * G.ay + mG;
    if (cezaGun !== null && mahsup > cezaGun) return { hata: 'Mahsup süresi cezanın kendisinden uzun olamaz.' };

    // İkinci kez tekerrür: koşullu salıverilme yok
    if (tekerrur === 2 && K.ikinciKezMukerrir.kosulluYok) {
      dayanak.push(K.ikinciKezMukerrir.madde);
      if (cezaGun === null) return { hata: 'İkinci kez tekerrür ve müebbet hapis birlikte bu araçla hesaplanamaz.' };
      var bitis = giris + (cezaGun - mahsup);
      return {
        kosulluYok: true, cezaGun: cezaGun, mahsup: mahsup, giris: giris, bitis: bitis,
        kurumda: D.fark(giris, bitis), dayanak: dayanak,
        uyarilar: ['İkinci kez tekerrür halinde koşullu salıverilme ve denetimli serbestlik uygulanmaz; cezanın tamamı infaz edilir.'],
        cizelge: [{ tarih: giris, ad: 'Cezaevine giriş' }, { tarih: bitis, ad: 'Cezanın bitişi' }]
      };
    }

    if (cezaGun === null) {
      var y = cezaTuru === 'agirMuebbet' ? kural.agirMuebbet : kural.muebbet;
      ksGun = y * G.yil;
    } else {
      ksGun = Math.ceil(cezaGun * kural.oran[0] / kural.oran[1]);
    }
    if (tekerrur) dayanak.push(kat.mukerrir.madde);

    // Kurumda gerçekten geçmesi gereken gün: mahsup düşülür; 18 yaşından önce geçen günler katsayıyla sayılır
    var gerekli = Math.max(0, ksGun - mahsup);
    var on8 = D.yilEkle(dogum, K.cocukGunKatsayisi.yasSiniri);
    var cocukGun = Math.max(0, on8 - giris), k = K.cocukGunKatsayisi.katsayi, gercek;
    if (cocukGun > 0) {
      dayanak.push(K.cocukGunKatsayisi.madde);
      gercek = gerekli <= cocukGun * k ? Math.ceil(gerekli / k) : cocukGun + (gerekli - cocukGun * k);
      uyarilar.push('Hükümlünün 18 yaşını doldurana kadar kurumda geçirdiği her gün ' + k + ' gün sayılmıştır.');
    } else gercek = gerekli;
    var ks = giris + gercek;

    // Denetimli serbestlik
    var ds = null, dsYil = null, DS = K.denetimliSerbestlik, GD = K.geciciDenetim;
    if (DS.uygulanmaz.indexOf(kat.anahtar) < 0) {
      dsYil = ozelGrup ? DS.ozelGrup : DS.genel;
      dayanak.push(ozelGrup ? DS.ozelGrupMadde : DS.madde);
      if (suc < D.gunNo(GD.sucTarihiOnce) && GD.haric.indexOf(kat.anahtar) < 0) {
        dsYil = ozelGrup ? GD.ozelGrup : GD.genel;
        dayanak.push(GD.madde);
      }
      ds = Math.max(giris, D.yilEkle(ks, -dsYil));
    } else {
      uyarilar.push('Bu suç türünde denetimli serbestlik tedbiri uygulanmaz (' + DS.uygulanmazMadde + ').');
    }

    // Açık cezaevine geçiş
    var A = K.acikCezaevi, acikYil = A[kat.anahtar] || A.genel;
    var acik = Math.max(giris, D.yilEkle(ks, -acikYil));
    dayanak.push(A.madde);
    uyarilar.push(A.not);

    var cikis = ds !== null ? ds : ks;
    var cizelge = [{ tarih: giris, ad: 'Cezaevine giriş' }, { tarih: acik, ad: 'Açık cezaevine geçiş (en erken)' }];
    if (ds !== null) cizelge.push({ tarih: ds, ad: 'Denetimli serbestliğe ayrılma' });
    cizelge.push({ tarih: ks, ad: 'Koşullu salıverilme' });
    if (cezaGun !== null) cizelge.push({ tarih: giris + cezaGun - mahsup, ad: 'Cezanın tamamının bitişi' });
    cizelge.sort(function (a, b) { return a.tarih - b.tarih; });

    return {
      kosulluYok: false, kategori: kat.ad, cezaGun: cezaGun, ksGun: ksGun, mahsup: mahsup, oran: cezaGun === null ? null : kural.oran,
      giris: giris, ks: ks, ds: ds, dsYil: dsYil, acik: acik, acikYil: acikYil,
      kurumda: D.fark(giris, cikis), yasSuc: yasSuc, cizelge: cizelge, dayanak: dayanak, uyarilar: uyarilar
    };
  }

  return { hesapla: hesapla };
});
