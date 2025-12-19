# Isometric RP Web MVP Teslimi

## 1) Klasör Yapısı
```
root
├─ public/
│  └─ assets/ui/ (premium noir SVG ikonlar ve panel arka planı)
└─ src/
   ├─ App.tsx (oyun kabuğu + UI)
   ├─ config.ts (fiyatlar, ödüller, heat kuralları)
   ├─ index.css (noir tema, animasyonlar)
   ├─ lib/
   │  ├─ engine.ts (Canvas isometrik render ve kamera)
   │  └─ serverSim.ts (server doğrulama katmanı, ekonomi/heat)
   └─ main.tsx (Vite giriş)
```

## 2) Dosya İçerikleri
- **src/App.tsx**: Joystick + tıkla-yürü, HUD, minimap, bar capture, zone geçişi, paneller (envanter, telefon, aile, işler, banka), toast ve tutorial.
- **src/lib/engine.ts**: Canvas tabanlı isometrik grid, oyuncu/npc çizimi, chat balonları, capture halkası, minimap verisi üretimi.
- **src/lib/serverSim.ts**: Banka/market/job işlemlerini heat kurallarıyla doğrular, aile kasası, capture geliri, NPC/polis devriyelerini simüle eder.
- **src/config.ts**: Zone listesi, fiyatlar, ödüller, limitler, tutorial metinleri.
- **src/index.css**: Noir cam efektleri, alt bar, envanter grid, animasyonlar.
- **public/assets/ui/**: Map/Çanta/Telefon/Aile/İş/Cash/Bank/Heat SVG ikonları + panel arka planı.

## 3) Nasıl Çalıştırırım?
1. Gereksinim: Node 18+. (npm registry kısıtı varsa Canvas modunu kullanıyoruz; Phaser bağımlılığı yok.)
2. Kurulum: `npm install` (mevcut bağımlılıklar); çalışmayan paket yoktur.
3. Geliştirme: `npm run dev` ve tarayıcıda `http://localhost:5173`.
4. Mobil test: Bilgisayar ve telefon aynı Wi‑Fi üzerinde; bilgisayar IP’si + `:5173` ile Safari/Chrome’dan bağlan.

## 4) MVP Tamamlandı mı? Kontrol Listesi
- [x] İzometrik grid, kamera takip, joystick + tıkla-yürü.
- [x] Zone/instance ayrımı (zoneId filtresi, bar capture noktası).
- [x] Yakın chat balonları + telefon içi global chat.
- [x] Telefon UI: DM listesi (MVP feed), grup/haber alanı.
- [x] Envanter 5x4 grid, ağırlık/slot limiti, market satın alma uyarıları.
- [x] Banka yatır/çek + log + heat vergi etkisi.
- [x] İşler: Kurye & Tamirci, ödül serverSim doğrulamalı.
- [x] Aile: kasa transferi, üye listesi/rolleri.
- [x] Heat: devriye spawn, banka vergisi; capture geliri.
- [x] Bar kontrolü: 30 sn gereksinimi simüle, aileye gelir.
- [x] UI/UX: noir premium SVG ikonlar, panel animasyonları, minimap, HUD, mikro haptic (press) hissi, tutorial overlay.

## 5) Sonraki Adımlar (app’e geçiş)
- Phaser entegrasyonu (registry kısıtları kalkarsa) + sprite sheet animasyonları.
- Gerçek Firestore/WebSocket presence + Cloud Functions rule seti.
- Drag-drop envanter ve slot kilitleme; item ikonu çizimleri (canvas->atlas).
- Ses efektleri (click/cash) ve haptic API çağrıları (mobil destekli).
- Görev hattı: capture görevi zamanlayıcısı + polis kovalamaca davranışı (A* path veya steering).
```
