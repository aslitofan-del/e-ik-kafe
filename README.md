# INTERSPACE · Eşik Kafe

Dijital Tasarım Teknikleri III için geliştirilen 80 m² tasarım kafesi ve gerçek zamanlı 3B web prototipi.

## Çalıştırma

Node.js 22.12 veya üzeri gerekir. Proje dizininde şu komutları çalıştırın.

```sh
npm ci
npm run dev
```

Vite’ın terminalde gösterdiği yerel adresi WebGL 2 destekli güncel bir tarayıcıda açın. Üretim derlemesi için `npm run build`, derlemeyi yerelde sunmak için `npm run preview`, sahne verisi testleri için `npm test` komutlarını kullanın.

Masaüstünde WASD veya ok tuşları hareketi, fareyi sürüklemek kamera yönünü kontrol eder. Telefonda yön düğmelerine basılı tutup tek parmakla etrafa bakın. Sahne içindeki yüzeyleri ve mobilyaları seçerek malzeme bilgisine ulaşabilirsiniz. Dört kayıtlı bakış, sahnenin altında yer alır.

## Proje yapısı

| Dosya | İçerik |
| --- | --- |
| `src/project.ts` | Metre cinsinden ölçüler, kamera pozları, malzeme tanımları, ışık grupları, montaj koordinatları ve dolaşım sınırları |
| `src/scene/architecture.ts` | Kabuk, doğramalar, kahve nişi, cephe ve avlu |
| `src/scene/furniture.ts` | Mobilyalar, Kavis 01’in yedi ayrı nesnesi, kahve barı ve armatürler |
| `src/scene/materials.ts` | PBR renk, normal ve pürüzlülük haritaları |
| `src/scene/Scene.tsx` | R3F sahne, seçme ışını, zaman adımlı hareket, kameralar ve gölge yönetimi |
| `src/main.tsx` | Malzeme rehberi, kamera seçimi ve dokunmatik kontroller |
| `public/teslim/` | Ölçülü plan, tasarım raporu ve ekran görüntüleri |

Geometri yerel olarak üretilir. PBR doku kaynakları ve yazı tipleri [VARLIKLAR.md](VARLIKLAR.md) içinde belgelenmiştir. Sahne harici CDN çağrılarına ihtiyaç duymaz.

3B koordinat sisteminde +Y yukarıdır. Batı cephesi −X, giriş +Z yönündedir. `pieces` dizisindeki pozisyon ve dönüşler Kavis 01 köküne göre tanımlıdır. Her parçada geometri, sabit nesne kimliği, malzeme ve `userData.assembly` verisi bulunur. Gezinme mobilyalarda ve iç kabukta dairesel ayak izi ve dikdörtgen sınırlar kullanır.

Tarayıcıdaki ışık düzeni kavramsal bir görselleştirmedir. İç mekân ölçüleri, ergonomi ve montaj ilişkileri tasarım prototipi düzeyindedir.

## Jüri revizyonu

Aynı sahnede dört kayıtlı kameradan giriş, genel perspektif, kahve barı ve Kavis 01 seçilebilir. Ekran görüntüleri galerisi her bakışın gündüz ve gece kaydını içerir. Sahne üzerindeki Gündüz ve Gece profilleri başlangıç değerlerini değiştirir. Işık ayarları paneli, gün ışığını, sarkıtları, kahve nişini ve sergi / aplik grubunu ayrı ayrı yüzde olarak ayarlar. Renk sıcaklığı kontrolü bütün yapay kaynaklara uygulanır.

`src/scene/lighting.ts` materyal yayıcılarını ve ışık gruplarını aynı veriden günceller. Gündüz ve sergi spotu gölgeleri, kaynak konumları sabitken tekrar kullanılır. İleride kaynak konumu veya güneş açısı değiştiğinde gölge haritası yeniden üretilmelidir.

`src/project.ts` içindeki `experienceAnchors` sipariş, teslim, dört ortak masa koltuğu, üç pencere sandalyesi, üç bank oturumu ve Kavis 01 incelemesi için nesne kimliklerini ve yaklaşım noktalarını verir. Gezinme testleri, girişten bu noktalara oda sınırları ve mobilya engelleriyle bir rota bulunduğunu doğrular. Montaj bağlantılarının ölçüleri, konumları ve yerel dönüşleri `pieces` içinde korunur. Kahve akışı, montaj davranışı ve QR bağlantıları bu revizyonda geliştirme kapsamı dışındadır.

## Aşama 1B

Dört doğrudan giriş aynı 3B sahneyi kullanır.

| Giriş | Bu sürüm |
| --- | --- |
| `/kesfet` | Serbest gezinme ve malzeme bilgileri |
| `/deneyim` | Servis ve oturma noktalarını gösteren hazırlık paneli |
| `/montaj` | Kavis 01 parça bilgileri ve montaj sırası |
| `/aydinlatma` | Gündüz ve gece profilleri, ışık grupları ve renk sıcaklığı |

`src/routes.ts` giriş kamerası ve panelini tanımlar. İstemci içi rota geçişlerinde sahne örneği ve ışık ayarları paylaşılır. Üretim derlemesi, dört yolun her biri için aynı HTML girişini statik bir dosya olarak üretir. Geliştirmede Vite aynı sahneyi sunar.

Kavis 01 geometrisi `src/scene/kavis.ts` içinde oluşturulur. `pieces` dizisi 21 bağımsız nesnenin kimliğini, malzemesini, sandalye köküne göre hedef konum ve dönüşünü, takma eksenini, ön koşullarını ve adımını saklar. Dört ayak ile iki kolçak için zıvana ve yuva profilleri ayrı modellenir. 10 bağlantı bileşeni dahil 7 montaj adımı belgelenmiştir. Etkileşimli sipariş ve sürükle-bırak akışları sonraki aşamaya aittir.

`isWalkSegmentFree` hareket yolunu 45 mm aralıklarla kontrol eder. Kayıtlı kamera geçişi mobilyayla kesiştiğinde hedef kamera doğrudan açılır. 16 cm model ayak izi, fiziksel erişilebilirlik veya mevzuat testi kapsamına girmez.
