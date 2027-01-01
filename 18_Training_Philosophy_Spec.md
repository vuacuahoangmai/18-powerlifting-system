# THE 18 SYSTEM — ĐẶC TẢ TRIẾT LÝ TẬP LUYỆN & LUẬT RULE ENGINE (PHA 2.0)

Tài liệu này khóa chuẩn triết lý tập luyện cho cả **3 nhánh sản phẩm** của **The 18 System**, làm nguồn chân lý duy nhất cho `exercise_library`, `macro-skeleton.ts`, `progression-engine.ts` và quy trình phát hành giáo án hàng tuần của Coach.

---

## 1. Kiến trúc Triết lý 3 Nhánh

| Nhánh (`class_type`) | Triết lý cốt lõi | Thang đo cường độ | Cơ chế tăng tiến tuần |
| :--- | :--- | :--- | :--- |
| **`FITNESS`** | **Renaissance Periodization (RP — Dr. Mike Israetel):** Volume Landmarks (**MEV → MAV → MRV**) + Deload về **MV** | **RIR** (`3 → 2 → 1 → 0`) | Khi hồi phục tốt: tăng **+1 set** (tiến từ MEV lên MAV/MRV, giới hạn trần 6 set/bài) hoặc siết **-1 RIR** / tăng **+1 rep** khi chạm trần volume; chạm Deload giảm 40–50% set về MV & RIR 4. |
| **`STRENGTH_POWER`** | **Westside Barbell (Conjugate)** × **Reactive Training System (RTS — Mike Tuchscherer)** | **RPE / %1RM** (Big 3 & biến thể) + **RIR/RPE** (Repetition Effort) | **Max Effort (ME):** Top Set @ RPE mục tiêu + Fatigue Drop Back-off (`-7.5%` đến `-12.5%`), xoay biến thể bài chính đánh điểm yếu theo chu kỳ. **Dynamic Effort (DE):** giữ tốc độ thanh đòn (`55–70% 1RM`). **Repetition Effort (RE):** bổ trợ xây cơ đúng điểm yếu. Khi hồi phục tốt: tăng **+2.5% / +2.5kg** ở bài chính. |
| **`HYBRID`** | **Concurrent Powerbuilding (RTS × RP):** Lõi sức mạnh Big 5/Big 3 theo **RTS** + Phì đại hình thể theo **RP hạ trần MRV (80–85%)** | **RIR / RPE** (Top Set + Back-off cho Big 3; RIR cho Hypertrophy) | **Đầu buổi (Big 5/Big 3):** 1 Top Set @ RIR 2–3 (RPE 7–8) + Back-off sets (`-10–15%`), khóa trần **9 set Big 3/tuần** ở pha Peak. **Sau buổi (Hypertrophy):** bài máy/tạ đơn đánh vào nhóm cơ thẩm mỹ theo **MEV → MAV → MRV rút gọn** (trần tối đa 4–5 set/bài) để chừa quỹ hồi phục cho CNS. |

---

## 2. Ma trận Autoregulation (`Vitality Score` + `Readiness 1–10`)

Mỗi cuối tuần (Check-in Chủ Nhật), hệ thống đọc đồng thời **2 tín hiệu phục hồi** + **tỷ lệ hoàn thành set tuần trước**:

1. **`FATIGUE_ALERT` (Quá tải / Cần giảm tải ngay):**
   - Điều kiện kích hoạt: `VIT < 55` **HOẶC** `readiness_score <= 4` **HOẶC** bỏ `>= 2` buổi **HOẶC** hoàn thành set `< 70%`.
   - Hành động theo triết lý:
     - **`FITNESS` (RP):** Ưu tiên **cắt 1–2 set** (kéo volume về gần MEV/MV) và nới `+1 RIR`; nếu mỏi nặng (`VIT < 45` hoặc `readiness <= 3`) giảm thêm `5–7.5%` tạ.
     - **`STRENGTH_POWER` (Westside × RTS):** Giảm `7.5%` tạ ở bài chính/ME (hoặc hạ 1 RPE) và cắt 1 set ở bài Repetition Effort.
     - **`HYBRID` (RTS × RP):** Ưu tiên **cắt 1–2 set ở phần bài Hypertrophy trước** để bảo vệ quỹ hồi phục cho Big 3, và giảm `5%` tạ ở bài chính nếu mỏi nặng.
2. **`PROGRESSIVE_OVERLOAD` (Sẵn sàng tăng tiến):**
   - Điều kiện kích hoạt: Không có `FATIGUE_ALERT`, hoàn thành set `>= 85%`, `VIT >= 75` (hoặc chưa check-in), và `readiness_score >= 7` (hoặc chưa nhập).
   - Hành động: Áp đúng quy tắc tăng tiến của từng nhánh ở Bảng 1.
3. **`STABILIZE` (Duy trì ổn định):**
   - Điều kiện: `VIT` trong khoảng `55–74` **HOẶC** `readiness_score` trong khoảng `5–6` **HOẶC** hoàn thành `70–84%`.
   - Hành động: Giữ nguyên mức tạ & số set để củng cố kỹ thuật và thích nghi.

---

## 3. Phân loại trong Thư viện Bài tập (`exercise_library`)

Mỗi bài tập trong `public.exercise_library` được chuẩn hóa theo:
- `muscle_group`: `quads`, `hamstrings`, `glutes`, `chest`, `back`, `shoulders`, `biceps`, `triceps`, `calves`, `core`, `full_body`
- `movement_pattern`: `squat`, `hinge`, `horizontal_push`, `horizontal_pull`, `vertical_push`, `vertical_pull`, `isolation`, `carry_core`
- `effort_tier`:
  - `ME` (Max Effort — Big 3 & biến thể nặng kiểu Westside/RTS)
  - `DE` (Dynamic Effort — bài tốc độ / kỹ thuật)
  - `RE` (Repetition Effort — bổ trợ sửa điểm yếu)
  - `HYPERTROPHY` (Bài phì đại máy/tạ đơn chuẩn RP MEV→MAV→MRV)
- `equipment`: `barbell`, `dumbbell`, `machine`, `cable`, `bodyweight`, `specialty_bar`
- `suitable_classes`: mảng `('FITNESS', 'STRENGTH_POWER', 'HYBRID')`
- `rp_mev_sets`, `rp_mav_sets`, `rp_mrv_sets`: mốc volume tham chiếu theo nhóm cơ/bài cho RP & Hybrid.
- `substitutes`: danh sách tên bài thay thế tương đương (giúp Coach đổi bài nhanh theo thiết bị phòng gym hoặc xoay biến thể Westside).
