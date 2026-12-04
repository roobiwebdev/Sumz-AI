-- Demo data for the admin dashboard. Run on a Neon DEV branch only, never on production.
-- Creates 14 seed users (ids seed_user_*, emails @sumz.example), 4 API keys, ~6,000 usage_event rows
-- over the last 60 days (so 30d deltas have a previous period), 300 summaries and a few jobs.
-- Remove with: delete from "user" where id like 'seed_user_%'; delete from usage_event where meta->>'seed' = 'true';
--              delete from job where group_key = 'seed';

select setseed(0.42);

insert into "user" (id, name, email, email_verified, created_at, updated_at, plan, role)
select 'seed_user_' || lpad(n::text, 2, '0'),
       (array['Ada Lovelace','Grace Hopper','Alan Turing','Katherine Johnson','Linus Pauling','Marie Curie','Tim Berners','Hedy Lamarr',
              'Claude Shannon','Barbara Liskov','Edsger Dijkstra','Margaret Hamilton','Donald Knuth','Radia Perlman'])[n],
       'seed-' || lpad(n::text, 2, '0') || '@sumz.example',
       n % 7 <> 0,
       now() - make_interval(days => 58 - n * 4),
       now(),
       case when n % 5 = 0 then 'pro' else 'free' end,
       'user'
from generate_series(1, 14) as n
on conflict (id) do nothing;

insert into apikey (id, name, start, reference_id, prefix, key, enabled, created_at, updated_at)
values
  ('seed_key_1', 'Zapier sync', 'sumz_live_a1', 'seed_user_02', 'sumz_live_', 'seed-hash-1', true, now() - interval '50 days', now()),
  ('seed_key_2', 'Newsletter bot', 'sumz_live_b2', 'seed_user_05', 'sumz_live_', 'seed-hash-2', true, now() - interval '40 days', now()),
  ('seed_key_3', 'Research script', 'sumz_live_c3', 'seed_user_09', 'sumz_live_', 'seed-hash-3', true, now() - interval '20 days', now()),
  ('seed_key_4', 'Slack digest', 'sumz_live_d4', 'seed_user_11', 'sumz_live_', 'seed-hash-4', true, now() - interval '10 days', now())
on conflict (id) do nothing;

with base as (
  select n,
         now() - (power(random(), 1.25) * interval '60 days') as at,
         random() as r_op, random() as r_channel, random() as r_status, random() as r_user, random() as r_domain,
         random() as r_err, random() as r_key, random() as r_fetch, random() as r_llm, random() as r_tokens
  from generate_series(1, 6000) as n
), typed as (
  select *,
         case when r_op < 0.62 then 'summarize' when r_op < 0.74 then 'api_request' when r_op < 0.84 then 'embed'
              when r_op < 0.92 then 'chat' when r_op < 0.97 then 'webhook_delivery' else 'import_item' end as op,
         (array['nytimes.example','longreads.example','arstechnica.example','medium.example','substack.example','theverge.example',
                'wired.example','paywalled-news.example','bbc.example','github.example','slow-cms.example','hn.example'])[1 + floor(r_domain * 12)::int] as domain
  from base
), shaped as (
  select *,
         case
           when op = 'api_request' then 'api'
           when op = 'webhook_delivery' then 'system'
           when op = 'import_item' then 'import'
           when op in ('chat', 'embed') then 'web'
           when r_channel < 0.55 then 'web' when r_channel < 0.75 then 'api' when r_channel < 0.9 then 'extension' else 'import'
         end as channel,
         case
           when op = 'summarize' and domain = 'paywalled-news.example' and r_status < 0.45 then 'error'
           when op = 'summarize' and r_status < 0.06 then 'error'
           when op = 'webhook_delivery' and r_status < 0.09 then 'error'
           when op = 'api_request' and r_status < 0.05 then 'error'
           when op in ('chat', 'embed', 'import_item') and r_status < 0.03 then 'error'
           else 'ok'
         end as status
  from typed
)
insert into usage_event (at, op, channel, status, error_code, user_id, api_key_id, model, input_tokens, cached_tokens, output_tokens,
                         cost_micros, fetch_ms, extract_ms, llm_ms, total_ms, domain, meta)
select at,
       op::usage_op,
       channel::usage_channel,
       status::usage_status,
       case when status = 'error' then
         case op
           when 'summarize' then (array['fetch_failed','fetch_failed','no_text','ai_unavailable','unsafe_url','quota_exceeded'])[1 + floor(r_err * 6)::int]
           when 'webhook_delivery' then (array['http_500','timeout','http_410'])[1 + floor(r_err * 3)::int]
           when 'api_request' then (array['rate_limited','invalid_request','quota_exceeded'])[1 + floor(r_err * 3)::int]
           else 'ai_unavailable'
         end
       end,
       case when op = 'api_request' then (array['seed_user_02','seed_user_05','seed_user_09','seed_user_11'])[1 + floor(r_key * 4)::int]
            else 'seed_user_' || lpad((1 + floor(power(r_user, 1.6) * 14))::text, 2, '0') end,
       case when op = 'api_request' or channel = 'api' then 'seed_key_' || (1 + floor(r_key * 4))::int end,
       case when op in ('summarize', 'chat', 'import_item') and status = 'ok' then 'gpt-5.4-mini' when op = 'embed' then 'text-embedding-3-small' end,
       case when status <> 'ok' then 0 when op = 'summarize' then 1800 + floor(r_tokens * 4200)::int
            when op = 'chat' then 900 + floor(r_tokens * 2600)::int when op = 'embed' then 1500 + floor(r_tokens * 6000)::int else 0 end,
       case when op = 'chat' and status = 'ok' then floor(r_tokens * 600)::int else 0 end,
       case when status <> 'ok' then 0 when op = 'summarize' then 90 + floor(r_llm * 80)::int when op = 'chat' then 150 + floor(r_llm * 350)::int else 0 end,
       case when status <> 'ok' then 0
            when op = 'summarize' then round((1800 + r_tokens * 4200) * 0.75 + (90 + r_llm * 80) * 4.5)
            when op = 'chat' then round((900 + r_tokens * 2600) * 0.75 + (150 + r_llm * 350) * 4.5)
            when op = 'embed' then round((1500 + r_tokens * 6000) * 0.02)
            else 0 end,
       case when op = 'summarize' then 180 + floor(power(r_fetch, 2) * case when domain = 'slow-cms.example' then 9000 else 2400 end)::int end,
       case when op = 'summarize' and status = 'ok' then 15 + floor(r_fetch * 120)::int end,
       case when op = 'summarize' and status = 'ok' then 900 + floor(power(r_llm, 1.5) * 5200)::int end,
       case when op = 'summarize' and status = 'ok' then
              180 + floor(power(r_fetch, 2) * case when domain = 'slow-cms.example' then 9000 else 2400 end)::int
              + 15 + floor(r_fetch * 120)::int + 900 + floor(power(r_llm, 1.5) * 5200)::int
            when op = 'summarize' then 200 + floor(r_fetch * 8000)::int
            when op = 'api_request' then 40 + floor(r_fetch * 300)::int
            when op = 'webhook_delivery' then 80 + floor(r_fetch * case when status = 'error' then 10000 else 600 end)::int
            when op = 'chat' then 1200 + floor(r_llm * 4000)::int
            else 100 + floor(r_fetch * 900)::int end,
       case when op in ('summarize', 'import_item') then domain end,
       '{"seed": true}'::jsonb
from shaped;

insert into summary (user_id, url, title, content, source, created_at)
select 'seed_user_' || lpad((1 + floor(power(random(), 1.6) * 14))::text, 2, '0'),
       'https://example.com/articles/' || n,
       'Seed article ' || n,
       'Main point of a seeded article.' || chr(10) || 'A key fact.' || chr(10) || 'Why it matters.',
       (array['web','web','web','api','extension','import'])[1 + floor(random() * 6)::int]::usage_channel,
       now() - random() * interval '60 days'
from generate_series(1, 300) as n;

insert into job (kind, payload, status, attempts, max_attempts, run_at, last_error, group_key, created_at, finished_at)
values
  ('summary.embed', '{}', 'queued', 0, 8, now() - interval '2 minutes', null, 'seed', now() - interval '2 minutes', null),
  ('summary.embed', '{}', 'queued', 0, 8, now() - interval '40 seconds', null, 'seed', now() - interval '40 seconds', null),
  ('webhook.deliver', '{}', 'queued', 3, 8, now() + interval '4 minutes', 'HTTP 503 from https://hooks.example/sumz', 'seed', now() - interval '20 minutes', null),
  ('webhook.deliver', '{}', 'running', 1, 8, now() - interval '10 seconds', null, 'seed', now() - interval '1 minute', null),
  ('webhook.deliver', '{}', 'failed', 8, 8, now() - interval '3 hours', 'HTTP 410 Gone from https://old-endpoint.example/hook', 'seed', now() - interval '2 days', now() - interval '3 hours'),
  ('import.item', '{}', 'failed', 1, 8, now() - interval '9 hours', 'PermanentJobError: unsafe_url (http://10.0.0.5/admin)', 'seed', now() - interval '9 hours', now() - interval '9 hours'),
  ('event.dispatch', '{}', 'done', 1, 8, now() - interval '1 hour', null, 'seed', now() - interval '1 hour', now() - interval '1 hour'),
  ('event.dispatch', '{}', 'done', 1, 8, now() - interval '30 hours', null, 'seed', now() - interval '30 hours', now() - interval '30 hours'),
  ('summary.embed', '{}', 'done', 1, 8, now() - interval '9 days', null, 'seed', now() - interval '9 days', now() - interval '9 days'),
  ('import.item', '{}', 'canceled', 0, 8, now() - interval '12 days', null, 'seed', now() - interval '12 days', now() - interval '12 days');

insert into usage_event (at, op, channel, status, user_id, total_ms, meta)
select now() - interval '100 days' - n * interval '1 hour', 'summarize', 'web', 'ok', 'seed_user_01', 1000, '{"seed": true, "expired": true}'::jsonb
from generate_series(1, 25) as n;
