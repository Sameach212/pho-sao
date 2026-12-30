# TIẾN ĐỘ — Phố Sao

Cập nhật: 30/12/2026 (bản dựng đầu tiên, nhánh `freebuff/12bbb42f5d3ac239d4b73d65`).

Mỗi mục ghi rõ **đã thử gì** và **chưa thử gì**. Chưa thử thì chưa ghi "xong".

## 0. Tình trạng chung

| Hạng mục | Kết quả |
|---|---|
| `npx tsc --noEmit` (TypeScript strict) | Đạt, 0 lỗi |
| `npm test` (Vitest, `tests/game.test.ts`) | Đạt 40/40 |
| `npm run build` | Đạt, ra `dist/` (không tài nguyên ngoài) |
| Chơi thử 844×390 trên Chromium headless | Đã tải và xem 10 khu, kéo joystick đi, bấm nút **Dùng** mở bảng Giếng ước, mở lần lượt 16 bảng trong Menu, không thấy lỗi JS |
| Chơi thử đủ từng mini game / hoạt động trong trình duyệt | **Chưa** — mới chỉ test logic bằng Vitest và xem mã |
| Âm thanh WebAudio | **Chưa nghe thử** (Chromium headless không có tiếng; cần chạm thật lần đầu) |
| Workflow `.github/workflows/ios.yml` | Đã viết, **chưa chạy lần nào** (máy này là Linux, không có Xcode) |
| File `PhoSao.ipa` | **Chưa có** — chỉ ra được khi workflow chạy trên GitHub Actions (macOS) |
| Cài và chơi trên iPhone thật | **Chưa** — chưa có máy, chưa có IPA |

Ảnh chụp trong lúc chơi thử (844×390) để ở thư mục `shots/` (không đưa vào git):
- `02-farm-start.png`, `z2-farm.png`, `z2-home.png`, `z3-town.png`, `z2-park.png`, `z2-beach.png`,
  `z2-amuse.png`, `z2-cafe.png`, `z2-stadium.png`, `z2-forest.png`, `z2-island.png`
- Bảng giao diện: `05-well-modal.png`, `07-farm-panel.png`, `08-market-panel.png`, `set-panel.png` (tên cũ `09-save-panel.png`).

So với ảnh mẫu `nhanvat.png`, `khuvuc.png`: nhân vật giữ khối tròn mềm, đầu to (~2,2 đầu thân),
mắt to có đốm sáng, má hồng, tay chân ngắn; cảnh dùng màu pastel, ánh sáng ấm, bóng đổ mềm,
mặt kính bo tròn. Khác biệt có chủ ý: kích thước thật theo bảng "KÍCH THƯỚC BẢN ĐỒ" của
`PHOSAO.md` (bản đồ rộng hơn mô hình thu nhỏ), và toàn bộ chi tiết dựng bằng khối cơ bản nên
đơn giản hơn ảnh mẫu.

## 1. Giai đoạn 1 — Khung 3D, nhân vật, điều khiển, khu phố, quy trình IPA

Đã làm:
- Three.js + Vite + TypeScript strict; camera theo nhân vật (bề ngang thấy ~16–18 m), vuốt xoay camera, bánh xe/kéo ngón để xoay.
- Nhân vật chibi tự dựng: da, 6 kiểu tóc, màu tóc, áo, quần, phụ kiện (nón lá, kính, tai nghe, mũ, hoa, khăn), cánh, biểu cảm, xe/ván trượt trang trí.
- Hoạt ảnh: đứng thở, đi, chạy, cuốc, tưới, câu, ăn, vẫy, cười, buồn, nhảy, đào (bổ sung thêm cúi nhặt/thu hoạch bằng hoạt ảnh "cuốc"/"hold").
- HUD tiếng Việt: giờ + ngày + mùa + thời tiết, xu, năng lượng, danh tiếng, tên khu, nút Menu; joystick trái, nút **Dùng** phải (≥ 44 px), chừa vùng an toàn tai thỏ (`env(safe-area-inset-*)`), khoá màn hình ngang trong `Info.plist` (workflow).
- 10 khu (vượt phạm vi giai đoạn 1, gom vào các giai đoạn dưới).
- Workflow IPA: `.github/workflows/ios.yml` (macOS 14): test → build → `npx cap add ios` → `npx cap sync ios` → khoá màn hình ngang → `xcodebuild CODE_SIGNING_ALLOWED=NO` → nén `Payload` → `PhoSao.ipa` → GitHub Releases (tag `ipa-b<số build>`) + artifact. Bundle ID `com.phosao.game`.

Chưa thử: workflow chưa chạy; IPA chưa tồn tại; chưa cài trên iPhone.

## 2. Giai đoạn 2 — Nông trại, thời gian, năng lượng, lưu game

Đã làm:
- 1 giờ thật = 1 ngày game, bắt đầu 06:00 ngày 1, 7 ngày = 1 mùa, 4 mùa. Thời tiết nắng / mưa / gió / sương tính theo ngày bằng hàm băm tất định (không cần RNG lưu). Mưa tự tưới cây và làm cá hiếm dễ cắn hơn. Giờ thực dùng cả khi đóng game (tick bù khi mở lại).
- Năng lượng 100, hồi 1 điểm/phút; cuốc/tưới/thu hoạch/câu/đào tốn 1–5; ăn/uống/ngủ hồi nhanh; hết năng lượng vẫn đi và nói chuyện được.
- Nông trại: lưới ô 10×10 m, bắt đầu vùng 4×4 ô quanh gốc toạ độ (6 ô ruộng = 24 luống, 4 ô hồ), nhà gỗ ở ô (3,3). Mở đất kề vùng đang có (giá tăng dần 140 + 35×(số ô − 16)), mở thêm ô hồ +180 xu, tự chọn ô trên bản đồ trang Nông trại, sơn lại ô ruộng/hồ.
- Cây: 5 loại rau (5–30 phút), lúa (2 giờ), 3 loại hoa (1–4 giờ), 2 cây ăn quả (lớn 2 ngày, sau đó ra quả mỗi 8 giờ, giữ gốc) — 11 loại trong `CROPS`. Ghép giống cây ở bù nhìn (tạo giống mới, đổi tên + màu).
- Vật nuôi (7 con trong `ANIMALS`): gà (trứng 1 giờ), bò (sữa 4 giờ), heo (lớn 1 ngày rồi bán) và các con khác; máng ăn, thu hoạch hàng loạt. Máy tưới mua một lần (theo vùng). Thuê người làm 8h/24h/48h (tưới + thu hoạch + cho ăn tự động).
- Lưu game: `src/game/save.ts`, khoá `phosao.save.current`, `SAVE_VERSION = 3`; Capacitor Preferences/Filesystem khi là app, `localStorage` khi web. Tự lưu mỗi 6 giây, khi ẩn màn hình/rời trang, sau thao tác quan trọng. Đọc bản cũ thiếu trường thì bù mặc định (`migrate`). Xuất bản sao lưu `.json` (web: tải xuống; app: ghi vào Documents qua Filesystem) và nhập từ tệp hoặc dán văn bản; bản sao lưu không nhận ra hoặc thiếu dữ liệu game thì bị từ chối. Nhập xong tải lại trang.

Đã thử: test đơn vị cho thời gian (3 ngày/lễ hội/đêm ca nhạc), năng lượng, trồng/tưới/thu hoạch/cây ăn quả, lưu rồi đọc lại, từ chối dữ liệu hỏng, xuất/nhập bản sao lưu. Chơi thử: bảng Nông trại, Hồ cá, Vật nuôi mở đúng.

Chưa thử: lưu/đọc bằng Capacitor trên iOS thật; ghi tệp vào Documents trên iOS; tải tệp sao lưu xuống trên Safari iOS.

## 3. Giai đoạn 3 — Chợ, cửa hàng, khu nhà ở, tùy biến nhân vật

Đã làm:
- Chợ Phố Sao: giá bán mỗi ngày game đổi trong khoảng 70%–140% (tất định theo ngày + món), hiện giá hôm nay và dự báo ngày mai; đài phát thanh đọc dự báo. Bán lẻ/bán cả kho. Hạt bán lại chỉ ~30% giá mua nên không có lãi vô hạn từ hạt.
- Cửa hàng: hạt giống (mở theo mùa/khu), con giống, thức ăn, đồ ăn, vật liệu, quà, hạt lạ (Cây Kẹo), mồi câu, máy tưới, khiên, chó, thuê người, nâng cấp nhà, túi đồ.
- Khu nhà ở 100×80: nhà mình + 12 nhà cư dân, đường nhựa, vỉa hè, hàng rào, sân vườn, đèn, cây, chỗ thú cưng; đêm có đèn cửa.
- Tùy biến nhân vật: giới tính, tên, da, tóc (màu + kiểu), áo, quần, phụ kiện, cánh, biểu cảm, điệu múa, xe cộ/ván trượt (trang trí) — xem ngay trong khu.

Đã thử: test giá chợ trong khoảng, hạt rẻ hơn giá mua, thu hoạch bán ra xu; chơi thử bảng Chợ, Cửa hàng, Nhân vật, ảnh khu nhà ở.

## 4. Giai đoạn 4 — Cư dân, quan hệ, trộm và bảo vệ

Đã làm:
- 20 cư dân (Bác Tư, Cô Mận, Tí Nị, Thầy Lâm, Bé Sương, Hùng Còi + 14 người khác): tên, tuổi, tính cách, sở thích/ghét, lịch sinh hoạt theo giờ, nhà ở, nghề, câu chào theo mức thân. Bé Sương, Cậu Tèo, Bé Na là trẻ em (`adult: false`).
- Quan hệ: nói chuyện, khen, trêu, tặng quà (mỗi ngày 1 lần, đúng sở thích +nhiều, đồ ghét −), hẹn hò/tỏ tình, cầu hôn (có đám cưới), chia tay, kết nghĩa anh chị em, thầy trò, chú cháu, mẹ con, đối thủ. Hẹn hò/cưới **chỉ** với người lớn và không phải vai gia đình/thầy trò (`FAMILY_ROLES`).
- Cư dân nhớ quà, lời nói, chuyện bị trộm → thân thiết tăng/giảm, có dòng tin "Báo Phố Sao".
- Trộm hai chiều: người chơi trộm nhà cư dân vào đêm (ban ngày khó hơn, bị chó nhà họ phát hiện thì bị đuổi); cư dân/Cáo Trộm trộm vườn người chơi — mất tối đa 20% sản lượng chín (làm tròn xuống), không mất vật nuôi, cá giống hiếm hay cây. Khiên 8h/24h/48h và đội chó thuê 1/3 con trong 24h. Mua bằng xu trong game, không nạp tiền thật.

Đã thử: test tặng quà đúng sở thích/ghét, giới hạn 1 lần/ngày, trộm chỉ mất ≤20%, không trộm được cây/vật nuôi, giới hạn quan hệ lãng mạn. Chơi thử bảng Cư dân mở đúng.

Chưa thử: duyệt hết lời thoại từng cư dân trong game; đám cưới/chia tay/thân thiết dài hạn trong game thật (mới test bằng logic).

## 5. Giai đoạn 5 — Hồ cá, câu cá, công viên, thú cưng

Đã làm:
- Hồ cá: cá con lớn theo giờ thật, lai 2 cá trưởng thành ra con mới (tỉ lệ nhỏ ra màu hiếm), bán cá, sổ sưu tầm 10 loài (`FISH`); Cá Đèn Lồng (cá hiếm) thả vào hồ làm hồ phát sáng.
- Câu cá: thả cần → chờ cá cắn → giật đúng lúc → giữ lực kéo (mini game DOM trong `src/minigames.ts`); 3 điểm câu (hồ công viên, biển, Hồ Sao) với bảng cá riêng; cá hiếm dễ cắn hơn khi mưa/đêm.
- Công viên 90×90: hồ lớn có vịt bơi, cây anh đào rụng cánh hoa, đường dạo, đồi, ghế, đèn, sân cỏ; thả diều, picnic, câu cá, cây cổ thụ kể chuyện.
- Thú cưng: mèo/chó đi theo, lớn theo giờ thật, đánh hơi kho báu (tìm vật phẩm ẩn), canh trộm (giảm/đẩy lùi trộm), cuộc thi thú cưng ở công viên.

Đã thử: test lai cá, lớn theo thời gian, câu ra cá, hồ chứa; chơi thử khu công viên, mở bảng Hồ cá.

Chưa thử: chơi trọn mini game câu cá bằng tay trong trình duyệt (mới đọc mã + test logic).

## 6. Giai đoạn 6 — Quán riêng, đài phát thanh, danh tiếng

Đã làm:
- Quán ăn riêng (nhà trên khu phố): 6 công thức nấu từ rau, cá, trứng, sữa, hoa quả; bán cho khách; khách tới theo danh tiếng + khung giờ; bán hàng loạt.
- Đài phát thanh Phố Sao: Thầy Lâm đọc thời tiết, giá chợ ngày mai, tin đồn, sự kiện (lễ hội, đêm ca nhạc).
- Danh tiếng: từ bán hàng, giải thi, quà, bí mật, du khách; dùng để mở khu (cùng với phí xe buýt) và tăng khách quán.
- Báo Phố Sao: mỗi ngày một số mới, tự sinh từ việc đã xảy ra (ai trộm ai, ai thắng giải, ai hẹn hò, bí mật, giá chợ…).

Đã thử: test giá chợ/ngày, danh tiếng, báo; mở bảng Quán ăn, Đài phát thanh, Báo Phố Sao.

## 7. Giai đoạn 7 — Ca nhạc, sàn nhảy, đá bóng, thi câu cá

Đã làm:
- Quán cà phê & sàn nhảy: pha chế theo yêu cầu khách, đấu nhảy (bấm theo nhịp có điểm), đêm ca nhạc mỗi 3 ngày game từ 20:00 (cư dân biểu diễn, người chơi đăng ký biểu diễn), DJ Tí Nị, đèn nhấp nháy theo nhạc; phòng nhạc ẩn sau rèm nhung.
- Sân vận động: sân cỏ 40×25, khán đài, đèn pha, phòng thay đồ, sân khấu; đá bóng 5 đấu 5 **rút gọn** (3 quả sút luân lưu có thủ môn, mini game DOM), thi cổ vũ, biểu diễn sân khấu, tủ đồ (cúp huyền thoại), lễ hội thể thao thứ Bảy ngoài đời (thi câu cá 4 lượt, trúng 3 thắng).
- Bóng chuyền bãi biển: **chưa làm** (theo yêu cầu "làm sau cùng").

Chưa thử: các mini game nhịp/sút luân lưu/cổ vũ bằng tay trong trình duyệt; nhạc nền (chưa nghe được trong môi trường headless).

## 8. Giai đoạn 8 — Khu vui chơi, rừng & mỏ đá, Đảo Sao Đêm, bãi biển

Đã làm:
- Khu vui chơi 80×80: đu quay (chọn toa, toa 13 là bí mật), nhà ma, vòng quay may mắn (chỉ xu, 12 xu/lượt, kỳ vọng < 12), gắp thú, bài repo (High-Low), cờ caro (Tic-tac-toe), trốn tìm, đua xe, vượt chướng ngại, đua xe thú.
- Rừng & mỏ đá 120×120: đường rừng có đèn dọc lối đi, hang (3 tầng khai thác), dựng lều, mỏ quặng (quặng thường, đồng, vàng, pha lê), làng nấm tí hon, sương, chim.
- Đảo Sao Đêm 80×80: đi thuyền từ bến (chỉ mở khi đêm), hồ sao câu cá hiếm, cây phát sáng, đom đóm, sao băng, hứng sao băng, bàn chế đồ phép (pha linh dược), ngọn hải đăng (bí mật), nhà Bé Sương.
- Bãi biển 120×60: biển, cát, cầu gỗ, dừa, dù, sóng, hải âu; câu biển, đào báu vật, đua ván, lâu đài cát, chai thư trôi dạt, Cá Voi Mây (mỗi mùa bay qua, cả phố ra xem, quà rơi).

Đã thử: xem ảnh từng khu trong trình duyệt sau khi sửa lỗi nhóm đồ vật bị kéo về gốc toạ độ; test mở khoá khu.

Chưa thử: từng mini game ở khu vui chơi bằng tay; hành trình chơi hết từ đầu đến khi mở đủ 10 khu (cần nhiều giờ chơi thật — mới test bằng logic).

## 9. Giai đoạn 9 — Cân bằng, âm thanh, hướng dẫn, sửa lỗi, nội dung thêm

Đã làm:
- Sinh vật riêng: Heo Mây (cho ăn đủ thì bay lên rải mưa cho ruộng), Cá Đèn Lồng (cắn đêm mưa, làm hồ phát sáng), Mèo Bưu Tá (đưa thư/quà, đôi khi đưa nhầm làm lộ bí mật), Cây Kẹo (trồng từ hạt lạ, ra quả ngẫu nhiên), Cáo Trộm (ăn trộm của xóm; bắt và thuần thành thú cưng), Cá Voi Mây.
- 10 bí mật (mỗi khu 1) + trò riêng mỗi khu (xem bảng trong `PHOSAO.md`, đã cài trong `panelsPlaces.ts` / `zones*.ts`).
- Âm thanh: nhạc nền tổng hợp WebAudio theo khu/thời gian (êm, cà phê, sàn nhảy, đêm, lễ hội), hiệu ứng (bước chân, xu, thu hoạch, còi xe buýt, mưa, thiên nhiên), bật/tắt riêng nhạc và hiệu ứng trong Cài đặt.
- Hướng dẫn người mới: chuỗi bước (đi, trồng, tưới, thu hoạch, bán, mở đất…), dòng gợi ý ở góc màn hình, bảng Hướng dẫn đầy đủ.
- Cân bằng: không nạp tiền thật; không có cách kiếm xu vô hạn (vòng quay lỗ về kỳ vọng, hạt bán lại rẻ, trộm có trần 20%, quà/thưởng giới hạn theo ngày).

## Sửa lỗi trong phiên dựng đầu (đã kiểm bằng test hoặc ảnh)

1. `parseBackup` nhận mọi JSON có dạng object → nay từ chối tệp không có trường game nào.
2. Cây ăn quả không bao giờ chín lần đầu vì bị "hết nước tưới" giữa lúc lớn, và `ripe` sai ngay khi vừa lớn xong → sửa thời gian giữ ẩm cho cây ăn quả (đủ lần lớn + 1 chu kỳ quả) và điều kiện chín lần đầu.
3. Cư dân Bác Tư ghi "ghét" một món không tồn tại (`cao`) → đổi thành `quang`.
4. `ZoneBuilder.add(nhom)` kéo mọi nhóm đồ vật tự đặt vị trí (cột phát thanh, hải đăng, lều, bàn phép, đu quay…) về gốc toạ độ → sửa `add` chỉ đặt toạ độ khi có truyền vào.
5. Bảng "Lưu & Sao lưu" trắng trơn do render gọi `refresh()` cuối hàm gây đệ quy vô hạn → bỏ lời gọi thừa.
6. Nông trại lúc mới vào trống trơn, hồ / đảo trông như mặt nước → thêm sẵn vài luống rau (có luống chín ngay), đổi màu nền và sương Đảo Sao Đêm, tăng đèn khu Đảo, thêm đường đá + tinh thể từ bến thuyền về hồ.
7. Điểm xuất phát bị che/khuất (hàng cây, dù, cột đèn, biển bảng) ở khu nhà, phố, công viên, biển, vui chơi, sân vận động, rừng → chỉnh lại điểm xuất phát; thêm hai hàng thông + đèn dọc lối đi rừng.
8. Mái giếng ước bị 1 tấm → dựng 2 mái dốc + nóc.
9. Thêm favicon nội tuyến (tránh 1 yêu cầu 404); giảm bóng đổ 2048→1024, giới hạn pixel ratio 1,75, giảm hạt mưa 600→360 để nhẹ hơn.

## Chỗ chưa rõ đã tự chọn cách đơn giản (ghi lại)

- 1 giờ thật = 1 ngày game; ngày bắt đầu 06:00; 7 ngày game/mùa, 4 mùa.
- Lễ hội thể thao = thứ Bảy theo giờ máy (mỗi tuần thật một lần, mở cả ngày).
- Đêm ca nhạc = ngày game chia hết cho 3, từ 20:00 đến hết ngày.
- Tưới nước: rau hợp trong 60% thời gian lớn (tối thiểu 30 phút), cây ăn quả hợp cả lần lớn + một chu kỳ quả; không tưới cây vẫn lớn nhưng chậm 45%; mưa tự tưới.
- Nông trại ban đầu: 4×4 ô 10×10 m; 6 ô ruộng (24 luống) + 4 ô hồ; mỗi luống 1 cây.
- Đá bóng 5v5 rút gọn thành 3 lượt sút luân lưu.
- Xe cộ/ván trượt: chỉ là vật trang trí đi cạnh nhân vật, chưa có vật lý lái.
- "Sổ sưu tầm" cá nằm trong bảng Hồ cá; "sưu tầm" chung nằm ở bảng Bí mật & Sưu tầm.
- Đảo Sao Đêm luôn là ban đêm; vào đảo bằng thuyền ở bến (tính phí như xe buýt, yêu cầu đã mở khoá khu và trời tối).
- Bản lưu cũ thiếu trường mới: tự bù mặc định; bản sao lưu không nhận ra: từ chối kèm thông báo.

## Việc tiếp theo

1. Chạy workflow trên `main` (sau khi gộp nhánh), tải `PhoSao.ipa` ở Releases, tự ký và cài lên iPhone thật.
2. Trên iPhone thật: kiểm cảm ứng joystick + vuốt xoay camera, khung hình trên GPU thật, âm thanh sau lần chạm đầu, lưu/đọc và xuất bản sao lưu vào Documents, khoá màn hình ngang, tai thỏ.
3. Chơi hết từng mini game và mở dần đủ 10 khu để cân bằng thời gian/thu nhập.
4. Làm bóng chuyền bãi biển (phần để "sau cùng").
