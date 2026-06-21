-- Seed data for local development.
-- Applied by `supabase db reset` after migrations.

insert into users (id, email, full_name, role) values
  ('11111111-1111-1111-1111-111111111111', 'owner@warehouse.test', 'Vic Owner', 'venue'),
  ('22222222-2222-2222-2222-222222222222', 'sam@crew.test', 'Sam Sound', 'crew');

insert into venues (id, owner_id, name, description, address, city, capacity) values
  (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'The Warehouse',
    'Industrial event space in Brooklyn.',
    '100 Kent Ave',
    'Brooklyn',
    800
  );

insert into crew_members (id, user_id, display_name, skills, hourly_rate, bio) values
  (
    '44444444-4444-4444-4444-444444444444',
    '22222222-2222-2222-2222-222222222222',
    'Sam Sound',
    '{audio,stage}',
    65.00,
    'FOH engineer with 10 years of live experience.'
  );
