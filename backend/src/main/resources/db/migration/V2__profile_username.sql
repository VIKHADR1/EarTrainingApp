-- Existing profiles have no handle. Only chosen usernames need to be unique.
create unique index users_username on users (lower(nullif(settings::json ->> 'username', '')));
