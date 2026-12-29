create table public.cm_claims(
 id uuid primary key default gen_random_uuid(), account uuid not null references auth.users(id) on delete cascade,
 venue text not null, proof text not null, state text not null default 'pending' check(state in ('pending','approved','rejected')),
 description text, subscription text unique, customer text, tier text not null default 'Basic' check(tier in ('Basic','Silver','Gold')), expires timestamptz,
 created timestamptz default now(),unique(account,venue)
);
create unique index cm_owner on public.cm_claims(venue) where state='approved';
create table public.cm_posts(id uuid primary key default gen_random_uuid(),account uuid not null references auth.users(id) on delete cascade,author text not null,room text not null,body text not null check(length(body) between 1 and 700), created timestamptz not null default now());
create index cm_room on public.cm_posts(room,created desc);
create table public.cm_events(id uuid primary key default gen_random_uuid(),account uuid not null references auth.users(id) on delete cascade,venue text not null,title text not null,day date not null,local_time time not null,details text not null,paid boolean default false, checkout text unique, created timestamptz default now());
create index cm_calendar on public.cm_events(day) where paid;
create table public.cm_flags(account uuid references auth.users(id) on delete cascade,post uuid references public.cm_posts(id) on delete cascade,primary key(account,post));
alter table public.cm_claims enable row level security;
alter table public.cm_events enable row level security;
alter table public.cm_posts enable row level security;
alter table public.cm_flags enable row level security;
revoke all on public.cm_claims,public.cm_events,public.cm_posts,public.cm_flags from anon,authenticated;
grant all on public.cm_claims,public.cm_events,public.cm_posts,public.cm_flags to service_role;
