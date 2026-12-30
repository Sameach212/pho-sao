# Phố Sao

Game mô phỏng xã hội 3D chibi, tiếng Việt, cho iPhone màn hình ngang (và trình duyệt web).
Chơi một mình (cư dân là nhân vật máy), không nạp tiền thật. Thiết kế đầy đủ trong [PHOSAO.md](PHOSAO.md);
tiến độ, việc đã thử và việc chưa thử ghi ở [TIENDO.md](TIENDO.md).

## Chạy trên máy tính

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 40 test Vitest (tiền, thời gian, cây, trộm, lưu game, ...)
npm run build    # kiểm tra TypeScript strict rồi build web vào dist/
```

Điều khiển trên web: joystick trái (hoặc WASD / phím mũi tên), nút **Dùng** bên phải,
vuốt màn hình để xoay camera, phím Q/R xoay camera.

## Bản iPhone (PhoSao.ipa chưa ký)

Workflow [`.github/workflows/ios.yml`](.github/workflows/ios.yml) chạy trên macOS mỗi khi
push lên `main` (hoặc bấm *Run workflow*): chạy test → build web → `npx cap add ios` →
`npx cap sync ios` → `xcodebuild CODE_SIGNING_ALLOWED=NO` → nén `Payload` thành `PhoSao.ipa`
→ đăng lên **Releases** (tag `ipa-b<số build>`) và lưu artifact.

- Bundle ID: `com.phosao.game`
- App chưa ký: cần tự ký bằng AltStore / Sideloadly / Apple Configurator để cài lên iPhone.

Cấu trúc mã:

- `src/game/` — dữ liệu cân bằng (`data.ts`), thời gian (`time.ts`), nông trại (`farming.ts`),
  hồ cá (`fishing.ts`), trộm/bảo vệ (`steal.ts`), lưu game (`save.ts`), luật chơi (`game.ts`).
- `src/three/` — thế giới 3D: nhân vật (`character.ts`), đồ vật (`props.ts`), 10 khu (`zones1.ts`, `zones2.ts`), vòng lặp/camera/ánh sáng (`world.ts`).
- `src/ui/` — HUD, modal, các bảng chức năng; `src/minigames.ts` — mini game DOM; `src/audio.ts` — nhạc và âm thanh WebAudio.
- `tests/game.test.ts` — test logic bằng Vitest.
