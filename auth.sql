alter table musicians alter column is_test_identity set default false,
 add column active boolean not null default false,
 add column access_role text check(access_role in ('admin','musician'));
update musicians set name='Arxiv', initials='A', role='Arxiv', uid='archive-'||id,email='' where is_test_identity;
delete from musicians m where is_test_identity and not exists(select from bookings where m.id in(created_by_musician_id,updated_by_musician_id,cancelled_by_musician_id)) and not exists(select from activities where actor_musician_id=m.id) and not exists(select from notifications where m.id in(actor_musician_id,recipient_musician_id));
create table invitations(id serial primary key, member int not null references musicians, digest text unique not null, created timestamptz default now(), expires timestamptz not null, used_at timestamptz, invalidated timestamptz);
create unique index one_pending on invitations(member) where used_at is null and invalidated is null;
create table sessions(id serial primary key, member int not null references musicians, digest text unique not null, device text, created timestamptz default now(), seen timestamptz default now(), expires timestamptz not null, revoked timestamptz);
create index member_sessions on sessions(member,expires);
alter table push_subscriptions add column session_id int references sessions;
create table audit(id bigserial primary key,actor int references musicians, member int references musicians,event text not null, created timestamptz default now());
create index audit_time on audit(created desc);
create table attempts(bucket text primary key,until_at timestamptz not null,n int not null);
