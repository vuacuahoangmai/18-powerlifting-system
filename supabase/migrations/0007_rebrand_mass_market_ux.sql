-- ==========================================
-- 18 TRAINING SYSTEM (THE 18 SYSTEM) — REBRAND & MASS-MARKET UX MIGRATION
-- Sets System Light as default for new members, adds rpg_mode preference (default false),
-- and synchronizes mass-market terminology in RPC outputs.
-- ==========================================

-- 1. Profile UX defaults
alter table public.profiles
  add column if not exists rpg_mode boolean not null default false;

alter table public.profiles
  alter column theme_preference set default 'system_light';

-- Ensure any existing FITNESS profiles that have not explicitly chosen a custom dark theme start cleanly
-- (Only updates default placeholder if theme_preference is null, while respecting user choice)
update public.profiles
set theme_preference = 'system_light'
where theme_preference is null;

-- 2. Sync handle_new_user() to respect theme_preference (default system_light) and rpg_mode (default false)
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
  v_theme text;
  v_rpg boolean;
begin
  v_awakening := new.raw_user_meta_data->'awakening';
  v_full_name := coalesce(
    nullif(trim(v_awakening->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, 'member'), '@', 1)
  );
  v_class := v_awakening->>'desired_class';
  if v_class not in ('FITNESS', 'STRENGTH_POWER', 'HYBRID') then
    v_class := null;
  end if;

  v_theme := v_awakening->>'theme_preference';
  if v_theme not in ('miami_vice', 'system_dark', 'system_light') then
    v_theme := 'system_light';
  end if;

  v_rpg := coalesce((v_awakening->>'rpg_mode')::boolean, false);

  v_bw := nullif(v_awakening->>'bodyweight_kg', '')::numeric;
  v_focus_cm := nullif(v_awakening->>'focus_measurement_cm', '')::numeric;
  v_focus_label := coalesce(nullif(trim(v_awakening->>'focus_measurement_label'), ''), 'Vòng eo');
  v_fit_pr := nullif(trim(v_awakening->>'fitness_test_pr'), '');

  insert into public.profiles (
    id, role, full_name, class_type, onboarding_status,
    starting_bodyweight_kg, focus_measurement_cm, focus_measurement_label, fitness_test_pr,
    theme_preference, rpg_mode
  )
  values (
    new.id, 'hunter', v_full_name, v_class,
    case when v_awakening is not null then 'pending' else 'none' end,
    v_bw, v_focus_cm, v_focus_label, v_fit_pr,
    v_theme, v_rpg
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

-- 3. Update get_leaderboard anonymous label to mass-market friendly 'Thành viên #XXXX'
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
        when p.is_leaderboard_public then coalesce(nullif(trim(p.full_name), ''), 'Thành viên')
        else 'Thành viên #' || upper(substr(replace(p.id::text, '-', ''), 1, 4))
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
