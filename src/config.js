/**
 * Yılbaşı çekilişi sabit yapılandırması.
 * Katılımcı isimlerini, kısıtlamaları veya seed değerini buradan kolayca düzenleyebilirsiniz.
 */
export const SECRET_SANTA_CONFIG = {
  seed: 'YILBASI_2026_FINAL_V3',
  participants: ['Aycan', 'Seçil', 'Tuğçe', 'Fatih', 'Sabiha'],
  // Çift yönlü yasaklı eşleşmeler: örn. [['Aycan', 'Seçil'], ['Kişi 3', 'Kişi 4']]
  exclusions: [['Aycan', 'Seçil'], ['Fatih', 'Sabiha']],
  title: 'Yılbaşı Hediye Çekilişi',
  subtitle: 'Kendi adını seç ve bu yıl kime hediye alacağını öğren.',
  eventNote: 'Bütçe çekiliş sonrasında belirlenecek...',
};
