create table users (
 id uuid primary key, email varchar(254) unique not null, name varchar(80) not null,
 password_hash varchar(100) not null, auth_version int default 0 not null,
 settings text not null, created_at timestamptz default now() not null,
 reset_hash varchar(64) unique, reset_until timestamptz
);
create table skill_item (id text primary key, track text not null);
create table user_skill_state (
 user_id uuid references users, skill_item_id text references skill_item,
 state text not null, primary key(user_id,skill_item_id)
);
create table session (
 id uuid primary key, user_id uuid not null references users, kind text not null,
 status text not null check(status in ('CREATED','IN_PROGRESS','COMPLETED','ABANDONED')),
 started_at timestamptz default now() not null, practice_day date not null,
 plan text not null, position int not null default 0, finished_at timestamptz
);
create index session_owner on session(user_id,kind,practice_day);
create table question (
 id uuid primary key, session_id uuid not null references session, sequence_no int not null,
 track text not null, level int not null, body text not null, hinted boolean default false not null,
 plays int default 0 not null, presented_at timestamptz, unique(session_id, sequence_no)
);
create table submission (
 user_id uuid references users, idempotency_key uuid, question_id uuid unique not null references question,
 response text not null, primary key(user_id,idempotency_key)
);
create table attempt (
 question_id uuid references question, slot int, user_id uuid not null references users,
 expected text not null, answered text not null, correct boolean not null, response_ms int not null,
 replay_count int not null, key text not null, created_at timestamptz default now() not null,
 practice_day date not null, primary key(question_id,slot)
);
create index daily_attempts on attempt(user_id,practice_day,created_at);
