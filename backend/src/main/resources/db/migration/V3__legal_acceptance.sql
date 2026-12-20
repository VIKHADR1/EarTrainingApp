alter table users add column terms_accepted_at timestamptz;
alter table users add column terms_version varchar(32);
alter table users add column privacy_notice_version varchar(32);
