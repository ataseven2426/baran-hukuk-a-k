/* Baran Hukuk ve Danışmanlık — yıllara göre değişen değerler (TEK KAYNAK)
   Hesaplama araçlarının kullandığı bütün rakamlar yalnızca bu dosyadadır.
   Her dönem: { baslangic: 'YYYY-AA-GG', deger: ..., kaynak: '...' }
   deger: null  → değer doğrulanmadı; ilgili araç bu dönem için rakamı kullanıcıdan ister.
   "// DOĞRULA" yazan satırlar yayından önce resmî kaynaktan kontrol edilmelidir. */
(function (kok, fabrika) {
  var m = fabrika();
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.TARIFELER = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    guncelleme: '2026-11-29', // bu dosyanın son gözden geçirildiği tarih

    // Kıdem tazminatı tavanı (aylık, TL) — Hazine ve Maliye Bakanlığı memur maaş katsayısı genelgesiyle belirlenir
    // Kaynak tablo: csgb.gov.tr "Kıdem Tazminatı Tavan Miktarları" (1980–2026)
    kidemTavani: [
      { baslangic: '2024-01-01', deger: 35058.58, kaynak: 'ÇSGB tablosu, 01.01.2024–30.06.2024' },
      { baslangic: '2024-07-01', deger: 41828.42, kaynak: 'ÇSGB tablosu, 01.07.2024–31.12.2024' },
      { baslangic: '2025-01-01', deger: 46655.43, kaynak: 'Hazine ve Maliye Bakanlığı genelgesi 06.01.2025, 01.01.2025–30.06.2025' },
      { baslangic: '2025-07-01', deger: 53919.68, kaynak: 'Hazine ve Maliye Bakanlığı genelgesi, 01.07.2025–31.12.2025' },
      { baslangic: '2026-01-01', deger: 64948.77, kaynak: 'Hazine ve Maliye Bakanlığı genelgesi 06.01.2026; SGK sirküleri 2026/2, 01.01.2026–30.06.2026' },
      { baslangic: '2026-07-01', deger: 73729.87, kaynak: 'ÇSGB kıdem tazminatı tavan miktarları tablosu, 01.07.2026–31.12.2026' },
      { baslangic: '2027-01-01', deger: null, kaynak: '' }  // 2027 Ocak tavanı açıklanınca girilecek
    ],

    // Kanuni (yasal) faiz, yıllık % — 3095 sayılı Kanuni Faiz ve Temerrüt Faizine İlişkin Kanun m. 1
    yasalFaiz: [
      { baslangic: '2006-01-01', deger: 9, kaynak: '3095 s. Kanun m.1; Bakanlar Kurulu Kararı (RG 30.12.2005, sayı 26039)' },
      { baslangic: '2024-06-01', deger: 24, kaynak: '3095 s. Kanun m.1; 8485 sayılı Cumhurbaşkanı Kararı (RG 21.05.2024, sayı 32552)' }
    ],

    // Tapu harcı: satışta alıcı ve satıcı için ayrı ayrı oran
    tapuHarci: [
      { baslangic: '2009-07-31', deger: 0.02, kaynak: '492 s. Harçlar Kanunu (4) sayılı tarife, 20/a' } // DOĞRULA (yürürlük tarihi)
    ],

    // Kıdem tazminatından kesilen damga vergisi oranı
    damgaVergisiKidem: [
      { baslangic: '2004-01-01', deger: 0.00759, kaynak: '488 s. Damga Vergisi Kanunu (1) sayılı tablo IV-1/b' } // DOĞRULA (yürürlük tarihi)
    ],

    // Aylık brüt asgari ücret (TL) — ikinci aşama araçları için
    asgariUcret: [
      { baslangic: '2025-01-01', deger: 26005.50, kaynak: 'Asgari Ücret Tespit Komisyonu Kararı (RG 24.12.2024)' }, // DOĞRULA
      { baslangic: '2026-01-01', deger: 33030.00, kaynak: 'Asgari Ücret Tespit Komisyonu Kararı (RG 26.12.2025, sayı 33119)' }
    ],

    // Avukatlık Asgari Ücret Tarifesi 2026-2027 — RG 03.11.2026, sayı 33419
    // Rakamlar iki ayrı hukuk kaynağında aynı yayımlanmıştır; RG metniyle karşılaştırılmalıdır. // DOĞRULA
    aaut: {
      yil: '2026–2027', baslangic: '2026-11-03', kaynak: 'Avukatlık Asgari Ücret Tarifesi (RG 03.11.2026, sayı 33419)',
      // Üçüncü Kısım nispi dilimler: [dilim tutarı TL, yüzde]; son dilim sınırsız
      dilimler: [[800000, 16], [800000, 15], [1600000, 14], [1600000, 13], [2400000, 11], [3200000, 8], [4000000, 5], [4800000, 3], [5600000, 2], [null, 1]],
      maktu: {
        sulh: { ad: 'Sulh hukuk mahkemesi', deger: 40000 },
        asliye: { ad: 'Asliye hukuk mahkemesi (iş ve aile mahkemesi dahil)', deger: 62000 },
        tuketici: { ad: 'Tüketici mahkemesi', deger: 30000 },
        idareDurusmasiz: { ad: 'İdare / vergi mahkemesi (duruşmasız)', deger: 40000 },
        idareDurusmali: { ad: 'İdare / vergi mahkemesi (duruşmalı)', deger: 52000 },
        icraMahkemesi: { ad: 'İcra mahkemesi', deger: 15000 }, // DOĞRULA: kaynaklarda 15.000 ve 23.000 TL geçiyor
        icraTakip: { ad: 'İcra takibi', deger: 12500 },
        tahliyeTakip: { ad: 'Tahliyeye ilişkin icra takibi', deger: 26000 },
        agirCeza: { ad: 'Ağır ceza mahkemesi', deger: 86000 },
        sorusturma: { ad: 'Ceza soruşturma evresi', deger: 15000 },
        danisma: { ad: 'Büroda ilk bir saat sözlü danışma', deger: 5500 },
        arabuluculukAnlasamama: { ad: 'Arabuluculukta anlaşamama (avukatlık ücreti)', deger: 10000 }
      },
      madde: 'AAÜT m.13 (nispi ücret maktu ücretten az olamaz, kabul/ret edilen miktarı geçemez)'
    },

    // Yargı harçları 2026 — 492 s. Harçlar Kanunu (1) sayılı tarife, 2026 yeniden değerleme
    // Tutarlar hukuk kaynaklarında yayımlanan 2026 tablolarından alınmıştır; RG tebliğiyle karşılaştırılmalıdır. // DOĞRULA
    harclar: {
      yil: 2026, baslangic: '2026-01-01', kaynak: '492 s. Harçlar Kanunu (1) sayılı tarife, 2026 tutarları',
      basvurmaSulh: 335.20, basvurmaAsliye: 732.00, maktuKarar: 732.00,
      nispiKarar: 0.06831, pesinOran: 0.25,
      istinafBasvuru: 2002.00, temyizBasvuru: 3608.50, kesif: 5188.00, vekaletSuret: 104.00,
      icraBasvurma: 732.00, icraPesin: 0.005,
      tahsil: { hacizOncesi: 0.0455, hacizSonrasi: 0.091, satis: 0.1138 },
      cezaevi: 0.02 // DOĞRULA: tahsil edilen tutar üzerinden
    },

    // Arabuluculuk Asgari Ücret Tarifesi 2026 — RG 26.12.2025, sayı 33119 (Adalet Bakanlığı PDF'inden okunmuştur)
    arabuluculuk: {
      yil: 2026, baslangic: '2026-01-01', kaynak: '2026 Yılı Arabuluculuk Asgari Ücret Tarifesi (RG 26.12.2025, sayı 33119)',
      // Birinci Kısım (para olmayan uyuşmazlıklar ve anlaşamama): bir saatlik ücret
      // [2 taraf: taraf başına, 3–5 taraf, 6–10 taraf, 11+ taraf]
      saatlik: {
        aile: { ad: 'Aile hukuku', ucret: [1000, 2200, 2300, 2400] },
        ticari: { ad: 'Ticari', ucret: [1500, 3200, 3300, 3400] },
        isci: { ad: 'İşçi – işveren', ucret: [1130, 2460, 2560, 2660] },
        tuketici: { ad: 'Tüketici', ucret: [1000, 2200, 2300, 2400] },
        kira: { ad: 'Kira, komşu hakkı, kat mülkiyeti', ucret: [1170, 2540, 2640, 2740] },
        ortaklik: { ad: 'Ortaklığın giderilmesi', ucret: [1170, 2540, 2640, 2740] },
        diger: { ad: 'Diğer', ucret: [1000, 2200, 2300, 2400] }
      },
      // İkinci Kısım (parasal uyuşmazlıkta anlaşma): [dilim TL, tek arabulucu %, birden fazla arabulucu %]
      dilimler: [[600000, 6, 9], [960000, 5, 7.5], [1560000, 4, 6], [3120000, 3, 4.5], [9360000, 2, 3], [12480000, 1.5, 2.5], [24960000, 1, 1.5], [null, 0.5, 1]],
      asgariAnlasma: 9000,          // m.7/7
      asgariTicariOrtaklik: 13000   // m.7/6
    },

    // Resmî tatiller (süre hesabı için). Sabit tarihler her yıl geçerlidir.
    sabitTatiller: [
      { ay: 1, gun: 1, ad: 'Yılbaşı' },
      { ay: 4, gun: 23, ad: 'Ulusal Egemenlik ve Çocuk Bayramı' },
      { ay: 5, gun: 1, ad: 'Emek ve Dayanışma Günü' },
      { ay: 5, gun: 19, ad: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı' },
      { ay: 7, gun: 15, ad: 'Demokrasi ve Millî Birlik Günü' },
      { ay: 8, gun: 30, ad: 'Zafer Bayramı' },
      { ay: 10, gun: 29, ad: 'Cumhuriyet Bayramı' }
    ],
    sabitYarimGunler: [ { ay: 10, gun: 28, ad: 'Cumhuriyet Bayramı arifesi (öğleden sonra)' } ],
    tatilKaynak: '2429 sayılı Ulusal Bayram ve Genel Tatiller Hakkında Kanun',

    // Dini bayramlar her yıl elle girilir (Diyanet takvimi). arife = yarım gün.
    diniBayramlar: {
      2025: [
        { ad: 'Ramazan Bayramı', arife: '2025-03-29', gunler: ['2025-03-30', '2025-03-31', '2025-04-01'] },
        { ad: 'Kurban Bayramı', arife: '2025-06-05', gunler: ['2025-06-06', '2025-06-07', '2025-06-08', '2025-06-09'] }
      ],
      2026: [
        { ad: 'Ramazan Bayramı', arife: '2026-03-19', gunler: ['2026-03-20', '2026-03-21', '2026-03-22'] },
        { ad: 'Kurban Bayramı', arife: '2026-05-26', gunler: ['2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30'] }
      ],
      2027: [ // Diyanet 2027 dini günler takvimi (basında yer alan haliyle); arife 8 Mart pazartesi, 15 Mayıs cumartesi
        { ad: 'Ramazan Bayramı', arife: '2027-03-08', gunler: ['2027-03-09', '2027-03-10', '2027-03-11'] },
        { ad: 'Kurban Bayramı', arife: '2027-05-15', gunler: ['2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19'] }
      ]
    },

    // Adli tatil ve sürelerin uzaması
    adliTatil: {
      baslangic: { ay: 7, gun: 20 }, bitis: { ay: 8, gun: 31 },
      uzatma: {
        hukuk: { gun: 7, kaynak: 'HMK m.104' },
        idari: { gun: 7, kaynak: 'İYUK m.61' },  // DOĞRULA
        ceza: { gun: 3, kaynak: 'CMK m.331/4' }  // DOĞRULA
      }
    },

    // Elektronik tebligat: adrese ulaştığı tarihi izleyen 5. günün sonunda tebliğ edilmiş sayılır
    eTebligat: { gun: 5, kaynak: '7201 s. Tebligat Kanunu m.7/a; Elektronik Tebligat Yönetmeliği' } // DOĞRULA (güncel yönetmelik maddesi)
  };
});
