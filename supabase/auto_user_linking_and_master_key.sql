-- ============================================================================
-- A T T E N I X · SRI RAMAKRISHNA ENGINEERING COLLEGE (SREC)
-- Built by Eta Helix · Surya Narayanan K S & Co-Developer Nithin Annamalai R
--
-- NEW MIGRATION: AUTO USER CREATION + NAME-BASED DATABASE LINKING
-- + ADMIN MASTER KEY (Anupamasurya@200724) + ALL-USER AUTH PROVISIONING
--
-- Run this standalone script once inside Supabase Dashboard -> SQL Editor.
-- Safe and idempotent to run multiple times.
-- ============================================================================

begin;

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Set Administrator Master Key Hash (Anupamasurya@200724)
-- ----------------------------------------------------------------------------
alter table public.institution_settings
  add column if not exists admin_master_key_hash text;

update public.institution_settings
set
  admin_master_key_hash = '141f7b6a433edeea269f15e776027c62ceee638d2e92773e5fddaaae0718f1e9',
  updated_at = now()
where id = 'default';

-- ----------------------------------------------------------------------------
-- 2. Ensure Bootstrap Admin exists in auth.users, public.admins, public.users
-- ----------------------------------------------------------------------------
do $$
declare
  v_admin_email text := 'suryanarayananks2007@gmail.com';
  v_admin_pwd   text := 'Anupamasurya@200724';
  v_uid         uuid;
begin
  perform set_config('search_path', 'public, extensions, auth', true);

  select id into v_uid
  from auth.users
  where lower(email) = v_admin_email
  limit 1;

  if v_uid is null then
    v_uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_uid,
      'authenticated',
      'authenticated',
      v_admin_email,
      crypt(v_admin_pwd, gen_salt('bf')),
      now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email', 'google')),
      jsonb_build_object('role', 'admin', 'full_name', 'Surya Narayanan K S (Admin)'),
      now(), now(), '', '', '', ''
    );
  end if;

  if not exists (
    select 1 from auth.identities where user_id = v_uid and provider = 'email'
  ) then
    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(),
      v_uid,
      jsonb_build_object('sub', v_uid::text, 'email', v_admin_email, 'email_verified', true, 'phone_verified', false),
      'email',
      v_uid::text,
      now(), now(), now()
    );
  end if;

  insert into public.admins (uid, email, display_name, created_at)
  values (v_uid::text, v_admin_email, 'Surya Narayanan K S (Admin)', now())
  on conflict (uid) do update set
    email = excluded.email,
    display_name = excluded.display_name;

  insert into public.users (
    uid, email, display_name, role, is_active, theme, language, notifications_enabled, created_at, updated_at
  ) values (
    v_uid::text, v_admin_email, 'Surya Narayanan K S (Admin)', 'admin', true, 'light', 'en-IN', true, now(), now()
  )
  on conflict (uid) do update set
    role = 'admin',
    is_active = true,
    updated_at = now();
end $$;

-- ----------------------------------------------------------------------------
-- 3. Ensure All 23 Subject Teachers exist in auth.users, identities & users
-- ----------------------------------------------------------------------------
do $$
declare
  t record;
  v_uid uuid;
  v_pwd text;
begin
  perform set_config('search_path', 'public, extensions, auth', true);

  for t in
    select id, employee_id, name, email, department_id, assigned_section_ids
    from public.teachers
    where is_active = true
  loop
    v_pwd := 'Srec@' || t.employee_id;

    select id into v_uid
    from auth.users
    where lower(email) = lower(t.email)
    limit 1;

    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change,
        email_change_token_new, recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        lower(t.email),
        crypt(v_pwd, gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('role', 'teacher', 'teacher_id', t.id, 'employee_id', t.employee_id, 'full_name', t.name),
        now(), now(), '', '', '', ''
      );
    end if;

    if not exists (
      select 1 from auth.identities where user_id = v_uid and provider = 'email'
    ) then
      insert into auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(),
        v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', lower(t.email), 'email_verified', true, 'phone_verified', false),
        'email',
        v_uid::text,
        now(), now(), now()
      );
    end if;

    update public.teachers set uid = v_uid::text, updated_at = now() where id = t.id;

    insert into public.users (
      uid, email, display_name, role, teacher_id, employee_id,
      department_id, section_id, assigned_section_ids,
      is_active, theme, language, notifications_enabled, created_at, updated_at
    ) values (
      v_uid::text, lower(t.email), t.name, 'teacher', t.id, t.employee_id,
      t.department_id, coalesce(t.assigned_section_ids[1], ''), coalesce(t.assigned_section_ids, '{}'),
      true, 'light', 'en-IN', true, now(), now()
    )
    on conflict (uid) do update set
      email = excluded.email,
      display_name = excluded.display_name,
      role = 'teacher',
      teacher_id = excluded.teacher_id,
      employee_id = excluded.employee_id,
      department_id = excluded.department_id,
      assigned_section_ids = excluded.assigned_section_ids,
      is_active = true,
      updated_at = now();
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Provision auth.users & public.users for All Active Students
-- ----------------------------------------------------------------------------
do $$
declare
  s record;
  v_uid uuid;
  v_pwd text;
begin
  perform set_config('search_path', 'public, extensions, auth', true);

  for s in
    select id, register_number, name, email, department_id, section_id
    from public.students
    where is_active = true
      and coalesce(email, '') <> ''
  loop
    v_pwd := 'Srec@' || s.register_number;

    select id into v_uid
    from auth.users
    where lower(email) = lower(s.email)
    limit 1;

    if v_uid is null then
      v_uid := gen_random_uuid();
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, email_change,
        email_change_token_new, recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        v_uid,
        'authenticated',
        'authenticated',
        lower(s.email),
        crypt(v_pwd, gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email', 'google')),
        jsonb_build_object('role', 'student', 'student_id', s.id, 'register_number', s.register_number, 'full_name', s.name),
        now(), now(), '', '', '', ''
      );
    end if;

    if not exists (
      select 1 from auth.identities where user_id = v_uid and provider = 'email'
    ) then
      insert into auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      ) values (
        gen_random_uuid(),
        v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', lower(s.email), 'email_verified', true, 'phone_verified', false),
        'email',
        v_uid::text,
        now(), now(), now()
      );
    end if;

    update public.students set uid = v_uid::text, updated_at = now() where id = s.id and uid is null;

    insert into public.users (
      uid, email, display_name, role, student_id, register_number,
      department_id, section_id, is_active, theme, language, notifications_enabled,
      created_at, updated_at
    ) values (
      v_uid::text, lower(s.email), s.name, 'student', s.id, s.register_number,
      s.department_id, s.section_id, true, 'light', 'en-IN', true, now(), now()
    )
    on conflict (uid) do update set
      student_id = coalesce(public.users.student_id, excluded.student_id),
      register_number = coalesce(public.users.register_number, excluded.register_number),
      department_id = coalesce(public.users.department_id, excluded.department_id),
      section_id = coalesce(public.users.section_id, excluded.section_id),
      display_name = coalesce(nullif(public.users.display_name, ''), excluded.display_name),
      is_active = true,
      updated_at = now();
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 5. Resolve Student Email by Roll Number / Name / Email for Login Form
-- ----------------------------------------------------------------------------
create or replace function public.resolve_student_login_email(identifier text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(s.email)
  from public.students s
  where s.is_active = true
    and coalesce(s.email, '') <> ''
    and (
      lower(s.email) = lower(trim(identifier))
      or lower(s.register_number) = lower(trim(identifier))
      or regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')
      or (
        length(regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g')) >= 4
        and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') like '%' || regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g') || '%'
      )
    )
  order by
    case
      when lower(s.email) = lower(trim(identifier)) then 1
      when lower(s.register_number) = lower(trim(identifier)) then 2
      when regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = regexp_replace(lower(trim(identifier)), '[^a-z0-9]', '', 'g') then 3
      else 4
    end
  limit 1;
$$;

grant execute on function public.resolve_student_login_email(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. Automatic User Creation & Name/Email/ID Database Linking RPC
--    Runs automatically when any user signs in with Gmail / @srec.ac.in / password.
-- ----------------------------------------------------------------------------
create or replace function public.link_user_profile_by_identity(
  p_role_hint text default null,
  p_display_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid         text := auth.uid()::text;
  v_email       text := lower(trim(coalesce(auth.jwt()->>'email', '')));
  v_email_local text := lower(split_part(v_email, '@', 1));
  v_meta_name   text;
  v_raw_name    text;
  v_norm_name   text;
  v_alpha_name  text;
  v_norm_local  text;
  v_alpha_local text;
  v_name_words  text[];
  v_is_admin    boolean := false;
  v_existing    public.users%rowtype;
  v_student     public.students%rowtype;
  v_teacher     public.teachers%rowtype;
begin
  if v_uid is null or v_uid = '' then
    return null;
  end if;

  select coalesce(
    nullif(trim(p_display_name), ''),
    nullif(trim(raw_user_meta_data->>'full_name'), ''),
    nullif(trim(raw_user_meta_data->>'name'), ''),
    v_email_local
  )
  into v_raw_name
  from auth.users
  where id = auth.uid();

  v_meta_name   := coalesce(nullif(trim(v_raw_name), ''), v_email_local, 'User');
  v_norm_name   := regexp_replace(lower(v_meta_name), '[^a-z0-9]', '', 'g');
  v_alpha_name  := regexp_replace(lower(v_meta_name), '[^a-z]', '', 'g');
  v_norm_local  := regexp_replace(v_email_local, '[^a-z0-9]', '', 'g');
  v_alpha_local := regexp_replace(v_email_local, '[^a-z]', '', 'g');
  select coalesce(array_agg(w), '{}')
  into v_name_words
  from (
    select w
    from unnest(regexp_split_to_array(lower(regexp_replace(v_meta_name, '[^a-zA-Z]+', ' ', 'g')), '\s+')) as w
    where length(w) >= 3
  ) words;

  select * into v_existing from public.users where uid = v_uid;

  v_is_admin := (
    v_email = 'suryanarayananks2007@gmail.com'
    or exists (select 1 from public.admins a where a.uid = v_uid)
  );

  -- Admin check (unless explicitly signing into student portal for preview/testing)
  if v_is_admin and coalesce(p_role_hint, '') <> 'student' then
    insert into public.admins (uid, email, display_name, created_at)
    values (v_uid, v_email, v_meta_name, now())
    on conflict (uid) do nothing;

    insert into public.users (
      uid, email, display_name, role, is_active, theme, language, notifications_enabled, created_at, updated_at
    ) values (
      v_uid, v_email, v_meta_name, 'admin', true, 'light', 'en-IN', true, now(), now()
    )
    on conflict (uid) do update set
      email = excluded.email,
      role = 'admin',
      is_active = true,
      updated_at = now();

    select * into v_existing from public.users where uid = v_uid;
    return to_jsonb(v_existing);
  end if;

  -- Try matching Teacher if role_hint = 'teacher' or email/name matches teachers table
  if coalesce(p_role_hint, '') = 'teacher' or coalesce(v_existing.role, '') = 'teacher' then
    select * into v_teacher
    from public.teachers t
    where t.is_active = true
      and (
        lower(t.email) = v_email
        or regexp_replace(lower(t.employee_id), '[^a-z0-9]', '', 'g') = v_norm_local
        or lower(t.id) = v_email_local
        or (length(v_norm_name) >= 4 and regexp_replace(lower(t.name), '[^a-z0-9]', '', 'g') = v_norm_name)
        or (length(v_norm_name) >= 5 and regexp_replace(lower(t.name), '[^a-z0-9]', '', 'g') like '%' || v_norm_name || '%')
      )
    order by
      case
        when lower(t.email) = v_email then 1
        when regexp_replace(lower(t.employee_id), '[^a-z0-9]', '', 'g') = v_norm_local then 2
        when regexp_replace(lower(t.name), '[^a-z0-9]', '', 'g') = v_norm_name then 3
        else 4
      end
    limit 1;

    if v_teacher.id is not null then
      update public.teachers set uid = v_uid, updated_at = now() where id = v_teacher.id;

      insert into public.users (
        uid, email, display_name, role, teacher_id, employee_id,
        department_id, section_id, assigned_section_ids,
        is_active, theme, language, notifications_enabled, created_at, updated_at
      ) values (
        v_uid, v_email, v_teacher.name, 'teacher', v_teacher.id, v_teacher.employee_id,
        v_teacher.department_id, coalesce(v_teacher.assigned_section_ids[1], ''), coalesce(v_teacher.assigned_section_ids, '{}'),
        true, 'light', 'en-IN', true, now(), now()
      )
      on conflict (uid) do update set
        email = excluded.email,
        display_name = excluded.display_name,
        role = 'teacher',
        teacher_id = excluded.teacher_id,
        employee_id = excluded.employee_id,
        department_id = excluded.department_id,
        assigned_section_ids = excluded.assigned_section_ids,
        is_active = true,
        updated_at = now();

      select * into v_existing from public.users where uid = v_uid;
      return to_jsonb(v_existing);
    end if;
  end if;

  -- Match Student by email, register number, normalized/alpha Gmail name, alpha email local, or multi-word tokens
  select * into v_student
  from public.students s
  where s.is_active = true
    and (
      lower(coalesce(s.email, '')) = v_email
      or lower(s.register_number) = v_email_local
      or (length(v_norm_name) >= 4 and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = v_norm_name)
      or (length(v_alpha_name) >= 4 and regexp_replace(lower(s.name), '[^a-z]', '', 'g') = v_alpha_name)
      or (length(v_norm_name) >= 5 and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') like '%' || v_norm_name || '%')
      or (length(v_alpha_name) >= 5 and regexp_replace(lower(s.name), '[^a-z]', '', 'g') like '%' || v_alpha_name || '%')
      or (length(v_norm_local) >= 5 and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') like '%' || v_norm_local || '%')
      or (
        length(v_alpha_local) >= 5 and (
          regexp_replace(lower(s.name), '[^a-z]', '', 'g') = v_alpha_local
          or regexp_replace(lower(s.name), '[^a-z]', '', 'g') like '%' || v_alpha_local || '%'
          or v_alpha_local like '%' || regexp_replace(lower(s.name), '[^a-z]', '', 'g') || '%'
        )
      )
      or (
        coalesce(array_length(v_name_words, 1), 0) >= 2
        and not exists (
          select 1 from unnest(v_name_words) w
          where lower(s.name) not like '%' || w || '%'
        )
      )
      or (
        coalesce(array_length(v_name_words, 1), 0) = 1
        and length(v_name_words[1]) >= 5
        and lower(s.name) like '%' || v_name_words[1] || '%'
      )
    )
  order by
    case
      when lower(coalesce(s.email, '')) = v_email then 1
      when lower(s.register_number) = v_email_local then 2
      when regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = v_norm_name then 3
      when regexp_replace(lower(s.name), '[^a-z]', '', 'g') = v_alpha_name then 4
      when length(v_alpha_local) >= 5 and regexp_replace(lower(s.name), '[^a-z]', '', 'g') = v_alpha_local then 5
      when coalesce(array_length(v_name_words, 1), 0) >= 2
        and not exists (select 1 from unnest(v_name_words) w where lower(s.name) not like '%' || w || '%') then 6
      else 7
    end
  limit 1;

  if v_student.id is not null then
    update public.students
    set uid = v_uid,
        updated_at = now()
    where id = v_student.id;

    insert into public.users (
      uid, email, display_name, role, student_id, register_number,
      department_id, section_id, is_active, theme, language, notifications_enabled,
      created_at, updated_at
    ) values (
      v_uid, v_email, v_student.name, 'student', v_student.id, v_student.register_number,
      v_student.department_id, v_student.section_id, true, 'light', 'en-IN', true, now(), now()
    )
    on conflict (uid) do update set
      email = excluded.email,
      display_name = excluded.display_name,
      role = 'student',
      student_id = excluded.student_id,
      register_number = excluded.register_number,
      department_id = excluded.department_id,
      section_id = excluded.section_id,
      is_active = true,
      updated_at = now();
  else
    -- Auto-create user record for any new Gmail / Google user even if not yet in students roster
    insert into public.users (
      uid, email, display_name, role, is_active, theme, language, notifications_enabled,
      created_at, updated_at
    ) values (
      v_uid, v_email, v_meta_name, coalesce(nullif(p_role_hint, ''), 'student'), true, 'light', 'en-IN', true, now(), now()
    )
    on conflict (uid) do update set
      email = excluded.email,
      display_name = coalesce(nullif(public.users.display_name, ''), excluded.display_name),
      is_active = true,
      updated_at = now();
  end if;

  select * into v_existing from public.users where uid = v_uid;
  return to_jsonb(v_existing);
end;
$$;

grant execute on function public.link_user_profile_by_identity(text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6b. Instant Self-Link RPC for Students by Register Number / Email / Name
-- ----------------------------------------------------------------------------
create or replace function public.link_student_self_by_register(
  p_identifier text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid        text := auth.uid()::text;
  v_email      text := lower(trim(coalesce(auth.jwt()->>'email', '')));
  v_clean      text := lower(trim(coalesce(p_identifier, '')));
  v_norm       text := regexp_replace(v_clean, '[^a-z0-9]', '', 'g');
  v_alpha      text := regexp_replace(v_clean, '[^a-z]', '', 'g');
  v_words      text[];
  v_student    public.students%rowtype;
  v_existing   public.users%rowtype;
begin
  if v_uid is null or v_uid = '' then
    raise exception 'Not authenticated';
  end if;
  if v_clean = '' then
    raise exception 'Enter a Register Number or Student Name';
  end if;

  select coalesce(array_agg(w), '{}')
  into v_words
  from (
    select w
    from unnest(regexp_split_to_array(lower(regexp_replace(v_clean, '[^a-zA-Z]+', ' ', 'g')), '\s+')) as w
    where length(w) >= 3
  ) words;

  select * into v_student
  from public.students s
  where s.is_active = true
    and (
      lower(s.register_number) = v_clean
      or lower(s.id) = v_clean
      or lower(coalesce(s.email, '')) = v_clean
      or regexp_replace(lower(s.register_number), '[^a-z0-9]', '', 'g') = v_norm
      or (length(v_norm) >= 4 and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = v_norm)
      or (length(v_alpha) >= 4 and regexp_replace(lower(s.name), '[^a-z]', '', 'g') = v_alpha)
      or (
        coalesce(array_length(v_words, 1), 0) >= 2
        and not exists (
          select 1 from unnest(v_words) w
          where lower(s.name) not like '%' || w || '%'
        )
      )
      or (length(v_norm) >= 5 and regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') like '%' || v_norm || '%')
    )
  order by
    case
      when lower(s.register_number) = v_clean then 1
      when lower(coalesce(s.email, '')) = v_clean then 2
      when regexp_replace(lower(s.name), '[^a-z0-9]', '', 'g') = v_norm then 3
      else 4
    end
  limit 1;

  if v_student.id is null then
    return null;
  end if;

  update public.students
  set uid = v_uid,
      updated_at = now()
  where id = v_student.id;

  insert into public.users (
    uid, email, display_name, role, student_id, register_number,
    department_id, section_id, is_active, theme, language, notifications_enabled,
    created_at, updated_at
  ) values (
    v_uid, v_email, v_student.name, 'student', v_student.id, v_student.register_number,
    v_student.department_id, v_student.section_id, true, 'light', 'en-IN', true, now(), now()
  )
  on conflict (uid) do update set
    email = coalesce(nullif(v_email, ''), public.users.email),
    display_name = v_student.name,
    role = 'student',
    student_id = v_student.id,
    register_number = v_student.register_number,
    department_id = v_student.department_id,
    section_id = v_student.section_id,
    is_active = true,
    updated_at = now();

  select * into v_existing from public.users where uid = v_uid;
  return to_jsonb(v_existing);
end;
$$;

grant execute on function public.link_student_self_by_register(text) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Ensure students_select RLS allows reading linked student row (Gmail + @srec.ac.in)
-- ----------------------------------------------------------------------------
drop policy if exists students_select on public.students;
create policy students_select on public.students for select using (
  public.is_admin()
  or public.is_assigned_section(section_id)
  or (public.is_student() and (id = public.my_student_id() or uid = auth.uid()::text))
  or (public.is_signed_in() and lower(coalesce(email, '')) = lower(coalesce(auth.jwt()->>'email', '')))
  or (public.is_signed_in() and uid = auth.uid()::text)
);

commit;
