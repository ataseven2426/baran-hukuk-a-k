/* Baran Hukuk ve Danışmanlık — hesaplama araçlarının ekran bağlantıları
   Hesaplar hesap-genel.js, hesap-tarih.js ve hesap-infaz.js içindedir; rakamlar tarifeler.js'tedir.
   Tüm hesaplar tarayıcıda yapılır; hiçbir veri gönderilmez veya saklanmaz. */
(function () {
  'use strict';
  var D = window.HesapTarih, H = window.HesapGenel, I = window.HesapInfaz;
  var T = window.TARIFELER, K = window.INFAZ_KURALLARI;
  var $ = function (id) { return document.getElementById(id); };
  // JavaScript çalışıyor: "JavaScript açık olmalı" uyarısını gizle (main.js'ten bağımsız)
  document.querySelectorAll('.noscript-uyari').forEach(function (u) { u.hidden = true; });

  // ---- Okuma ----
  // "15.000", "15.000,50", "15000.5", "35,5" gibi girişleri sayıya çevirir; boşsa NaN
  function sayiOku(id) {
    var el = $(id); if (!el) return NaN;
    var v = (el.value || '').replace(/\s/g, '').replace(/TL|%/gi, '');
    if (v === '') return NaN;
    if (v.indexOf(',') > -1) v = v.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
    return /^-?\d*\.?\d+$/.test(v) ? parseFloat(v) : NaN;
  }
  function tamOku(id) { var el = $(id); if (!el || el.value === '') return 0; var n = Number(el.value); return n; }
  function deger(id) { var el = $(id); return el ? el.value : ''; }
  function isaretli(id) { var el = $(id); return !!(el && el.checked); }

  // ---- Yazma ----
  function tl(n) { return n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL'; }
  function yuzde(n) { return '%' + n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }); }
  function kesirYaz(k) { return (k.p === k.q ? 'Tamamı' : k.p + '/' + k.q) + ' (' + yuzde(k.p / k.q * 100) + ')'; }
  function el(etiket, sinif, metin) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin !== undefined) e.textContent = metin; return e; }

  // Sonuç kutusu: satırlar [[etiket, değer, vurgu?]] veya not için [metin]; ekler: ek DOM düğümleri
  function goster(kutuId, satirlar, ekler) {
    var kutu = $(kutuId); kutu.textContent = '';
    var tablo = el('table');
    satirlar.forEach(function (s) {
      var tr = el('tr');
      if (s.length === 1) { var td = el('td', 'not', s[0]); td.colSpan = 2; tr.appendChild(td); }
      else {
        var th = el('th', '', s[0]); th.scope = 'row';
        tr.appendChild(th); tr.appendChild(el('td', '', s[1]));
        if (s[2]) tr.className = 'vurgu';
      }
      tablo.appendChild(tr);
    });
    kutu.appendChild(tablo);
    (ekler || []).forEach(function (e) { kutu.appendChild(e); });
    kutu.hidden = false;
  }
  function hata(kutuId, mesaj) {
    var kutu = $(kutuId); kutu.textContent = '';
    kutu.appendChild(el('p', 'hata', mesaj)); kutu.hidden = false;
  }
  function liste(baslik, maddeler) {
    var d = el('div', 'sonuc-ek'); d.appendChild(el('p', 'sonuc-ek-baslik', baslik));
    var ul = el('ul'); maddeler.forEach(function (m) { ul.appendChild(el('li', '', m)); }); d.appendChild(ul);
    return d;
  }
  function baglan(formId, fn) {
    var f = $(formId); if (!f) return;
    f.addEventListener('submit', function (e) { e.preventDefault(); fn(); });
  }
  var bugun = (function () { var d = new Date(); return D ? D.gunNo(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2)) : 0; })();

  // 1. Miras payı
  baglan('miras', function () {
    var tereke = sayiOku('m-tereke');
    if (!isNaN(tereke) && !(tereke > 0 && tereke <= 1e12)) return hata('miras-sonuc', 'Lütfen tereke değerini geçerli bir tutar olarak giriniz veya boş bırakınız.');
    var c = tamOku('m-cocuk'), kr = tamOku('m-kardes');
    if (!(c >= 0 && Math.floor(c) === c) || !(kr >= 0 && Math.floor(kr) === kr)) return hata('miras-sonuc', 'Çocuk ve kardeş sayısı sıfır veya pozitif tam sayı olmalıdır.');
    var r = H.miras({ es: deger('m-es') === '1', cocuk: c, anne: deger('m-anne') === '1', baba: deger('m-baba') === '1', kardes: kr });
    if (r.hata) return hata('miras-sonuc', r.hata);
    var tutar = function (k) { return isNaN(tereke) ? '' : ' · ' + tl(tereke * k.p / k.q); };
    var s = [];
    if (r.esPay) s.push(['Eş — yasal pay', kesirYaz(r.esPay) + tutar(r.esPay), true], ['Eş — saklı pay', kesirYaz(r.esSakli) + tutar(r.esSakli)]);
    r.paylar.forEach(function (p) {
      s.push([p.ad + ' — yasal pay', kesirYaz(p.pay) + tutar(p.pay), true]);
      s.push([p.ad + ' — saklı pay', p.sakli.p ? kesirYaz(p.sakli) + tutar(p.sakli) : 'Yok (kardeşlerin saklı payı yoktur)']);
    });
    if (r.esPay || r.paylar.length) s.push(['Serbestçe tasarruf edilebilecek kısım (tasarruf nisabı)', kesirYaz(r.nisap) + tutar(r.nisap)]);
    var kaz = sayiOku('m-kazandirma');
    if (!isNaN(kaz)) {
      var t = H.tenkis(r, { tereke: tereke, kazandirma: kaz });
      if (t.hata) return hata('miras-sonuc', t.hata);
      s.push(['Vasiyet / bağış tutarı', tl(kaz)], ['Tenkis edilebilecek kısım (yaklaşık)', t.tenkis > 0 ? tl(t.tenkis) : 'Yok — kazandırma tasarruf nisabı içinde', true]);
    }
    r.notlar.forEach(function (n) { s.push([n]); });
    goster('miras-sonuc', s);
  });

  // 2-3. Kira ve nafaka artışı
  function artisBagla(formId, tutarId, oranId, kutu, adlar) {
    baglan(formId, function () {
      var t = sayiOku(tutarId), o = sayiOku(oranId), r = H.artis(t, o);
      if (r.hata) return hata(kutu, r.hata);
      var s = [[adlar[0], tl(t)], ['Uygulanan oran', yuzde(o)], [adlar[1], tl(r.artis)], [adlar[2], tl(r.yeni), true]];
      if (formId === 'kira') s.push(['Yıllık toplam (yeni kira ile)', tl(r.yeni * 12)]);
      goster(kutu, s);
    });
  }
  artisBagla('kira', 'k-kira', 'k-oran', 'kira-sonuc', ['Mevcut kira', 'Aylık artış (en fazla)', 'Yeni aylık kira (en fazla)']);
  artisBagla('nafaka', 'n-tutar', 'n-oran', 'nafaka-sonuc', ['Mevcut nafaka', 'Aylık artış', 'Yeni aylık nafaka']);

  // 4. Yasal faiz
  baglan('faiz', function () {
    var oran = sayiOku('f-oran');
    var r = H.faiz({ tutar: sayiOku('f-tutar'), oran: isNaN(oran) ? null : oran, bas: deger('f-bas'), bit: deger('f-bit') }, T);
    if (r.hata) return hata('faiz-sonuc', r.hata);
    var s = [['Süre', r.gun.toLocaleString('tr-TR') + ' gün']];
    r.dilimler.forEach(function (d) {
      s.push([D.yazKisa(d.bas) + ' – ' + D.yazKisa(d.bit) + ' (' + d.gun + ' gün, ' + yuzde(d.oran) + ')', tl(d.faiz)]);
    });
    s.push(['İşlemiş faiz', tl(r.faiz), true], ['Ana para + faiz', tl(r.toplam)]);
    goster('faiz-sonuc', s);
  });

  // 5. Tapu harcı
  baglan('tapu', function () {
    var r = H.tapu(sayiOku('t-bedel'), T, bugun);
    if (r.hata) return hata('tapu-sonuc', r.hata);
    var b = 'binde ' + (r.oran * 1000).toLocaleString('tr-TR');
    goster('tapu-sonuc', [['Satış bedeli', tl(r.alici / r.oran)], ['Alıcının ödeyeceği harç (' + b + ')', tl(r.alici)],
      ['Satıcının ödeyeceği harç (' + b + ')', tl(r.satici)], ['Toplam tapu harcı', tl(r.toplam), true]]);
  });

  // 6. Kıdem tazminatı
  baglan('kidem', function () {
    var tavan = sayiOku('kd-tavan');
    var r = H.kidem({ giris: deger('kd-giris'), cikis: deger('kd-cikis'), ucret: sayiOku('kd-ucret'), tavan: isNaN(tavan) ? null : tavan }, T);
    if (r.hata) return hata('kidem-sonuc', r.hata);
    var sure = D.farkYaz(r.sure);
    if (r.hakYok) return goster('kidem-sonuc', [['Çalışma süresi', sure], ['Kıdem tazminatı', 'Hak kazanılmadı (bir yıldan az çalışma)', true]]);
    if (r.tavanGerekli) return hata('kidem-sonuc', 'Çıkış tarihindeki kıdem tazminatı tavanı tablomuzda henüz doğrulanmadı. Lütfen güncel tavanı resmî kaynaktan kontrol ederek "Kıdem tazminatı tavanı" alanına giriniz.');
    goster('kidem-sonuc', [
      ['Çalışma süresi', sure + ' (' + r.sure.toplamGun.toLocaleString('tr-TR') + ' gün)'],
      ['Uygulanan tavan', tl(r.tavan)],
      ['Hesaba esas ücret', tl(r.esas) + (r.tavanUygulandi ? ' (tavan uygulandı)' : '')],
      ['Brüt kıdem tazminatı', tl(r.brut)],
      ['Damga vergisi (binde ' + (r.damgaOrani * 1000).toLocaleString('tr-TR') + ')', '− ' + tl(r.damga)],
      ['Net kıdem tazminatı (yaklaşık)', tl(r.net), true],
      ['Tavan kaynağı: ' + r.tavanKaynak]
    ]);
  });

  // 6b. İhbar tazminatı
  baglan('ihbar', function () {
    var gv = sayiOku('ih-gv');
    var r = window.HesapIs.ihbar({ giris: deger('ih-giris'), cikis: deger('ih-cikis'), ucret: sayiOku('ih-ucret'), gelirVergisi: isNaN(gv) ? null : gv }, T);
    if (r.hata) return hata('ihbar-sonuc', r.hata);
    var s = [['Çalışma süresi', D.farkYaz(r.sure)], ['İhbar süresi', r.hafta + ' hafta (' + r.gun + ' gün)'], ['Günlük brüt ücret', tl(r.gunluk)],
      ['Brüt ihbar tazminatı', tl(r.brut), true], ['Damga vergisi (binde 7,59)', '− ' + tl(r.damga)]];
    if (r.gelirVergisi !== null) s.push(['Gelir vergisi (' + yuzde(gv) + ')', '− ' + tl(r.gelirVergisi)], ['Net ihbar tazminatı (yaklaşık)', tl(r.net), true]);
    else s.push(['Gelir vergisi oranı girilmediği için net tutar hesaplanmadı.']);
    goster('ihbar-sonuc', s);
  });

  // 6c. Fazla çalışma ücreti
  baglan('fazla', function () {
    var r = window.HesapIs.fazlaCalisma({ ucret: sayiOku('fc-ucret'), saat: tamOku('fc-saat'), fazlaSure: tamOku('fc-sure') });
    if (r.hata) return hata('fazla-sonuc', r.hata);
    goster('fazla-sonuc', [['Saat ücreti (aylık brüt / 225)', tl(r.saatUcret)], ['Fazla çalışma ücreti (%50 zamlı)', tl(r.fazla)],
      ['Fazla sürelerle çalışma ücreti (%25 zamlı)', tl(r.fazlaSureUcret)], ['Toplam (brüt)', tl(r.toplam), true]],
      r.uyarilar.length ? [liste('Dikkat', r.uyarilar)] : []);
  });

  // 6d. Yıllık izin
  baglan('izin', function () {
    var u = sayiOku('iz-ucret');
    var r = window.HesapIs.yillikIzin({ giris: deger('iz-giris'), bitis: deger('iz-bitis'), dogum: deger('iz-dogum'), kullanilan: tamOku('iz-kullanilan'), ucret: isNaN(u) ? null : u });
    if (r.hata) return hata('izin-sonuc', r.hata);
    var s = [['Kıdem', D.farkYaz(r.sure)]];
    if (!r.yillar.length) s.push(['Yıllık izin hakkı', 'Henüz doğmadı (bir yıldan az çalışma)', true]);
    r.yillar.forEach(function (y) { s.push([y.yil + '. hizmet yılı (' + D.yazKisa(y.tarih) + ')' + (y.yas !== null ? ', ' + y.yas + ' yaş' : ''), y.gun + ' gün']); });
    if (r.yillar.length) {
      s.push(['Toplam izin hakkı', r.toplam + ' gün', true], ['Kullanılan izin', r.kullanilan + ' gün'], ['Kullanılmayan izin', r.kalan + ' gün', true]);
      if (r.ucret !== null) s.push(['Kullanılmayan izin ücreti (brüt)', tl(r.ucret), true]);
      if (r.fazlaKullanim) s.push(['Kullanılan izin, hak edilen izinden fazla görünüyor; lütfen bilgileri kontrol ediniz.']);
    }
    goster('izin-sonuc', s);
  });

  // ---- B grubu: tarifeye bağlı araçlar ----
  var MS = window.HesapMasraf;
  var dilimSatirlari = function (satirlar) {
    return satirlar.map(function (d) { return [tl(d.tutar) + ' × ' + yuzde(d.oran), tl(d.ucret)]; });
  };
  // Mahkeme listelerini tarifeden doldur
  var vkMahkeme = $('vk-mahkeme');
  if (vkMahkeme && T) {
    Object.keys(T.aaut.maktu).forEach(function (k) { var o = el('option', '', T.aaut.maktu[k].ad + ' — ' + tl(T.aaut.maktu[k].deger)); o.value = k; vkMahkeme.appendChild(o); });
    vkMahkeme.value = 'asliye';
    var vkTur = $('vk-tur'), vkDeger = $('vk-deger-alan'), vkMahAlan = $('vk-mahkeme-alan');
    var vkGuncelle = function () { vkDeger.hidden = vkTur.value === 'maktu'; vkMahAlan.hidden = vkTur.value === 'icra'; };
    vkTur.addEventListener('change', vkGuncelle); vkGuncelle();
  }
  baglan('vekalet', function () {
    var r = MS.vekalet({ tur: deger('vk-tur'), mahkeme: deger('vk-mahkeme'), deger: sayiOku('vk-deger') }, T);
    if (r.hata) return hata('vekalet-sonuc', r.hata);
    if (deger('vk-tur') === 'maktu') return goster('vekalet-sonuc', [['Hesap', r.aciklama], ['Asgari vekalet ücreti', tl(r.ucret), true]]);
    var s = dilimSatirlari(r.satirlar);
    s.push(['Nispi ücret toplamı', tl(r.nispi)], ['Maktu ücret (alt sınır)', tl(r.maktu)]);
    s.push(['Asgari vekalet ücreti', tl(r.ucret), true]);
    if (r.maktuUygulandi && !r.sinir) s.push(['Nispi ücret maktu ücretin altında kaldığı için maktu ücret uygulandı.']);
    if (r.sinir) s.push(['Ücret, dava veya takip değerini geçemeyeceği için bu değerle sınırlandı.']);
    goster('vekalet-sonuc', s);
  });

  var abSonuc = $('ab-sonuc-tur');
  if (abSonuc) {
    var abGuncelle = function () { var a = abSonuc.value === 'anlasma'; $('ab-anlasma-alan').hidden = !a; $('ab-saat-alan').hidden = a; };
    abSonuc.addEventListener('change', abGuncelle); abGuncelle();
  }
  baglan('arabuluculuk', function () {
    var r = MS.arabuluculuk({ sonuc: deger('ab-sonuc-tur'), tur: deger('ab-tur'), miktar: sayiOku('ab-miktar'), arabulucu: Number(deger('ab-arabulucu')), taraf: tamOku('ab-taraf'), saat: tamOku('ab-saat') }, T);
    if (r.hata) return hata('arabuluculuk-sonuc', r.hata);
    var s;
    if (deger('ab-sonuc-tur') === 'anlasma') {
      s = dilimSatirlari(r.satirlar);
      s.push(['Nispi ücret', tl(r.nispi)], ['Tarifedeki asgari ücret', tl(r.asgari)], ['Arabuluculuk ücreti', tl(r.ucret), true], ['Taraf başına (eşit ödenirse)', tl(r.tarafBasi)]);
      if (r.asgariUygulandi) s.push(['Nispi ücret asgari tutarın altında kaldığı için asgari ücret uygulandı.']);
    } else {
      s = [['Bir saatlik ücret (taraf sayısına göre)', tl(r.saatlik)], ['Süre', r.saat + ' saat'], ['Arabuluculuk ücreti', tl(r.ucret), true], ['Taraf başına (eşit ödenirse)', tl(r.tarafBasi)],
        ['Dava şartı arabuluculukta anlaşamama halinde iki saatlik ücret (' + tl(r.ikiSaat) + ') Adalet Bakanlığı bütçesinden ödenir; sonradan yargılama giderine eklenir.']];
    }
    goster('arabuluculuk-sonuc', s);
  });

  var dhTur = $('dh-tur');
  if (dhTur) { var dhG = function () { $('dh-deger-alan').hidden = dhTur.value === 'maktu'; }; dhTur.addEventListener('change', dhG); dhG(); }
  baglan('harc', function () {
    var isl = sayiOku('dh-islah');
    var r = MS.davaHarci({ tur: deger('dh-tur'), mahkeme: deger('dh-mahkeme'), deger: sayiOku('dh-deger'), islah: isNaN(isl) ? null : isl, vekil: isaretli('dh-vekil') }, T);
    if (r.hata) return hata('harc-sonuc', r.hata);
    var H2 = T.harclar;
    var s = [['Başvurma harcı', tl(r.basvurma)], [deger('dh-tur') === 'maktu' ? 'Maktu karar ve ilam harcı' : 'Peşin karar ve ilam harcı (dörtte bir)', tl(r.pesin)]];
    if (r.suret) s.push(['Vekalet suret harcı', tl(r.suret)]);
    s.push(['Dava açarken ödenecek harç toplamı', tl(r.toplamPesin), true]);
    if (deger('dh-tur') !== 'maktu') s.push(['Toplam karar ve ilam harcı (binde ' + (H2.nispiKarar * 1000).toLocaleString('tr-TR') + ')', tl(r.kararHarci)], ['Karar sonrası tamamlanacak kısım', tl(r.kalan)]);
    if (r.islahHarci !== undefined) s.push(['Islah harcı (artırılan kısmın peşin harcı)', tl(r.islahHarci), true]);
    s.push(['Bilgi: istinaf başvurma harcı ' + tl(H2.istinafBasvuru) + ', temyiz başvurma harcı ' + tl(H2.temyizBasvuru) + ', keşif harcı ' + tl(H2.kesif) + '. Gider avansı ayrıca yatırılır.']);
    goster('harc-sonuc', s);
  });

  baglan('icra', function () {
    var r = MS.icraMasrafi({ alacak: sayiOku('ic-alacak'), vekil: isaretli('ic-vekil') }, T);
    if (r.hata) return hata('icra-sonuc', r.hata);
    var s = [['Başvurma harcı', tl(r.basvurma)], ['Peşin harç (binde 5)', tl(r.pesin)]];
    if (r.suret) s.push(['Vekalet suret harcı', tl(r.suret)]);
    s.push(['Takip açarken ödenecek toplam', tl(r.toplamPesin), true],
      ['Tahsil harcı — haciz öncesi ödenirse (%4,55)', tl(r.hacizOncesi.tahsil) + ' (peşin harç düşülünce ' + tl(r.hacizOncesi.kalan) + ')'],
      ['Tahsil harcı — hacizden sonra (%9,1)', tl(r.hacizSonrasi.tahsil)],
      ['Tahsil harcı — satış yoluyla (%11,38)', tl(r.satis.tahsil)],
      ['Cezaevi harcı (%2)', tl(r.cezaevi)],
      ['Tahsil ve cezaevi harçları kural olarak borçludan alınır. Tebligat ve posta giderleri için ayrıca gider avansı yatırılır.']);
    goster('icra-sonuc', s);
  });

  baglan('ecrimisil', function () {
    var r = MS.ecrimisil({ aylik: sayiOku('ec-aylik'), bas: deger('ec-bas'), bit: deger('ec-bit'), faizBitis: deger('ec-faiz') || null }, T, H.faiz);
    if (r.hata) return hata('ecrimisil-sonuc', r.hata);
    var s = [['Süre', D.farkYaz(r.sure)], ['Ecrimisil (aylık emsal × süre)', tl(r.toplam), true]];
    if (r.faiz !== undefined) {
      r.faizDilimler.forEach(function (d) { s.push(['Yasal faiz ' + D.yazKisa(d.bas) + ' – ' + D.yazKisa(d.bit) + ' (' + yuzde(d.oran) + ')', tl(d.faiz)]); });
      s.push(['Ecrimisil + faiz', tl(r.genelToplam), true]);
    }
    goster('ecrimisil-sonuc', s, r.uyarilar.length ? [liste('Dikkat', r.uyarilar)] : []);
  });

  // 7. Hukuki süre ve e-tebligat
  var sEt = $('s-etebligat');
  if (sEt) {
    var etiket = $('s-bas-etiket');
    var guncelle = function () { etiket.textContent = sEt.checked ? 'E-tebligatın adresinize ulaştığı tarih' : 'Tebliğ veya başlangıç tarihi'; };
    sEt.addEventListener('change', guncelle); guncelle();
  }
  baglan('sure', function () {
    var r = D.sureHesapla({ baslangic: deger('s-bas'), sayi: tamOku('s-sayi'), birim: deger('s-birim'), usul: deger('s-usul'), eTebligat: isaretli('s-etebligat') }, T);
    if (r.hata) return hata('sure-sonuc', r.hata);
    var kalan = r.sonGun - bugun;
    var s = [];
    r.adimlar.forEach(function (a) { s.push([a.ad, D.yaz(a.tarih)]); });
    s.push(['Son gün', D.yaz(r.sonGun), true]);
    s.push(['Durum', kalan < 0 ? 'Süre ' + (-kalan) + ' gün önce doldu' : kalan === 0 ? 'Bugün son gün' : kalan + ' gün kaldı']);
    goster('sure-sonuc', s, r.uyarilar.length ? [liste('Dikkat', r.uyarilar)] : []);
  });

  // 8. İnfaz (yatar) hesabı — taslak
  var iSuc = $('i-suc');
  if (iSuc && K) {
    K.kategoriler.forEach(function (k) { var o = el('option', '', k.ad); o.value = k.anahtar; iSuc.appendChild(o); });
    var iTur = $('i-tur'), sureAlan = $('i-sure-alan');
    var turGuncelle = function () { sureAlan.hidden = iTur.value !== 'sureli'; };
    iTur.addEventListener('change', turGuncelle); turGuncelle();
  }
  baglan('infaz', function () {
    var r = I.hesapla({
      sucTuru: deger('i-suc'), sucTarihi: deger('i-suc-tarihi'), dogumTarihi: deger('i-dogum'), cezaTuru: deger('i-tur'),
      yil: tamOku('i-yil'), ay: tamOku('i-ay'), gun: tamOku('i-gun'), girisTarihi: deger('i-giris'),
      mahsupYil: tamOku('i-m-yil'), mahsupAy: tamOku('i-m-ay'), mahsupGun: tamOku('i-m-gun'),
      mukerrir: isaretli('i-mukerrir'), mukerrir2: isaretli('i-mukerrir2'),
      kadin06: isaretli('i-kadin06'), yas70: isaretli('i-yas70'), agirHasta: isaretli('i-hasta')
    }, K);
    if (r.hata) return hata('infaz-sonuc', r.hata);
    var cizelge = el('ol', 'zaman-cizelgesi');
    r.cizelge.forEach(function (c) {
      var li = el('li', c.tarih <= bugun ? 'gecti' : '');
      li.appendChild(el('span', 'zc-tarih', D.yazKisa(c.tarih))); li.appendChild(el('span', 'zc-ad', c.ad));
      cizelge.appendChild(li);
    });
    var cz = el('div', 'sonuc-ek'); cz.appendChild(el('p', 'sonuc-ek-baslik', 'Zaman çizelgesi')); cz.appendChild(cizelge);
    var ekler = [cz, liste('Uygulanan kurallar', r.dayanak.filter(function (d, i, a) { return a.indexOf(d) === i; }))];
    if (r.uyarilar.length) ekler.push(liste('Dikkat', r.uyarilar));
    if (r.kosulluYok) {
      return goster('infaz-sonuc', [['Koşullu salıverilme', 'Uygulanmaz'], ['Cezanın bitişi', D.yaz(r.bitis), true],
        ['Kurumda geçecek süre', D.farkYaz(r.kurumda)]], ekler);
    }
    var s = [];
    if (r.cezaGun !== null) s.push(['Toplam ceza', r.cezaGun.toLocaleString('tr-TR') + ' gün', false],
      ['Koşullu salıverilme oranı', r.oran[0] + '/' + r.oran[1] + ' (' + r.ksGun.toLocaleString('tr-TR') + ' gün)']);
    else s.push(['Koşullu salıverilme için gereken süre', r.ksGun.toLocaleString('tr-TR') + ' gün']);
    if (r.mahsup) s.push(['Mahsup', r.mahsup.toLocaleString('tr-TR') + ' gün']);
    s.push(['Açık cezaevine geçiş (en erken)', D.yaz(r.acik)]);
    s.push(['Denetimli serbestliğe ayrılma', r.ds !== null ? D.yaz(r.ds) + ' (' + r.dsYil + ' yıl kala)' : 'Uygulanmaz', r.ds !== null]);
    s.push(['Koşullu salıverilme', D.yaz(r.ks), true]);
    s.push(['Kurumda geçecek süre (yaklaşık)', D.farkYaz(r.kurumda)]);
    goster('infaz-sonuc', s, ekler);
  });

  // ---- "Kullanılan değerler" bilgisi ----
  document.querySelectorAll('[data-tarife]').forEach(function (p) {
    if (!T || !D) return;
    var tarihYaz = function (s) { return D.yazKisa(D.gunNo(s)); };
    var anahtar = p.getAttribute('data-tarife'), metin = '';
    var donemler = function (liste, bicim) {
      return liste.map(function (d) { return tarihYaz(d.baslangic) + ' itibarıyla ' + (d.deger === null ? 'doğrulanmadı (sizden istenir)' : bicim(d.deger)); }).join('; ');
    };
    if (anahtar === 'yasalFaiz') metin = 'Kanuni faiz: ' + donemler(T.yasalFaiz, function (v) { return yuzde(v); }) + '.';
    else if (anahtar === 'kidemTavani') metin = 'Kıdem tavanı: ' + donemler(T.kidemTavani, tl) + '. Damga vergisi: binde 7,59.';
    else if (anahtar === 'tapuHarci') metin = 'Tapu harcı: ' + donemler(T.tapuHarci, function (v) { return 'binde ' + v * 1000; }) + ' (alıcı ve satıcı için ayrı ayrı).';
    else if (anahtar === 'tatiller') metin = 'Resmî tatiller (' + T.tatilKaynak + ') ve ' + Object.keys(T.diniBayramlar).join(', ') + ' yılları dini bayram tarihleri; adli tatil 20 Temmuz – 31 Ağustos; e-tebligatta ' + T.eTebligat.gun + '. gün.';
    else if (anahtar === 'aaut') metin = T.aaut.kaynak + ', ' + T.aaut.yil + ' dönemi.';
    else if (anahtar === 'harclar') metin = T.harclar.kaynak + '.';
    else if (anahtar === 'arabuluculuk') metin = T.arabuluculuk.kaynak + '.';
    else if (anahtar === 'infaz' && K) metin = 'İnfaz kural tablosu (' + K.durum + ').';
    p.textContent = 'Kullanılan değerler: ' + tarihYaz(anahtar === 'infaz' && K ? K.guncelleme : T.guncelleme) + ' tarihli tablo. ' + metin;
  });

  // ---- Araç dizininde arama ----
  var ara = $('arac-ara');
  if (ara) {
    $('arac-ara-kutu').hidden = false;
    var kucuk = function (s) { return s.toLocaleLowerCase('tr'); };
    ara.addEventListener('input', function () {
      var q = kucuk(ara.value.trim()), toplam = 0;
      document.querySelectorAll('.arac-grup').forEach(function (g) {
        var gorunen = 0;
        g.querySelectorAll('.arac-kart').forEach(function (k) {
          var uy = !q || kucuk(k.textContent + ' ' + (k.getAttribute('data-ara') || '')).indexOf(q) > -1;
          k.hidden = !uy; if (uy) gorunen++;
        });
        g.hidden = !gorunen; toplam += gorunen;
      });
      $('arac-yok').hidden = toplam > 0;
    });
  }
})();
