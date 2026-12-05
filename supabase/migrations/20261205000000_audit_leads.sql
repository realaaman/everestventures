-- The free AI audit page (/free-ai-audit) collects the website and target
-- country with the email, before the scan exists; the scan is linked later.
alter table leads add column if not exists website text check (char_length(website) <= 300);
alter table leads add column if not exists country text check (char_length(country) <= 60);
alter table leads add column if not exists source  text check (char_length(source) <= 40);
