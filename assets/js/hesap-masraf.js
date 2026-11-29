/* Baran Hukuk ve Danışmanlık — vekalet ücreti, arabuluculuk ücreti, dava ve ıslah harcı, icra masrafı, ecrimisil
   Saf hesap fonksiyonlarıdır; ekrana bir şey yazmaz. Tarifeler tarifeler.js dosyasından gelir. */
(function (kok, fabrika) {
  var tarih = (typeof module === 'object' && module.exports) ? require('./hesap-tarih.js') : kok.HesapTarih;
  var m = fabrika(tarih);
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.HesapMasraf = m;
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var EN_FAZLA = 1e12;
  function tutarGecerli(n) { return typeof n === 'number' && n > 0 && n <= EN_FAZLA; }
  function yuvarla(n) { return Math.round(n * 100) / 100; }

  // Kademeli (dilimli) hesap: dilimler [[tutar|null, oran%], ...]; sutun = oranın dizideki yeri
  function kademeli(miktar, dilimler, sutun) {
    var kalan = miktar, toplam = 0, satirlar = [];
    for (var i = 0; i < dilimler.length && kalan > 0; i++) {
      var dilim = dilimler[i][0] === null ? kalan : Math.min(kalan, dilimler[i][0]);
      var oran = dilimler[i][sutun || 1];
      toplam += dilim * oran / 100;
      satirlar.push({ tutar: dilim, oran: oran, ucret: dilim * oran / 100 });
      kalan -= dilim;
    }
    return { toplam: toplam, satirlar: satirlar };
  }

  /* 1. Vekalet ücreti (AAÜT)
     g = { tur: 'nispi'|'maktu'|'icra', mahkeme: anahtar (maktu tablosu), deger: TL } */
  function vekalet(g, T) {
    var A = T.aaut, mk = A.maktu[g.mahkeme];
    if (g.tur === 'maktu') {
      if (!mk) return { hata: 'Lütfen mahkeme veya iş türünü seçiniz.' };
      return { ucret: mk.deger, maktu: mk.deger, aciklama: mk.ad + ' için tarifedeki maktu ücret' };
    }
    if (!tutarGecerli(g.deger)) return { hata: 'Lütfen dava veya takip değerini rakamla giriniz.' };
    if (g.tur === 'icra') mk = A.maktu.icraTakip;
    if (!mk) return { hata: 'Lütfen mahkeme veya iş türünü seçiniz.' };
    var k = kademeli(g.deger, A.dilimler);
    var ucret = Math.max(k.toplam, mk.deger), sinir = false, maktuUygulandi = k.toplam < mk.deger;
    if (ucret > g.deger) { ucret = g.deger; sinir = true; } // asıl alacağı / dava değerini geçemez
    return { ucret: ucret, nispi: k.toplam, maktu: mk.deger, maktuUygulandi: maktuUygulandi, sinir: sinir, satirlar: k.satirlar };
  }

  /* 2. Arabuluculuk ücreti
     g = { sonuc: 'anlasma'|'anlasamama', tur: anahtar, miktar, arabulucu: 1|2, taraf: n, saat: n } */
  function arabuluculuk(g, T) {
    var A = T.arabuluculuk, tur = A.saatlik[g.tur];
    if (!tur) return { hata: 'Lütfen uyuşmazlık türünü seçiniz.' };
    var taraf = Number(g.taraf);
    if (!(taraf >= 2 && taraf <= 500) || Math.floor(taraf) !== taraf) return { hata: 'Taraf sayısı 2 ile 500 arasında bir tam sayı olmalıdır.' };
    if (g.sonuc === 'anlasma') {
      if (!tutarGecerli(g.miktar)) return { hata: 'Lütfen üzerinde anlaşılan miktarı rakamla giriniz.' };
      var k = kademeli(g.miktar, A.dilimler, g.arabulucu > 1 ? 2 : 1);
      var asgari = (g.tur === 'ticari' || g.tur === 'ortaklik') ? A.asgariTicariOrtaklik : A.asgariAnlasma;
      var ucret = Math.max(k.toplam, asgari);
      return { ucret: ucret, nispi: k.toplam, asgari: asgari, asgariUygulandi: k.toplam < asgari, tarafBasi: ucret / taraf, satirlar: k.satirlar };
    }
    var saat = Number(g.saat);
    if (!(saat >= 1 && saat <= 100)) return { hata: 'Görüşme süresi 1 ile 100 saat arasında olmalıdır.' };
    var kademe = taraf === 2 ? 0 : taraf <= 5 ? 1 : taraf <= 10 ? 2 : 3;
    var saatlik = taraf === 2 ? tur.ucret[0] * 2 : tur.ucret[kademe];
    var toplam = saatlik * Math.ceil(saat);
    return { ucret: toplam, saatlik: saatlik, saat: Math.ceil(saat), tarafBasi: toplam / taraf, ikiSaat: saatlik * 2 };
  }

  /* 3. Dava ve ıslah harcı
     g = { tur: 'nispi'|'maktu', mahkeme: 'sulh'|'asliye', deger, islah (artırılan miktar), vekil: bool } */
  function davaHarci(g, T) {
    var H = T.harclar;
    var basvurma = g.mahkeme === 'sulh' ? H.basvurmaSulh : H.basvurmaAsliye;
    var suret = g.vekil ? H.vekaletSuret : 0;
    if (g.tur === 'maktu') {
      return { basvurma: basvurma, pesin: H.maktuKarar, suret: suret, toplamPesin: yuvarla(basvurma + H.maktuKarar + suret), kararHarci: H.maktuKarar, kalan: 0 };
    }
    if (!tutarGecerli(g.deger)) return { hata: 'Lütfen dava değerini rakamla giriniz.' };
    var islah = g.islah;
    if (islah !== null && islah !== undefined && !isNaN(islah) && !tutarGecerli(islah)) return { hata: 'Lütfen ıslahla artırılan miktarı geçerli bir tutar olarak giriniz veya boş bırakınız.' };
    var karar = g.deger * H.nispiKarar, pesin = karar * H.pesinOran;
    var r = { basvurma: basvurma, pesin: yuvarla(pesin), suret: suret, toplamPesin: yuvarla(basvurma + pesin + suret),
      kararHarci: yuvarla(karar), kalan: yuvarla(karar - pesin) };
    if (islah > 0) { r.islahHarci = yuvarla(islah * H.nispiKarar * H.pesinOran); r.islahToplamKarar = yuvarla((g.deger + islah) * H.nispiKarar); }
    return r;
  }

  /* 4. İcra masrafı (ilamsız / ilamlı takip)
     g = { alacak, vekil: bool } */
  function icraMasrafi(g, T) {
    var H = T.harclar;
    if (!tutarGecerli(g.alacak)) return { hata: 'Lütfen takip edilecek alacak tutarını rakamla giriniz.' };
    var pesin = g.alacak * H.icraPesin, suret = g.vekil ? H.vekaletSuret : 0;
    var senaryo = function (oran) { var t = g.alacak * oran; return { tahsil: yuvarla(t), kalan: yuvarla(Math.max(0, t - pesin)) }; };
    return {
      basvurma: H.icraBasvurma, pesin: yuvarla(pesin), suret: suret, toplamPesin: yuvarla(H.icraBasvurma + pesin + suret),
      hacizOncesi: senaryo(H.tahsil.hacizOncesi), hacizSonrasi: senaryo(H.tahsil.hacizSonrasi), satis: senaryo(H.tahsil.satis),
      cezaevi: yuvarla(g.alacak * H.cezaevi)
    };
  }

  /* 5. Ecrimisil (basit): aylık emsal kira × süre; ay içindeki artan günler 30 gün üzerinden oranlanır
     g = { aylik, bas, bit, faizBitis (isteğe bağlı) } — yasal faiz, toplam üzerinden bitiş tarihinden itibaren */
  function ecrimisil(g, T, faizFn) {
    if (!tutarGecerli(g.aylik)) return { hata: 'Lütfen aylık emsal kira bedelini rakamla giriniz.' };
    var bas = D.gunNo(g.bas), bit = D.gunNo(g.bit);
    if (bas === null || bit === null) return { hata: 'Lütfen geçerli başlangıç ve bitiş tarihleri giriniz.' };
    if (bit <= bas) return { hata: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır.' };
    var f = D.fark(bas, bit), ay = f.yil * 12 + f.ay;
    var toplam = g.aylik * (ay + f.gun / 30);
    var uyarilar = [];
    if (f.yil >= 5 && (f.ay || f.gun || f.yil > 5)) uyarilar.push('Uygulamada ecrimisil, dava tarihinden geriye doğru beş yıllık dönem için istenebilmektedir; girilen süre beş yılı aşıyor.');
    var r = { sure: f, ay: ay, toplam: yuvarla(toplam), uyarilar: uyarilar };
    if (g.faizBitis) {
      var fz = faizFn({ tutar: toplam, oran: null, bas: g.bit, bit: g.faizBitis }, T);
      if (fz.hata) return { hata: 'Faiz: ' + fz.hata };
      r.faiz = yuvarla(fz.faiz); r.faizDilimler = fz.dilimler; r.genelToplam = yuvarla(toplam + fz.faiz);
    }
    return r;
  }

  return { kademeli: kademeli, vekalet: vekalet, arabuluculuk: arabuluculuk, davaHarci: davaHarci, icraMasrafi: icraMasrafi, ecrimisil: ecrimisil };
});
