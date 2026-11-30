---
title: "NexKVM"
subtitle:
  en: "LAN keyboard, mouse, encrypted clipboard & file sharing written in Rust"
  tr: "Rust ile yazılmış yerel ağ klavye, fare, şifreli pano ve dosya paylaşım aracı"
summary:
  en: "Barrier-inspired software KVM built in Rust for Apple Silicon Macs with pinned device trust, edge handoff, and bounded encrypted clipboard history."
  tr: "Apple Silicon Mac'ler arasında cihaz eşleştirme, ekran kenarı geçişi, şifreli pano geçmişi ve doğrulanmış dosya aktarımı sunan Rust tabanlı yazılım KVM."
description:
  en: "NexKVM lets developers share a single keyboard, mouse, clipboard history, and files across machines over a local network without external relays. Written in Rust with an emphasis on explicit trust boundaries, it provides authenticated pairing, pinned device certificates, configurable screen-edge transitions, escape/disconnect safety releases, and encrypted multi-format clipboard synchronization."
  tr: "NexKVM, haricî sunucuya ihtiyaç duymadan yerel ağ üzerindeki bilgisayarlar arasında tek klavye, fare, pano geçmişi ve dosya paylaşımı sağlar. Rust ile güvenlik sınırları gözetilerek geliştirilen araç; doğrulanmış eşleştirme, sabitlenmiş cihaz güveni, kenar geçişleri ve şifreli çoklu biçim pano eşitlemesi sunar."
highlights:
  en:
    - "Written in Rust for low-latency input handoff and predictable memory safety."
    - "Authenticated pairing with pinned device trust and encrypted clipboard history."
    - "Configurable left/right/top/bottom screen topology with Escape and disconnect release guards."
    - "Authenticated file and directory transfers to a bounded receive folder."
  tr:
    - "Düşük gecikmeli giriş aktarımı ve bellek güvenliği için tamamen Rust ile geliştirildi."
    - "Sabitlenmiş cihaz güveni ile doğrulanmış eşleştirme ve şifreli pano geçmişi."
    - "Sol/sağ/üst/alt ekran yerleşimi ve Escape veya bağlantı kopmasında güvenli kontrol bırakma."
    - "Sınırlandırılmış hedef klasöre doğrulanmış dosya ve dizin aktarımı."
category: "open-source"
platforms: ["macOS (Apple Silicon)"]
stack: ["Rust", "Networking", "Cryptography", "Desktop"]
year: "2026"
status: "open-source"
featured: true
order: 6
monogram: "NK"
accent: "#3D4B5C"
schemaType: "SoftwareSourceCode"
operatingSystem: "macOS"
applicationCategory: "UtilitiesApplication"
links:
  github: "https://github.com/FehmiCitiloglu/NexKVM"
---
