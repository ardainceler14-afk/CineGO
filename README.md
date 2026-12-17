# CineGo PWA

## Çalıştırma
1. Bu klasörü VS Code ile aç.
2. Live Server ile `index.html` dosyasını başlat veya terminalde `python -m http.server 8000` çalıştır.
3. Tarayıcıda `http://localhost:8000` adresine git.
4. İlk çevrimiçi açılışta katalog ve afişlerin yüklenmesini bekle. Sonra çevrimdışı test yap.

## Dosyalar
- `index.html`: arayüz
- `style.css`: özel tasarım
- `app.js`: API, arama, filtre, detay ve favoriler
- `manifest.webmanifest`: PWA kimliği ve ikonlar
- `sw.js`: uygulama kabuğu, API ve görseller için önbellek
- `vendor/bootstrap.min.css`: Bootstrap
- `icons/`: uygulama simgeleri

## Veri kaynakları
TVMaze Shows API ve Studio Ghibli API. Uygulama film/dizi izletmez; keşif kataloğudur.
