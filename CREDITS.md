# Ghi công (CREDITS) — Phố Sao

## Hình ảnh
Toàn bộ nhân vật, con vật, cây cối, nhà cửa, đồ vật và cảnh 10 khu được dựng
**thủ công bằng khối hình học cơ bản bo tròn** trong Three.js (`src/three/`).
Không dùng mô hình, ảnh, texture hay font tải từ bên ngoài, nên game chạy
hoàn toàn không cần mạng. Hai ảnh `nhanvat.png`, `khuvuc.png` chỉ dùng làm
mẫu phong cách (khối tròn mềm, màu pastel, ánh sáng ấm).

- Tên game, 20 cư dân, sinh vật lạ, bí mật, lời thoại: thiết kế riêng theo `PHOSAO.md`.

## Thư viện
- [Three.js](https://threejs.org/) 0.170 — MIT License.
- [Vite](https://vitejs.dev/) 5, [TypeScript](https://www.typescriptlang.org/) 5.6, [Vitest](https://vitest.dev/) 2 — MIT License.
- [Capacitor](https://capacitorjs.com/) 6 (Core, iOS, Preferences, Filesystem) — MIT License.

## Âm thanh
Toàn bộ nhạc nền và hiệu ứng âm thanh được **tổng hợp trực tiếp bằng WebAudio**
(`src/audio.ts`): nhạc theo khu/thời gian (êm, cà phê, sàn nhảy, đêm, lễ hội),
tiếng bước chân, thu hoạch, xu, còi xe buýt, mưa… Không có tệp âm thanh ngoài.
