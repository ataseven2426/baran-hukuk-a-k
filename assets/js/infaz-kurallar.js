/* Baran Hukuk ve Danışmanlık — infaz (yatar) hesaplama kural tablosu
   TASLAK — AVUKAT ONAYI BEKLİYOR. Her satırın yanında dayanak madde yazılıdır.
   "// DOĞRULA" yazan kurallar yayından önce Av. Gündüz Baran tarafından kontrol edilmelidir.
   7550, 7571 ve 7589 sayılı kanunlarla yapılan değişiklikler bu tabloya HENÜZ İŞLENMEDİ. // DOĞRULA */
(function (kok, fabrika) {
  var m = fabrika();
  if (typeof module === 'object' && module.exports) module.exports = m; else kok.INFAZ_KURALLARI = m;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return {
    guncelleme: '2026-11-29',
    durum: 'Taslak – avukat onayı bekliyor',

    // Ceza süresinin güne çevrilmesi: ay 30 gün, yıl 365 gün kabul edilir (TCK m.68 yıl için resmî takvimi esas alır) // DOĞRULA
    gunCevirme: { yil: 365, ay: 30 },

    // Suç türleri ve koşullu salıverilme oranları
    // oran: süreli hapiste kurumda iyi halli geçirilmesi gereken kısım
    // muebbet / agirMuebbet: yıl olarak
    // mukerrir: tekerrür halinde (5275 m.108)
    kategoriler: [
      { anahtar: 'genel', ad: 'Diğer suçlar (genel hüküm)',
        oran: [1, 2], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [2, 3], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA (mükerrir oranı 2/3 mü 3/4 mü)
      { anahtar: 'oldurme', ad: 'Kasten öldürme (TCK 81, 82, 83)',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2 (7242 s. Kanun değişikliği)',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'iskence', ad: 'İşkence ve eziyet (TCK 94, 95, 96)',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'cinsel', ad: 'Cinsel saldırı (102/1 hariç), çocukların cinsel istismarı, reşit olmayanla cinsel ilişki (TCK 102, 103, 104)',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'uyusturucu', ad: 'Uyuşturucu veya uyarıcı madde imal ve ticareti (TCK 188)',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'devlet', ad: 'Devletin güvenliğine, Anayasal düzene ve millî savunmaya karşı suçlar',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'orgut', ad: 'Örgüt faaliyeti çerçevesinde işlenen suçlar (terör hariç)',
        oran: [2, 3], muebbet: 24, agirMuebbet: 30, madde: '5275 m.107/2',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108/1' } }, // DOĞRULA
      { anahtar: 'teror', ad: 'Terör suçları (3713 s. Kanun kapsamı)',
        oran: [3, 4], muebbet: 30, agirMuebbet: 36, madde: '5275 m.107/4',
        mukerrir: { oran: [3, 4], muebbet: 33, agirMuebbet: 39, madde: '5275 m.108' } } // DOĞRULA (terörde tekerrür)
    ],

    // İkinci kez tekerrür: koşullu salıverilme uygulanmaz
    ikinciKezMukerrir: { kosulluYok: true, madde: '5275 m.108/2' }, // DOĞRULA

    // Hükümlünün 18 yaşını doldurmadan kurumda geçirdiği her gün kaç gün sayılır
    cocukGunKatsayisi: { katsayi: 2, yasSiniri: 18, madde: '5275 m.107/2 son cümle' }, // DOĞRULA (7242 sonrası 15 yaş ayrımı)
    cezaiSorumlulukYasi: 12, // TCK m.31

    // Denetimli serbestlik: koşullu salıverilmeye kalan süre (yıl)
    denetimliSerbestlik: {
      genel: 1, madde: '5275 m.105/A',
      ozelGrup: 2, ozelGrupMadde: '5275 m.105/A (0–6 yaş çocuklu kadın, ağır hastalık/engellilik, 70 yaş üstü)', // DOĞRULA
      uygulanmaz: ['teror', 'orgut', 'cinsel'], uygulanmazMadde: '5275 m.105/A' // DOĞRULA (istisna listesi)
    },
    // Geçici hüküm: belirli tarihten önce işlenen suçlarda denetimli serbestlik süresi
    geciciDenetim: {
      sucTarihiOnce: '2020-03-30', genel: 3, ozelGrup: 4, madde: '5275 geçici m.6 (7242 s. Kanun)', // DOĞRULA
      haric: ['oldurme', 'iskence', 'cinsel', 'uyusturucu', 'devlet', 'orgut', 'teror'] // DOĞRULA
    },

    // Açık ceza infaz kurumuna geçiş: koşullu salıverilmeye kalan süre (yıl)
    acikCezaevi: {
      genel: 7, teror: 3, orgut: 3,
      madde: 'Hükümlülerin Açık Ceza İnfaz Kurumlarına Ayrılmalarına İlişkin Yönetmelik m.6', // DOĞRULA (süreler ve doğrudan ayrılma halleri)
      not: 'Doğrudan açık kuruma ayrılma halleri ve disiplin şartları hesaba katılmamıştır.'
    }
  };
});
