-- 《오늘의 위로 벽》 Supabase 스키마 (사용자가 이미 적용 완료)
-- 참고용 원본입니다. 다시 세팅할 때 SQL Editor 에 그대로 붙여 실행하세요.

create table if not exists public.wiro_posts (
  id uuid primary key default gen_random_uuid(),
  content text not null check (char_length(content) between 1 and 1000),
  mood text not null default '그냥',
  ai_letter text not null default '',
  ai_quote text not null default '',
  hearts integer not null default 0,
  is_hidden boolean not null default false,
  client_token text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.wiro_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.wiro_posts(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 400),
  author_label text not null default '따뜻한 이웃',
  is_admin_reply boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.wiro_posts enable row level security;
alter table public.wiro_comments enable row level security;

create or replace function public.is_wiro_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt() ->> 'email') = 'have323807@gmail.com', false);
$$;

grant execute on function public.is_wiro_admin() to anon, authenticated;

create or replace function public.increment_wiro_heart(p_post_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_hearts integer;
begin
  update public.wiro_posts
     set hearts = hearts + 1
   where id = p_post_id
     and is_hidden = false
  returning hearts into new_hearts;
  return coalesce(new_hearts, 0);
end;
$$;

grant execute on function public.increment_wiro_heart(uuid) to anon, authenticated;

drop policy if exists "wiro_posts_select" on public.wiro_posts;
drop policy if exists "wiro_posts_insert" on public.wiro_posts;
drop policy if exists "wiro_posts_update_admin" on public.wiro_posts;
drop policy if exists "wiro_posts_delete_admin" on public.wiro_posts;

create policy "wiro_posts_select" on public.wiro_posts
  for select to anon, authenticated
  using (is_hidden = false or public.is_wiro_admin());

create policy "wiro_posts_insert" on public.wiro_posts
  for insert to anon, authenticated
  with check (is_hidden = false);

create policy "wiro_posts_update_admin" on public.wiro_posts
  for update to authenticated
  using (public.is_wiro_admin())
  with check (public.is_wiro_admin());

create policy "wiro_posts_delete_admin" on public.wiro_posts
  for delete to authenticated
  using (public.is_wiro_admin());

drop policy if exists "wiro_comments_select" on public.wiro_comments;
drop policy if exists "wiro_comments_insert" on public.wiro_comments;
drop policy if exists "wiro_comments_update_admin" on public.wiro_comments;
drop policy if exists "wiro_comments_delete_admin" on public.wiro_comments;

create policy "wiro_comments_select" on public.wiro_comments
  for select to anon, authenticated
  using (is_hidden = false or public.is_wiro_admin());

create policy "wiro_comments_insert" on public.wiro_comments
  for insert to anon, authenticated
  with check (is_hidden = false and (is_admin_reply = false or public.is_wiro_admin()));

create policy "wiro_comments_update_admin" on public.wiro_comments
  for update to authenticated
  using (public.is_wiro_admin())
  with check (public.is_wiro_admin());

create policy "wiro_comments_delete_admin" on public.wiro_comments
  for delete to authenticated
  using (public.is_wiro_admin());

grant select, insert on public.wiro_posts to anon, authenticated;
grant update, delete on public.wiro_posts to authenticated;
grant select, insert on public.wiro_comments to anon, authenticated;
grant update, delete on public.wiro_comments to authenticated;
