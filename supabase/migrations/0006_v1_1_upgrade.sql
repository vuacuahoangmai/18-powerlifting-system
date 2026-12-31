-- 18 Powerlifting - "THE SYSTEM" Coaching Platform
-- Migration 0006: V1.1 Final Upgrade (Themes, Weekly EXP Pool, Daily/System Quests, Check-in Readiness & GMT+7 Auto-Deadline)

-- ==========================================
-- 1. SCHEMA EXTENSIONS (NON-DESTRUCTIVE)
-- ==========================================

-- Profiles: theme, discipline multiplier, daily streak, initial metrics
alter table public.profiles
  add column if not exists theme_preference text not null default 'miami_vice',
  add column if not exists discipline_rate numeric(5,2) not null default 100,
  add column if not exists streak_days integer not null default 0,
  add column if not exists last_streak_date date,
  add column if not exists starting_bodyweight_kg numeric(5,2),
  add column if not exists focus_measurement_cm numeric(5,1),
  add column if not exists focus_measurement_label text not null default 'Vòng eo',
  add column if not exists fitness_test_pr text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_theme_preference_check'
  ) then
    alter table public.profiles
      add constraint profiles_theme_preference_check
      check (theme_preference in ('miami_vice', 'system_dark', 'system_light'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_discipline_rate_check'
  ) then
    alter table public.profiles
      add constraint profiles_discipline_rate_check
      check (discipline_rate >= 0 and discipline_rate <= 100);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'profiles_streak_days_check'
  ) then
    alter table public.profiles
      add constraint profiles_streak_days_check
      check (streak_days >= 0);
  end if;
end $$;

-- Onboarding submissions: initial measurements & fitness test PR
alter table public.onboarding_submissions
  add column if not exists focus_measurement_cm numeric(5,1),
  add column if not exists focus_measurement_label text default 'Vòng eo',
  add column if not exists fitness_test_pr text;

-- Weekly check-ins: readiness score (1-10) & weekly focus measurement
alter table public.weekly_checkins
  add column if not exists readiness_score integer,
  add column if not exists focus_measurement_cm numeric(5,1),
  add column if not exists fitness_test_pr text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'weekly_checkins_readiness_check'
  ) then
    alter table public.weekly_checkins
      add constraint weekly_checkins_readiness_check
      check (readiness_score is null or (readiness_score between 1 and 10));
  end if;
end $$;

-- XP ledger: Weekly EXP Pool transparency (base_xp * discipline_multiplier = final_xp)
alter table public.xp_ledger
  add column if not exists base_xp integer not null default 0,
  add column if not exists discipline_multiplier numeric(4,2) not null default 1.00,
  add column if not exists final_xp integer not null default 0,
  add column if not exists week_key text not null default to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'IYYY-"W"IW');

-- Backfill existing xp_ledger rows safely
update public.xp_ledger
set base_xp = xp_delta,
    discipline_multiplier = 1.00,
    final_xp = xp_delta
where final_xp = 0 and xp_delta <> 0;

-- Expand xp_ledger source_type check constraint to include daily_quest & system_quest
alter table public.xp_ledger drop constraint if exists xp_ledger_source_type_check;
alter table public.xp_ledger
  add constraint xp_ledger_source_type_check check (
    source_type in (
      'awakening_bonus',
      'set_log',
      'workout_complete',
      'weekly_checkin',
      'progress_photos',
      'daily_quest',
      'system_quest',
      'pr_bonus',
      'streak_bonus',
      'penalty_deduction',
      'penalty_recovery'
    )
  );

create index if not exists xp_ledger_hunter_week_source_idx
  on public.xp_ledger (hunter_id, week_key, source_type);

-- Backfill starting metrics on existing profiles from latest onboarding_submissions
update public.profiles p
set starting_bodyweight_kg = coalesce(p.starting_bodyweight_kg, s.bodyweight_kg),
    focus_measurement_cm = coalesce(p.focus_measurement_cm, s.focus_measurement_cm),
    focus_measurement_label = coalesce(nullif(s.focus_measurement_label, ''), p.focus_measurement_label),
    fitness_test_pr = coalesce(p.fitness_test_pr, s.fitness_test_pr)
from (
  select distinct on (hunter_id)
    hunter_id, bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr
  from public.onboarding_submissions
  order by hunter_id, created_at desc
) s
where p.id = s.hunter_id
  and p.starting_bodyweight_kg is null;

-- ==========================================
-- 2. NEW TABLES: DAILY QUESTS & SYSTEM QUESTS
-- ==========================================

create table if not exists public.daily_quests (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  target_label text,
  sort_order integer not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists daily_quests_hunter_idx on public.daily_quests (hunter_id, is_active, sort_order);

create table if not exists public.daily_quest_logs (
  id uuid primary key default gen_random_uuid(),
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  daily_quest_id uuid not null references public.daily_quests(id) on delete cascade,
  quest_date date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  is_completed boolean not null default true,
  completed_at timestamptz not null default now(),
  unique (hunter_id, daily_quest_id, quest_date)
);

create index if not exists daily_quest_logs_hunter_date_idx on public.daily_quest_logs (hunter_id, quest_date desc);
create index if not exists daily_quest_logs_quest_idx on public.daily_quest_logs (daily_quest_id);

create table if not exists public.system_quests (
  id uuid primary key default gen_random_uuid(),
  class_type text not null check (class_type in ('FITNESS', 'STRENGTH_POWER', 'HYBRID')),
  week_number integer check (week_number is null or (week_number between 1 and 16)),
  title text not null,
  description text not null,
  xp_base integer not null default 75 check (xp_base between 10 and 150),
  due_date date,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists system_quests_class_active_idx on public.system_quests (class_type, is_active, created_at desc);
create index if not exists system_quests_created_by_idx on public.system_quests (created_by);

create table if not exists public.system_quest_completions (
  id uuid primary key default gen_random_uuid(),
  system_quest_id uuid not null references public.system_quests(id) on delete cascade,
  hunter_id uuid not null references public.profiles(id) on delete cascade,
  note text,
  completed_at timestamptz not null default now(),
  unique (system_quest_id, hunter_id)
);

create index if not exists system_quest_completions_hunter_idx on public.system_quest_completions (hunter_id, completed_at desc);
create index if not exists system_quest_completions_quest_idx on public.system_quest_completions (system_quest_id);

-- Enable RLS & Policies for new tables
alter table public.daily_quests enable row level security;
alter table public.daily_quest_logs enable row level security;
alter table public.system_quests enable row level security;
alter table public.system_quest_completions enable row level security;

-- daily_quests
create policy "daily_quests_select_auth" on public.daily_quests
  for select to authenticated
  using (hunter_id is null or hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "daily_quests_manage_head_coach" on public.daily_quests
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "daily_quests_update_head_coach" on public.daily_quests
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "daily_quests_delete_head_coach" on public.daily_quests
  for delete to authenticated
  using ((select private.is_head_coach()));

-- daily_quest_logs
create policy "daily_logs_select_self_or_coach" on public.daily_quest_logs
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "daily_logs_insert_self" on public.daily_quest_logs
  for insert to authenticated
  with check (hunter_id = (select auth.uid()));

create policy "daily_logs_delete_self" on public.daily_quest_logs
  for delete to authenticated
  using (hunter_id = (select auth.uid()));

-- system_quests
create policy "system_quests_select_auth" on public.system_quests
  for select to authenticated
  using (
    (select private.is_coach())
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and (p.class_type = system_quests.class_type or p.class_type is null)
    )
  );

create policy "system_quests_insert_head_coach" on public.system_quests
  for insert to authenticated
  with check ((select private.is_head_coach()));

create policy "system_quests_update_head_coach" on public.system_quests
  for update to authenticated
  using ((select private.is_head_coach()))
  with check ((select private.is_head_coach()));

create policy "system_quests_delete_head_coach" on public.system_quests
  for delete to authenticated
  using ((select private.is_head_coach()));

-- system_quest_completions
create policy "system_completions_select_self_or_coach" on public.system_quest_completions
  for select to authenticated
  using (hunter_id = (select auth.uid()) or (select private.is_coach()));

create policy "system_completions_insert_self" on public.system_quest_completions
  for insert to authenticated
  with check (hunter_id = (select auth.uid()));

-- ==========================================
-- 3. SEED DEFAULT DAILY QUESTS & SYSTEM QUESTS (2x/WEEK PER CLASS)
-- ==========================================

insert into public.daily_quests (hunter_id, title, description, target_label, sort_order)
select null, v.title, v.description, v.target_label, v.sort_order
from (values
  ('Ngủ đủ giấc & phục hồi', 'Đảm bảo ngủ đủ 7–8 tiếng để tối ưu chỉ số Vitality và khả năng tăng tạ.', '7–8 giờ', 1),
  ('Dinh dưỡng & Bù nước', 'Đạt đủ lượng Protein mục tiêu và uống tối thiểu 2.5L nước trong ngày.', 'Đủ Protein + 2.5L', 2),
  ('Vận động nền (NEAT)', 'Duy trì hoạt động thể chất nhẹ ngoài buổi tập chính để hỗ trợ trao đổi chất.', '8.000 bước', 3),
  ('Theo dõi tập luyện', 'Ghi chép đầy đủ buổi tập hoặc thực hiện giãn cơ phục hồi ngày nghỉ.', '100% Kỷ luật', 4)
) as v(title, description, target_label, sort_order)
where not exists (select 1 from public.daily_quests where hunter_id is null);

insert into public.system_quests (class_type, week_number, title, description, xp_base)
select v.class_type, null, v.title, v.description, 75
from (values
  ('FITNESS', 'Nhiệm vụ Hệ thống #1: Kiểm soát Tempo & Mind-Muscle', 'Trong buổi tập tiếp theo, giữ pha hạ tạ đủ 3 giây cho toàn bộ các bài cô lập và gửi phản hồi cảm nhận cơ cho Coach.', 75),
  ('FITNESS', 'Nhiệm vụ Hệ thống #2: Check-in vòng đo & NEAT Boost', 'Hoàn thành 10.000 bước trong 1 ngày nghỉ và cập nhật số đo vòng trọng tâm chính xác vào sáng sớm.', 75),
  ('STRENGTH_POWER', 'Nhiệm vụ Hệ thống #1: Quay video Top Set bài chính gửi Zalo', 'Quay 1 góc ngang 45° cho top set Squat hoặc Bench Press tuần này và gửi lên Zalo để Coach check kỹ thuật.', 75),
  ('STRENGTH_POWER', 'Nhiệm vụ Hệ thống #2: Kích hoạt Core & Độ ổn định Brace', 'Thực hiện thêm 3 set Plank / Deadbug kiểm soát nhịp thở trước buổi Deadlift hoặc Squat.', 75),
  ('HYBRID', 'Nhiệm vụ Hệ thống #1: Đồng bộ kỹ thuật Big 3 & Hypertrophy', 'Quay video 1 set Big 3 chính trong tuần gửi Coach qua Zalo, đồng thời giữ thời gian nghỉ ≤ 90s cho các bài bổ trợ.', 75),
  ('HYBRID', 'Nhiệm vụ Hệ thống #2: Sức bền & Phục hồi chủ động', 'Hoàn thành 20 phút Zone 2 Cardio hoặc 15 phút mobility hông/vai sau buổi tập.', 75)
) as v(class_type, title, description)
where not exists (select 1 from public.system_quests);

-- ==========================================
-- 4. UPDATE TRIGGERS & INTERNAL EXP ENGINE (WEEKLY POOL 1000 BASE XP)
-- ==========================================

create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('app.trusted_rpc', true) = 'true'
     or current_user in ('postgres', 'supabase_admin')
     or private.is_head_coach() then
    new.updated_at := now();
    return new;
  end if;

  if new.role is distinct from old.role
     or new.class_type is distinct from old.class_type
     or new.current_level is distinct from old.current_level
     or new.current_xp is distinct from old.current_xp
     or new.season_xp is distinct from old.season_xp
     or new.current_rank is distinct from old.current_rank
     or new.streak_weeks is distinct from old.streak_weeks
     or new.streak_days is distinct from old.streak_days
     or new.last_streak_date is distinct from old.last_streak_date
     or new.discipline_rate is distinct from old.discipline_rate
     or new.is_in_penalty_zone is distinct from old.is_in_penalty_zone
     or new.penalty_reason is distinct from old.penalty_reason
     or new.onboarding_status is distinct from old.onboarding_status then
    raise exception 'Permission denied: protected system fields cannot be modified directly'
      using errcode = '42501';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_awakening jsonb;
  v_full_name text;
  v_class text;
  v_bw numeric(5,2);
  v_focus_cm numeric(5,1);
  v_focus_label text;
  v_fit_pr text;
begin
  v_awakening := new.raw_user_meta_data->'awakening';
  v_full_name := coalesce(
    nullif(trim(v_awakening->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, 'hunter'), '@', 1)
  );
  v_class := v_awakening->>'desired_class';
  if v_class not in ('FITNESS', 'STRENGTH_POWER', 'HYBRID') then
    v_class := null;
  end if;

  v_bw := nullif(v_awakening->>'bodyweight_kg', '')::numeric;
  v_focus_cm := nullif(v_awakening->>'focus_measurement_cm', '')::numeric;
  v_focus_label := coalesce(nullif(trim(v_awakening->>'focus_measurement_label'), ''), 'Vòng eo');
  v_fit_pr := nullif(trim(v_awakening->>'fitness_test_pr'), '');

  insert into public.profiles (
    id, role, full_name, class_type, onboarding_status,
    starting_bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr
  )
  values (
    new.id, 'hunter', v_full_name, v_class,
    case when v_awakening is not null then 'pending' else 'none' end,
    v_bw, v_focus_cm, v_focus_label, v_fit_pr
  )
  on conflict (id) do nothing;

  if v_awakening is not null and v_class is not null then
    insert into public.onboarding_submissions (
      hunter_id, full_name, email, phone_zalo, age, gender, height_cm,
      bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr,
      desired_class, training_days_per_week,
      squat_1rm_kg, bench_1rm_kg, deadlift_1rm_kg, experience_level, goals_note, injury_history, status
    )
    values (
      new.id, v_full_name,
      coalesce(new.email, v_awakening->>'email', ''),
      nullif(trim(v_awakening->>'phone_zalo'), ''),
      nullif(v_awakening->>'age', '')::integer,
      nullif(v_awakening->>'gender', ''),
      nullif(v_awakening->>'height_cm', '')::numeric,
      coalesce(v_bw, 65),
      v_focus_cm,
      v_focus_label,
      v_fit_pr,
      v_class,
      coalesce(nullif(v_awakening->>'training_days_per_week', '')::integer, 4),
      nullif(v_awakening->>'squat_1rm_kg', '')::numeric,
      nullif(v_awakening->>'bench_1rm_kg', '')::numeric,
      nullif(v_awakening->>'deadlift_1rm_kg', '')::numeric,
      coalesce(nullif(v_awakening->>'experience_level', ''), 'beginner'),
      nullif(trim(v_awakening->>'goals_note'), ''),
      nullif(trim(v_awakening->>'injury_history'), ''),
      'pending'
    );
  end if;

  return new;
end;
$$;

-- Updated award_xp: applies discipline_rate multiplier & records base_xp / multiplier / final_xp
create or replace function private.award_xp(
  p_hunter_id uuid,
  p_source_type text,
  p_source_ref_id text,
  p_xp_delta integer,
  p_description text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted_id uuid;
  v_base_xp integer := p_xp_delta;
  v_disc_rate numeric(5,2);
  v_multiplier numeric(4,2);
  v_final_xp integer;
  v_total_xp integer;
  v_season_xp integer;
  v_lvl integer;
  v_rank text;
  v_month text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM');
  v_week_key text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'IYYY-"W"IW');
begin
  select coalesce(discipline_rate, 100) into v_disc_rate
  from public.profiles where id = p_hunter_id;

  v_multiplier := round((coalesce(v_disc_rate, 100) / 100.0)::numeric, 2);
  v_final_xp := round(v_base_xp::numeric * v_multiplier)::integer;

  if p_source_ref_id is not null then
    insert into public.xp_ledger (
      hunter_id, source_type, source_ref_id, xp_delta, base_xp, discipline_multiplier, final_xp, description, season_month, week_key
    )
    values (
      p_hunter_id, p_source_type, p_source_ref_id, v_final_xp, v_base_xp, v_multiplier, v_final_xp, p_description, v_month, v_week_key
    )
    on conflict (hunter_id, source_type, source_ref_id) where source_ref_id is not null
    do nothing
    returning id into v_inserted_id;

    if v_inserted_id is null then
      return 0;
    end if;
  else
    insert into public.xp_ledger (
      hunter_id, source_type, source_ref_id, xp_delta, base_xp, discipline_multiplier, final_xp, description, season_month, week_key
    )
    values (
      p_hunter_id, p_source_type, null, v_final_xp, v_base_xp, v_multiplier, v_final_xp, p_description, v_month, v_week_key
    );
  end if;

  select
    greatest(0, coalesce(sum(final_xp), 0))::integer,
    greatest(0, coalesce(sum(final_xp) filter (where season_month = v_month), 0))::integer
  into v_total_xp, v_season_xp
  from public.xp_ledger
  where hunter_id = p_hunter_id;

  select lvl, rank_code into v_lvl, v_rank from private.calculate_level_and_rank(v_total_xp);

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set
    current_xp = v_total_xp,
    season_xp = v_season_xp,
    current_level = v_lvl,
    current_rank = v_rank,
    updated_at = now()
  where id = p_hunter_id;

  return v_final_xp;
end;
$$;

-- ==========================================
-- 5. UPDATED PUBLIC RPCs (FAIR WEEKLY EXP POOL + STREAK DAYS + GMT+7 CHECK-IN)
-- ==========================================

-- A. Leaderboard: Uses full_name (no hunter_alias), monthly reset by GMT+7 season_month
create or replace function public.get_leaderboard(p_month text default null)
returns table (
  rank_position bigint,
  is_self boolean,
  display_name text,
  class_type text,
  current_level integer,
  current_rank text,
  month_xp integer,
  total_xp integer,
  streak_weeks integer,
  active_title text,
  total_hunters bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_month text := coalesce(nullif(p_month, ''), to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'));
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  return query
  with month_scores as (
    select
      l.hunter_id,
      greatest(0, coalesce(sum(l.final_xp), 0))::integer as m_xp
    from public.xp_ledger l
    where l.season_month = v_month
    group by l.hunter_id
  ),
  ranked as (
    select
      p.id,
      (p.id = v_uid) as is_self,
      case
        when p.is_leaderboard_public then coalesce(nullif(trim(p.full_name), ''), 'Học viên')
        else 'Hunter #' || upper(substr(replace(p.id::text, '-', ''), 1, 4))
      end as display_name,
      p.class_type,
      p.current_level,
      p.current_rank,
      coalesce(ms.m_xp, 0) as month_xp,
      p.current_xp as total_xp,
      p.streak_days as streak_weeks,
      p.active_title
    from public.profiles p
    left join month_scores ms on ms.hunter_id = p.id
    where p.role = 'hunter' and p.onboarding_status = 'approved'
  )
  select
    row_number() over (order by r.month_xp desc, r.total_xp desc, r.current_level desc, r.id) as rank_position,
    r.is_self,
    r.display_name,
    r.class_type,
    r.current_level,
    r.current_rank,
    r.month_xp,
    r.total_xp,
    r.streak_weeks,
    r.active_title,
    count(*) over () as total_hunters
  from ranked r
  order by rank_position;
end;
$$;

revoke execute on function public.get_leaderboard(text) from public, anon;
grant execute on function public.get_leaderboard(text) to authenticated;

-- B. Record Exercise Set (Proportional Weekly Pool: 400 base EXP across sets in week)
create or replace function public.record_exercise_set(
  p_workout_exercise_id uuid,
  p_set_number integer,
  p_weight numeric,
  p_reps integer,
  p_rir_rpe numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_exercise_name text;
  v_week_id uuid;
  v_e1rm numeric(6,2);
  v_prev_best numeric(6,2);
  v_is_pr boolean := false;
  v_xp_gained integer := 0;
  v_pr_count integer := 0;
  v_total_sets integer := 0;
  v_logged_sets integer := 0;
  v_target_pool integer := 0;
  v_already_awarded integer := 0;
  v_delta_base integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select we.exercise_name, wk.program_week_id
  into v_exercise_name, v_week_id
  from public.workout_exercises we
  join public.workouts wk on wk.id = we.workout_id
  join public.program_weeks pw on pw.id = wk.program_week_id
  join public.program_cycles pc on pc.id = pw.cycle_id
  where we.id = p_workout_exercise_id
    and pc.hunter_id = v_uid
    and pw.status in ('published', 'completed');

  if v_exercise_name is null then
    raise exception 'Quest exercise not accessible' using errcode = '42501';
  end if;

  if p_reps <= 0 or p_weight <= 0 then
    v_e1rm := 0;
  elsif p_reps = 1 then
    v_e1rm := round(p_weight, 2);
  else
    v_e1rm := round(p_weight * (1.0 + p_reps::numeric / 30.0), 2);
  end if;

  select coalesce(max(el.e1rm), 0)
  into v_prev_best
  from public.exercise_logs el
  join public.workout_exercises we on we.id = el.workout_exercise_id
  where el.hunter_id = v_uid
    and lower(we.exercise_name) = lower(v_exercise_name)
    and not (el.workout_exercise_id = p_workout_exercise_id and el.set_number = p_set_number);

  if v_e1rm > 0 and v_prev_best > 0 and v_e1rm > v_prev_best then
    v_is_pr := true;
  end if;

  insert into public.exercise_logs (
    workout_exercise_id, hunter_id, set_number, actual_weight, actual_reps, actual_rir_rpe, e1rm, is_pr
  )
  values (
    p_workout_exercise_id, v_uid, p_set_number, p_weight, p_reps, p_rir_rpe, v_e1rm, v_is_pr
  )
  on conflict (workout_exercise_id, hunter_id, set_number) do update
  set actual_weight = excluded.actual_weight,
      actual_reps = excluded.actual_reps,
      actual_rir_rpe = excluded.actual_rir_rpe,
      e1rm = excluded.e1rm,
      is_pr = excluded.is_pr,
      created_at = now();

  -- Normalized Weekly Pool (400 base EXP for logging sets across the week, regardless of 3-day or 5-day split)
  select coalesce(sum(we.target_sets), 1)
  into v_total_sets
  from public.workout_exercises we
  join public.workouts wk on wk.id = we.workout_id
  where wk.program_week_id = v_week_id;

  select count(*)
  into v_logged_sets
  from public.exercise_logs el
  join public.workout_exercises we on we.id = el.workout_exercise_id
  join public.workouts wk on wk.id = we.workout_id
  where wk.program_week_id = v_week_id
    and el.hunter_id = v_uid;

  v_target_pool := least(400, floor(400.0 * v_logged_sets::numeric / greatest(1, v_total_sets))::integer);

  select coalesce(sum(base_xp), 0)::integer
  into v_already_awarded
  from public.xp_ledger
  where hunter_id = v_uid
    and source_type = 'set_log'
    and source_ref_id like ('week:' || v_week_id::text || ':%');

  v_delta_base := greatest(0, v_target_pool - v_already_awarded);
  if v_delta_base > 0 then
    v_xp_gained := v_xp_gained + private.award_xp(
      v_uid,
      'set_log',
      'week:' || v_week_id::text || ':ex:' || p_workout_exercise_id::text || ':s' || p_set_number::text,
      v_delta_base,
      'Hoàn thành Set ' || p_set_number || ' - ' || v_exercise_name
    );
  end if;

  if v_is_pr then
    select count(*) into v_pr_count
    from public.exercise_logs
    where hunter_id = v_uid and is_pr = true;

    if v_pr_count >= 3 then
      perform private.unlock_title(v_uid, 'LIMIT_BREAKER');
    end if;
  end if;

  return jsonb_build_object(
    'e1rm', v_e1rm,
    'is_pr', v_is_pr,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.record_exercise_set(uuid, integer, numeric, integer, numeric) from public, anon;
grant execute on function public.record_exercise_set(uuid, integer, numeric, integer, numeric) to authenticated;

-- C. Complete Workout Quest (Proportional Weekly Pool: 100 base EXP across workouts in week -> total 500 base EXP for training!)
create or replace function public.complete_workout_quest(p_workout_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_week_id uuid;
  v_cycle_id uuid;
  v_week_num integer;
  v_title text;
  v_total_workouts integer := 1;
  v_done_workouts integer := 0;
  v_target_pool integer := 0;
  v_already_awarded integer := 0;
  v_delta_base integer := 0;
  v_xp_gained integer := 0;
  v_completed_weeks integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select wk.program_week_id, pw.cycle_id, pw.week_number, wk.title
  into v_week_id, v_cycle_id, v_week_num, v_title
  from public.workouts wk
  join public.program_weeks pw on pw.id = wk.program_week_id
  join public.program_cycles pc on pc.id = pw.cycle_id
  where wk.id = p_workout_id
    and pc.hunter_id = v_uid
    and pw.status in ('published', 'completed');

  if v_week_id is null then
    raise exception 'Workout not found or locked' using errcode = '42501';
  end if;

  update public.workouts
  set is_completed = true,
      completed_at = coalesce(completed_at, now())
  where id = p_workout_id;

  select count(*), count(*) filter (where is_completed)
  into v_total_workouts, v_done_workouts
  from public.workouts
  where program_week_id = v_week_id;

  v_target_pool := least(100, floor(100.0 * v_done_workouts::numeric / greatest(1, v_total_workouts))::integer);

  select coalesce(sum(base_xp), 0)::integer
  into v_already_awarded
  from public.xp_ledger
  where hunter_id = v_uid
    and source_type = 'workout_complete'
    and source_ref_id like ('week:' || v_week_id::text || ':%');

  v_delta_base := greatest(0, v_target_pool - v_already_awarded);
  if v_delta_base > 0 then
    v_xp_gained := private.award_xp(
      v_uid,
      'workout_complete',
      'week:' || v_week_id::text || ':wk:' || p_workout_id::text,
      v_delta_base,
      'Hoàn thành buổi tập: ' || v_title
    );
  end if;

  if v_done_workouts = v_total_workouts then
    update public.program_weeks
    set status = 'completed',
        completed_at = coalesce(completed_at, now())
    where id = v_week_id and status = 'published';

    if found then
      perform set_config('app.trusted_rpc', 'true', true);
      update public.profiles
      set streak_weeks = streak_weeks + 1,
          updated_at = now()
      where id = v_uid;

      select count(*) into v_completed_weeks
      from public.program_weeks
      where cycle_id = v_cycle_id and status = 'completed';

      if v_completed_weeks >= 16 then
        perform private.unlock_title(v_uid, 'IRON_WILL');
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'workout_completed', true,
    'week_completed', v_done_workouts = v_total_workouts,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.complete_workout_quest(uuid) from public, anon;
grant execute on function public.complete_workout_quest(uuid) to authenticated;

-- D. Toggle Daily Quest & Update Duolingo-style streak_days + Weekly Pool (200 base EXP/week)
create or replace function public.toggle_daily_quest(
  p_daily_quest_id uuid,
  p_completed boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_week_key text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'IYYY-"W"IW');
  v_total_active integer := 0;
  v_done_today integer := 0;
  v_min_required integer := 1;
  v_goal_met boolean := false;
  v_last_date date;
  v_curr_streak integer;
  v_new_streak integer;
  v_days_met_this_week integer := 0;
  v_target_pool integer := 0;
  v_already_awarded integer := 0;
  v_delta_base integer := 0;
  v_xp_gained integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.daily_quests
    where id = p_daily_quest_id and is_active = true and (hunter_id is null or hunter_id = v_uid)
  ) then
    raise exception 'Daily quest not found' using errcode = '42501';
  end if;

  if p_completed then
    insert into public.daily_quest_logs (hunter_id, daily_quest_id, quest_date, is_completed)
    values (v_uid, p_daily_quest_id, v_today, true)
    on conflict (hunter_id, daily_quest_id, quest_date) do nothing;
  else
    delete from public.daily_quest_logs
    where hunter_id = v_uid
      and daily_quest_id = p_daily_quest_id
      and quest_date = v_today;
  end if;

  select count(*) into v_total_active
  from public.daily_quests
  where is_active = true and (hunter_id is null or hunter_id = v_uid);

  select count(*) into v_done_today
  from public.daily_quest_logs
  where hunter_id = v_uid and quest_date = v_today and is_completed = true;

  v_min_required := greatest(1, least(v_total_active, ceil(v_total_active * 0.75)::integer));
  v_goal_met := v_done_today >= v_min_required;

  select last_streak_date, streak_days
  into v_last_date, v_curr_streak
  from public.profiles
  where id = v_uid;

  if v_goal_met then
    if v_last_date is null then
      v_new_streak := 1;
    elsif v_last_date = v_today then
      v_new_streak := greatest(1, v_curr_streak);
    elsif v_last_date = v_today - 1 then
      v_new_streak := v_curr_streak + 1;
    else
      v_new_streak := 1;
    end if;

    perform set_config('app.trusted_rpc', 'true', true);
    update public.profiles
    set streak_days = v_new_streak,
        last_streak_date = v_today,
        discipline_rate = case when last_streak_date is distinct from v_today then least(100, discipline_rate + 1) else discipline_rate end,
        updated_at = now()
    where id = v_uid;

    if v_new_streak >= 28 then
      perform private.unlock_title(v_uid, 'DISCIPLINE_WARRIOR');
    end if;

    -- Weekly Daily Quest pool (max 200 base EXP across 7 days)
    select count(*) into v_days_met_this_week
    from (
      select quest_date
      from public.daily_quest_logs
      where hunter_id = v_uid
        and to_char(quest_date, 'IYYY-"W"IW') = v_week_key
      group by quest_date
      having count(*) >= v_min_required
    ) d;

    v_target_pool := least(200, floor(200.0 * v_days_met_this_week::numeric / 7.0)::integer);

    select coalesce(sum(base_xp), 0)::integer
    into v_already_awarded
    from public.xp_ledger
    where hunter_id = v_uid
      and source_type = 'daily_quest'
      and week_key = v_week_key;

    v_delta_base := greatest(0, v_target_pool - v_already_awarded);
    if v_delta_base > 0 then
      v_xp_gained := private.award_xp(
        v_uid,
        'daily_quest',
        'daily:' || v_today::text,
        v_delta_base,
        'Nhiệm vụ hàng ngày (' || to_char(v_today, 'DD/MM') || ')'
      );
    end if;
  else
    v_new_streak := v_curr_streak;
  end if;

  return jsonb_build_object(
    'done_today', v_done_today,
    'min_required', v_min_required,
    'goal_met', v_goal_met,
    'streak_days', v_new_streak,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.toggle_daily_quest(uuid, boolean) from public, anon;
grant execute on function public.toggle_daily_quest(uuid, boolean) to authenticated;

-- E. Complete System Quest (2x/week per Class -> max 150 base EXP/week, 75 each)
create or replace function public.complete_system_quest(
  p_system_quest_id uuid,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_title text;
  v_xp_base integer;
  v_week_key text := to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'IYYY-"W"IW');
  v_already_awarded integer := 0;
  v_grant_base integer := 0;
  v_xp_gained integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select title, xp_base into v_title, v_xp_base
  from public.system_quests
  where id = p_system_quest_id and is_active = true;

  if v_title is null then
    raise exception 'System quest not found' using errcode = '42501';
  end if;

  insert into public.system_quest_completions (system_quest_id, hunter_id, note)
  values (p_system_quest_id, v_uid, nullif(trim(p_note), ''))
  on conflict (system_quest_id, hunter_id) do nothing;

  select coalesce(sum(base_xp), 0)::integer
  into v_already_awarded
  from public.xp_ledger
  where hunter_id = v_uid
    and source_type = 'system_quest'
    and week_key = v_week_key;

  v_grant_base := greatest(0, least(v_xp_base, 150 - v_already_awarded));
  if v_grant_base > 0 then
    v_xp_gained := private.award_xp(
      v_uid,
      'system_quest',
      p_system_quest_id::text,
      v_grant_base,
      'Nhiệm vụ Hệ thống: ' || v_title
    );
  end if;

  return jsonb_build_object(
    'completed', true,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.complete_system_quest(uuid, text) from public, anon;
grant execute on function public.complete_system_quest(uuid, text) to authenticated;

-- F. Submit Weekly Check-in (Auto GMT+7 Deadline + Readiness 1..10 + Focus Measurement + 150 Base EXP Pool)
create or replace function public.submit_weekly_checkin(
  p_cycle_id uuid,
  p_week_number integer,
  p_sleep integer,
  p_stress integer,
  p_fatigue integer,
  p_soreness integer,
  p_bodyweight numeric,
  p_notes text default null,
  p_readiness_score integer default 8,
  p_focus_measurement_cm numeric default null,
  p_fitness_test_pr text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_owner uuid;
  v_start_date date;
  v_anchor date;
  v_sunday date;
  v_deadline_vn timestamp;
  v_now_vn timestamp := (now() at time zone 'Asia/Ho_Chi_Minh');
  v_is_late boolean := false;
  v_health numeric(5,1);
  v_checkin_id uuid;
  v_xp_gained integer := 0;
  v_curr_disc numeric(5,2);
  v_next_disc numeric(5,2);
  v_readiness integer := least(10, greatest(1, coalesce(p_readiness_score, 8)));
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select hunter_id, start_date into v_owner, v_start_date
  from public.program_cycles
  where id = p_cycle_id;

  if v_owner is distinct from v_uid then
    raise exception 'Forbidden cycle check-in' using errcode = '42501';
  end if;

  -- Compute Sunday 23:59:59 GMT+7 of that cycle week automatically
  v_anchor := v_start_date + ((p_week_number - 1) * 7);
  v_sunday := v_anchor + ((7 - extract(isodow from v_anchor)::integer) % 7);
  v_deadline_vn := v_sunday::timestamp + interval '23 hours 59 minutes 59 seconds';
  v_is_late := v_now_vn > v_deadline_vn;

  v_health := round(((p_sleep + p_stress + p_fatigue + p_soreness)::numeric / 40.0) * 100.0, 1);

  insert into public.weekly_checkins (
    hunter_id, cycle_id, week_number,
    sleep_score, stress_score, fatigue_score, soreness_score,
    overall_health_score, bodyweight_kg, notes, is_late,
    readiness_score, focus_measurement_cm, fitness_test_pr
  )
  values (
    v_uid, p_cycle_id, p_week_number,
    p_sleep, p_stress, p_fatigue, p_soreness,
    v_health, p_bodyweight, nullif(trim(p_notes), ''), v_is_late,
    v_readiness, p_focus_measurement_cm, nullif(trim(p_fitness_test_pr), '')
  )
  on conflict (cycle_id, week_number) do update
  set sleep_score = excluded.sleep_score,
      stress_score = excluded.stress_score,
      fatigue_score = excluded.fatigue_score,
      soreness_score = excluded.soreness_score,
      overall_health_score = excluded.overall_health_score,
      bodyweight_kg = excluded.bodyweight_kg,
      notes = excluded.notes,
      is_late = excluded.is_late,
      readiness_score = excluded.readiness_score,
      focus_measurement_cm = coalesce(excluded.focus_measurement_cm, public.weekly_checkins.focus_measurement_cm),
      fitness_test_pr = coalesce(excluded.fitness_test_pr, public.weekly_checkins.fitness_test_pr),
      submitted_at = now()
  returning id into v_checkin_id;

  select discipline_rate into v_curr_disc from public.profiles where id = v_uid;

  if v_is_late then
    v_next_disc := greatest(50, coalesce(v_curr_disc, 100) - 5);
    perform set_config('app.trusted_rpc', 'true', true);
    update public.profiles
    set discipline_rate = v_next_disc,
        is_in_penalty_zone = true,
        penalty_reason = 'Check-in Tuần ' || p_week_number || ' quá hạn 23:59 Chủ Nhật (GMT+7). Hệ số Kỷ luật giảm còn ' || v_next_disc || '%.',
        focus_measurement_cm = coalesce(p_focus_measurement_cm, focus_measurement_cm),
        fitness_test_pr = coalesce(nullif(trim(p_fitness_test_pr), ''), fitness_test_pr),
        updated_at = now()
    where id = v_uid;
    v_xp_gained := 0;
  else
    v_next_disc := least(100, coalesce(v_curr_disc, 100) + 2);
    perform set_config('app.trusted_rpc', 'true', true);
    update public.profiles
    set discipline_rate = v_next_disc,
        is_in_penalty_zone = false,
        penalty_reason = null,
        focus_measurement_cm = coalesce(p_focus_measurement_cm, focus_measurement_cm),
        fitness_test_pr = coalesce(nullif(trim(p_fitness_test_pr), ''), fitness_test_pr),
        updated_at = now()
    where id = v_uid;

    v_xp_gained := private.award_xp(
      v_uid,
      'weekly_checkin',
      'checkin:' || p_cycle_id::text || ':w' || p_week_number::text,
      150,
      'Check-in Tuần ' || p_week_number || ' đúng hạn (VIT ' || v_health || ')'
    );
  end if;

  return jsonb_build_object(
    'checkin_id', v_checkin_id,
    'overall_health_score', v_health,
    'is_late', v_is_late,
    'discipline_rate', v_next_disc,
    'xp_gained', v_xp_gained
  );
end;
$$;

revoke execute on function public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, integer, numeric, text) from public, anon;
grant execute on function public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, integer, numeric, text) to authenticated;

-- Revoke & drop old 9-argument overload of submit_weekly_checkin so RPC signature is unambiguous
revoke execute on function public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, boolean) from public, anon, authenticated;
drop function if exists public.submit_weekly_checkin(uuid, integer, integer, integer, integer, integer, numeric, text, boolean);

-- G. Update coach_approve_awakening to sync starting measurements & no alias dependency
create or replace function public.coach_approve_awakening(
  p_submission_id uuid,
  p_class_type text default null,
  p_start_date date default current_date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_coach_id uuid := (select auth.uid());
  v_sub public.onboarding_submissions%rowtype;
  v_final_class text;
  v_skeleton jsonb;
  v_cycle_id uuid;
  v_week1_id uuid;
  v_phase1 text;
  v_tpl public.program_templates%rowtype;
  v_day jsonb;
  v_ex jsonb;
  v_workout_id uuid;
  v_item jsonb;
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  select * into v_sub from public.onboarding_submissions where id = p_submission_id;
  if not found then
    raise exception 'Onboarding submission not found';
  end if;

  v_final_class := coalesce(nullif(p_class_type, ''), v_sub.desired_class);
  v_skeleton := private.build_macro_skeleton(v_final_class);
  v_phase1 := v_skeleton->0->>'phase_name';

  update public.onboarding_submissions
  set status = 'approved',
      reviewed_by = v_coach_id,
      reviewed_at = now()
  where id = p_submission_id;

  update public.program_cycles
  set status = 'archived'
  where hunter_id = v_sub.hunter_id and status = 'active';

  insert into public.program_cycles (hunter_id, class_type, start_date, status, macro_structure_json, created_by)
  values (v_sub.hunter_id, v_final_class, p_start_date, 'active', v_skeleton, v_coach_id)
  returning id into v_cycle_id;

  for v_item in select * from jsonb_array_elements(v_skeleton) loop
    insert into public.program_weeks (cycle_id, week_number, phase_name, status)
    values (
      v_cycle_id,
      (v_item->>'week_number')::integer,
      v_item->>'phase_name',
      case when (v_item->>'week_number')::integer = 1 then 'draft' else 'locked' end
    );
  end loop;

  select id into v_week1_id
  from public.program_weeks
  where cycle_id = v_cycle_id and week_number = 1;

  select * into v_tpl
  from public.program_templates
  where class_type = v_final_class
    and phase_name = v_phase1
  order by abs(days_per_week - v_sub.training_days_per_week) asc, created_at asc
  limit 1;

  if found and jsonb_array_length(v_tpl.template_days_json) > 0 then
    for v_day in select * from jsonb_array_elements(v_tpl.template_days_json) loop
      insert into public.workouts (program_week_id, day_index, title)
      values (
        v_week1_id,
        coalesce((v_day->>'day_index')::integer, 1),
        coalesce(v_day->>'title', 'Day ' || coalesce(v_day->>'day_index', '1'))
      )
      returning id into v_workout_id;

      for v_ex in select * from jsonb_array_elements(coalesce(v_day->'exercises', '[]'::jsonb)) loop
        insert into public.workout_exercises (
          workout_id, order_index, exercise_name, is_main_quest, metric_type,
          target_sets, target_reps, target_intensity, target_weight, coach_cue
        )
        values (
          v_workout_id,
          coalesce((v_ex->>'order_index')::integer, 1),
          coalesce(v_ex->>'exercise_name', 'Main Lift'),
          coalesce((v_ex->>'is_main_quest')::boolean, false),
          coalesce(v_ex->>'metric_type', case when v_final_class = 'STRENGTH_POWER' then 'RPE_PCT' else 'RIR' end),
          coalesce((v_ex->>'target_sets')::integer, 3),
          coalesce(v_ex->>'target_reps', '8-10'),
          v_ex->>'target_intensity',
          nullif(v_ex->>'target_weight', '')::numeric,
          v_ex->>'coach_cue'
        );
      end loop;
    end loop;
  end if;

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set onboarding_status = 'approved',
      class_type = v_final_class,
      full_name = v_sub.full_name,
      starting_bodyweight_kg = coalesce(starting_bodyweight_kg, v_sub.bodyweight_kg),
      focus_measurement_cm = coalesce(focus_measurement_cm, v_sub.focus_measurement_cm),
      focus_measurement_label = coalesce(nullif(v_sub.focus_measurement_label, ''), focus_measurement_label),
      fitness_test_pr = coalesce(fitness_test_pr, v_sub.fitness_test_pr),
      updated_at = now()
  where id = v_sub.hunter_id;

  perform private.unlock_title(v_sub.hunter_id, 'AWAKENED');
  perform private.award_xp(
    v_sub.hunter_id,
    'awakening_bonus',
    p_submission_id::text,
    50,
    'Hoàn tất Thức Tỉnh — Hệ phái ' || v_final_class
  );

  return jsonb_build_object(
    'cycle_id', v_cycle_id,
    'week1_id', v_week1_id,
    'class_type', v_final_class
  );
end;
$$;

-- H. Coach updates Hunter specialized metrics & discipline rate
create or replace function public.coach_update_hunter_metrics(
  p_hunter_id uuid,
  p_discipline_rate numeric default null,
  p_focus_measurement_cm numeric default null,
  p_focus_measurement_label text default null,
  p_fitness_test_pr text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_head_coach() then
    raise exception 'Head Coach privilege required' using errcode = '42501';
  end if;

  perform set_config('app.trusted_rpc', 'true', true);
  update public.profiles
  set discipline_rate = coalesce(p_discipline_rate, discipline_rate),
      focus_measurement_cm = coalesce(p_focus_measurement_cm, focus_measurement_cm),
      focus_measurement_label = coalesce(nullif(trim(p_focus_measurement_label), ''), focus_measurement_label),
      fitness_test_pr = coalesce(nullif(trim(p_fitness_test_pr), ''), fitness_test_pr),
      updated_at = now()
  where id = p_hunter_id;

  return jsonb_build_object('ok', true);
end;
$$;

revoke execute on function public.coach_update_hunter_metrics(uuid, numeric, numeric, text, text) from public, anon;
grant execute on function public.coach_update_hunter_metrics(uuid, numeric, numeric, text, text) to authenticated;
