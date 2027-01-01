-- The 18 System (18 Training System)
-- Migration 0008: Normalized Exercise Library aligned with 3 Training Philosophies
--   FITNESS: RP Volume Landmarks (MEV -> MAV -> MRV)
--   STRENGTH_POWER: Westside Barbell (Conjugate: ME / DE / RE) x RTS (RPE Autoregulation)
--   HYBRID: Concurrent Powerbuilding (RTS Big 3 x RP Capped MRV)

create table if not exists public.exercise_library (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  muscle_group text not null check (
    muscle_group in (
      'quads', 'hamstrings', 'glutes', 'chest', 'back',
      'shoulders', 'biceps', 'triceps', 'calves', 'core', 'full_body'
    )
  ),
  movement_pattern text not null check (
    movement_pattern in (
      'squat', 'hinge', 'horizontal_push', 'horizontal_pull',
      'vertical_push', 'vertical_pull', 'isolation', 'carry_core'
    )
  ),
  equipment text not null check (
    equipment in ('barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'specialty_bar')
  ),
  effort_tier text not null check (effort_tier in ('ME', 'DE', 'RE', 'HYPERTROPHY')),
  suitable_classes text[] not null default array['FITNESS', 'STRENGTH_POWER', 'HYBRID']::text[],
  is_big3 boolean not null default false,
  default_metric text not null default 'RIR' check (default_metric in ('RIR', 'RPE_PCT')),
  rp_mev_sets integer check (rp_mev_sets is null or rp_mev_sets >= 0),
  rp_mav_sets integer check (rp_mav_sets is null or rp_mav_sets >= 0),
  rp_mrv_sets integer check (rp_mrv_sets is null or rp_mrv_sets >= 0),
  substitutes text[] not null default '{}'::text[],
  coach_cue text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_exercise_library_muscle_group
  on public.exercise_library (muscle_group);

create index if not exists idx_exercise_library_effort_tier
  on public.exercise_library (effort_tier);

create index if not exists idx_exercise_library_suitable_classes
  on public.exercise_library using gin (suitable_classes);

alter table public.exercise_library enable row level security;

drop policy if exists "exercise_library_select_authenticated" on public.exercise_library;
create policy "exercise_library_select_authenticated"
  on public.exercise_library
  for select
  to authenticated
  using (true);

drop policy if exists "exercise_library_manage_head_coach" on public.exercise_library;
create policy "exercise_library_manage_head_coach"
  on public.exercise_library
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'head_coach'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'head_coach'
    )
  );

-- Seed standardized exercises covering RP (MEV/MAV/MRV), Westside (ME/DE/RE) x RTS, and Hybrid
insert into public.exercise_library (
  name, muscle_group, movement_pattern, equipment, effort_tier,
  suitable_classes, is_big3, default_metric,
  rp_mev_sets, rp_mav_sets, rp_mrv_sets, substitutes, coach_cue
)
values
  -- BIG 3 & WESTSIDE/RTS MAX EFFORT (ME)
  ('Competition Squat', 'quads', 'squat', 'barbell', 'ME', array['STRENGTH_POWER','HYBRID'], true, 'RPE_PCT', 6, 12, 16, array['High-Bar Squat','Pause Squat','Safety Bar Squat'], 'Gồng chặt core 360 độ, kiểm soát xuống sâu đạt chuẩn depth.'),
  ('Pause Squat', 'quads', 'squat', 'barbell', 'ME', array['STRENGTH_POWER'], false, 'RPE_PCT', 4, 8, 12, array['Pin Squat','Box Squat','Competition Squat'], 'Dừng 2 giây ở đáy giữ nguyên độ căng, không thả lỏng lưng dưới.'),
  ('Box Squat', 'glutes', 'squat', 'barbell', 'ME', array['STRENGTH_POWER'], false, 'RPE_PCT', 4, 8, 12, array['Pause Squat','Safety Bar Squat'], 'Đẩy hông về sau chạm hộp kiểm soát, bật nổ từ hông.'),
  ('Competition Bench Press', 'chest', 'horizontal_push', 'barbell', 'ME', array['STRENGTH_POWER','HYBRID'], true, 'RPE_PCT', 8, 14, 20, array['Close-Grip Bench Press','Spoto Press','Larsen Press'], 'Ép bả vai chặt xuống ghế, chạm ngực có kiểm soát rồi đẩy theo đường cong về mặt.'),
  ('Spoto Press', 'chest', 'horizontal_push', 'barbell', 'ME', array['STRENGTH_POWER'], false, 'RPE_PCT', 6, 10, 14, array['Pause Bench Press','Larsen Press'], 'Dừng thanh đòn cách ngực 2–3cm trong 1–2 giây để sửa điểm yếu đáy.'),
  ('Close-Grip Bench Press', 'triceps', 'horizontal_push', 'barbell', 'ME', array['STRENGTH_POWER','HYBRID'], false, 'RPE_PCT', 6, 10, 14, array['Pin Press','Weighted Dip'], 'Nắm hẹp ngang vai, ép khuỷu tay sát thân tăng lực lockout.'),
  ('Competition Deadlift', 'hamstrings', 'hinge', 'barbell', 'ME', array['STRENGTH_POWER','HYBRID'], true, 'RPE_PCT', 4, 8, 12, array['Pause Deadlift','Deficit Deadlift','Block Pull'], 'Kéo căng slack thanh đòn, khóa lats trước khi đạp sàn.'),
  ('Pause Deadlift', 'hamstrings', 'hinge', 'barbell', 'ME', array['STRENGTH_POWER'], false, 'RPE_PCT', 4, 6, 10, array['Deficit Deadlift','Competition Deadlift'], 'Dừng 1–2 giây ngay dưới gối giữ lưng trung lập tuyệt đối.'),
  ('Deficit Deadlift', 'hamstrings', 'hinge', 'barbell', 'ME', array['STRENGTH_POWER'], false, 'RPE_PCT', 4, 6, 10, array['Pause Deadlift','Romanian Deadlift (DB/BB)'], 'Đứng trên bục 3–5cm, kiên nhẫn đạp đùi thoát sàn.'),

  -- WESTSIDE DYNAMIC EFFORT (DE)
  ('Speed Squat (DE)', 'quads', 'squat', 'barbell', 'DE', array['STRENGTH_POWER'], false, 'RPE_PCT', 6, 10, 12, array['Box Squat','Competition Squat'], '55–65% 1RM, ưu tiên tốc độ thanh đòn tối đa, nghỉ 45–60 giây giữa set.'),
  ('Speed Bench (DE)', 'chest', 'horizontal_push', 'barbell', 'DE', array['STRENGTH_POWER'], false, 'RPE_PCT', 6, 10, 12, array['Competition Bench Press','Close-Grip Bench Press'], '55–65% 1RM, đổi 3 độ rộng tay cầm, đẩy bùng nổ dứt khoát.'),
  ('Speed Deadlift (DE)', 'hamstrings', 'hinge', 'barbell', 'DE', array['STRENGTH_POWER'], false, 'RPE_PCT', 4, 8, 10, array['Competition Deadlift'], '60–70% 1RM, thực hiện các single/double sạch kỹ thuật với tốc độ cao.'),

  -- RP HYPERTROPHY & REPETITION EFFORT (RE)
  ('Incline Dumbbell Bench Press', 'chest', 'horizontal_push', 'dumbbell', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 8, 14, 20, array['Flat Machine Chest Press','Incline Machine Press'], 'Hạ tạ có kiểm soát 2–3 giây, giãn sâu cơ ngực trên.'),
  ('Flat Machine Chest Press', 'chest', 'horizontal_push', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 8, 14, 20, array['Incline Dumbbell Bench Press','Dumbbell Bench Press'], 'Đẩy dứt khoát theo quỹ đạo máy, không nhấc vai khỏi đệm.'),
  ('Pec Deck Fly', 'chest', 'isolation', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 8, 14, 20, array['Cable Chest Fly'], 'Giãn sâu ngực mỗi rep, giữ khuỷu tay hơi cong cố định.'),
  ('Chest-Supported Machine Row', 'back', 'horizontal_pull', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 10, 16, 22, array['Seated Cable Row','Barbell Row'], 'Ép ngực vào đệm, kéo khuỷu tay hướng hông và siết lưng giữa 1 giây.'),
  ('Lat Pulldown (Wide Grip)', 'back', 'vertical_pull', 'cable', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 10, 16, 22, array['Pull-Up / Assisted Pull-Up','Single-Arm Lat Pulldown'], 'Kéo thanh đòn về ngực trên, giữ thân người ổn định không đung đưa.'),
  ('Seated Cable Row', 'back', 'horizontal_pull', 'cable', 'RE', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 10, 16, 22, array['Chest-Supported Machine Row','Barbell Row'], 'Giữ lưng thẳng, kéo tay cầm về bụng dưới, mở hết bả vai lúc trả tạ.'),
  ('Barbell Row', 'back', 'horizontal_pull', 'barbell', 'RE', array['STRENGTH_POWER','HYBRID'], false, 'RIR', 8, 14, 18, array['Chest-Supported Machine Row','Pendlay Row'], 'Gập hông chắc chắn, kéo thanh đòn về rốn tăng dày lưng trên hỗ trợ Deadlift.'),
  ('Overhead Press (Barbell)', 'shoulders', 'vertical_push', 'barbell', 'RE', array['HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 12, 16, array['Seated Dumbbell Shoulder Press'], 'Siết mông và core, đẩy thanh đòn thẳng qua đỉnh đầu.'),
  ('Seated Dumbbell Shoulder Press', 'shoulders', 'vertical_push', 'dumbbell', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 6, 12, 16, array['Machine Shoulder Press','Overhead Press (Barbell)'], 'Đặt ghế dốc 75–80 độ, không ưỡn lưng dưới quá mức.'),
  ('Cable Lateral Raise', 'shoulders', 'isolation', 'cable', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 8, 16, 22, array['Dumbbell Lateral Raise','Machine Lateral Raise'], 'Đưa tạ sang ngang theo mặt phẳng xương bả vai, không nhún cầu vai.'),
  ('Cable Face Pull', 'shoulders', 'horizontal_pull', 'cable', 'RE', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 8, 14, 20, array['Rear Delt Fly'], 'Kéo dây về ngang trán và xoay ngoài vai cuối nhịp.'),
  ('Hack Squat / Leg Press', 'quads', 'squat', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 8, 14, 20, array['Pendulum Squat','Bulgarian Split Squat'], 'Xuống sâu hết biên độ cổ chân không nhấc gót, bám sát lưng vào đệm.'),
  ('Romanian Deadlift (DB/BB)', 'hamstrings', 'hinge', 'barbell', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 12, 16, array['Stiff-Leg Deadlift','45-Degree Back Extension'], 'Đẩy hông ra sau, cảm nhận căng sâu gân kheo, giữ cột sống trung lập.'),
  ('Bulgarian Split Squat', 'glutes', 'squat', 'dumbbell', 'RE', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 12, 16, array['Walking Lunge','Hack Squat / Leg Press'], 'Hơi ngả thân nhẹ để kích hoạt mông và đùi trước, giữ gối đi thẳng theo mũi chân.'),
  ('Leg Extension', 'quads', 'isolation', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 8, 14, 20, array['Sissy Squat'], 'Kiểm soát nhịp hạ, siết chặt đùi trước 1 giây ở đỉnh.'),
  ('Seated Leg Curl', 'hamstrings', 'isolation', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 12, 16, array['Lying Leg Curl'], 'Khóa chặt đùi vào đệm giữ, kéo hết biên độ về phía sau.'),
  ('Standing Calf Raise', 'calves', 'isolation', 'machine', 'HYPERTROPHY', array['FITNESS','HYBRID'], false, 'RIR', 8, 14, 20, array['Seated Calf Raise','Leg Press Calf Raise'], 'Dừng 1–2 giây ở đáy để giãn tối đa bắp chân trước khi nhón lên.'),
  ('EZ-Bar Bicep Curl', 'biceps', 'isolation', 'barbell', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 8, 14, 20, array['Incline Dumbbell Curl','Cable Bicep Curl'], 'Cố định khuỷu tay sát thân người, không lắc lưng mượn đà.'),
  ('Rope Tricep Pushdown', 'triceps', 'isolation', 'cable', 'HYPERTROPHY', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 12, 18, array['Overhead Cable Tricep Extension','Skullcrusher'], 'Giữ khuỷu tay cố định, tách hai đầu dây dứt khoát ở điểm cuối.'),
  ('Hanging Leg Raise', 'core', 'carry_core', 'bodyweight', 'RE', array['FITNESS','HYBRID','STRENGTH_POWER'], false, 'RIR', 6, 10, 16, array['Cable Crunch','Ab Wheel Rollout'], 'Cuộn xương chậu lên trên thay vì chỉ đá chân, kiểm soát nhịp hạ.')
on conflict (name) do nothing;
