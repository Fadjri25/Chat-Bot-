Struktur Folder Katalog PAP Ahyeon
==================================

Taruh foto berformat .jpg, .jpeg, .png, atau .webp di sub-folder sesuai kategori:

- src/assets/pap/selfie/   -> kategori: selfie
- src/assets/pap/food/     -> kategori: food
- src/assets/pap/vibe/     -> kategori: vibe
- src/assets/pap/studio/   -> kategori: studio

Nama file bebas (misalnya foto1.jpg, selfie-1.jpg, dll.).
Aplikasi otomatis memindai foto dari sub-folder di atas.

Fallback: foto yang ditaruh langsung di root src/assets/pap/ juga tetap terbaca
jika memakai awalan nama file (selfie-, food-, vibe-, atau studio-).
