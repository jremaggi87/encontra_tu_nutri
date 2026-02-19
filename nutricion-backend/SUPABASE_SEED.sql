-- Demo data for NutriMatch
-- Password for all demo users: 123456
-- SHA256(123456) = 8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92

-- Cleanup demo data (safe to rerun)
delete from public.notifications where appointment_id in (
  '60000000-0000-0000-0000-000000000001'::uuid,
  '60000000-0000-0000-0000-000000000002'::uuid
);
delete from public.appointments where id in (
  '60000000-0000-0000-0000-000000000001'::uuid,
  '60000000-0000-0000-0000-000000000002'::uuid
);
delete from public.nutritionist_availability where id in (
  '70000000-0000-0000-0000-000000000001'::uuid,
  '70000000-0000-0000-0000-000000000002'::uuid,
  '70000000-0000-0000-0000-000000000003'::uuid,
  '70000000-0000-0000-0000-000000000004'::uuid,
  '70000000-0000-0000-0000-000000000005'::uuid
);
delete from public.messages where conversation_id in (
  '40000000-0000-0000-0000-000000000001'::uuid,
  '40000000-0000-0000-0000-000000000002'::uuid
);
delete from public.conversations where id in (
  '40000000-0000-0000-0000-000000000001'::uuid,
  '40000000-0000-0000-0000-000000000002'::uuid
);
delete from public.match_invitations where id in (
  '30000000-0000-0000-0000-000000000001'::uuid,
  '30000000-0000-0000-0000-000000000002'::uuid,
  '30000000-0000-0000-0000-000000000003'::uuid
);
delete from public.app_users where id in (
  '10000000-0000-0000-0000-000000000001'::uuid,
  '10000000-0000-0000-0000-000000000002'::uuid,
  '20000000-0000-0000-0000-000000000001'::uuid,
  '20000000-0000-0000-0000-000000000002'::uuid,
  '20000000-0000-0000-0000-000000000003'::uuid
);

insert into public.app_users (
  id, name, email, password_hash, user_type, age, gender, address,
  phone, dietary_preferences, diseases, search_goal,
  degree, specialty, services_offered, accepts_insurance, insurance_options, consultation_price,
  latitude, longitude
)
values
-- Patients
(
  '10000000-0000-0000-0000-000000000001',
  'Lucia Gomez',
  'lucia.paciente@example.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  'patient',
  31,
  'Femenino',
  'Palermo, CABA',
  '+54 11 5555-1111',
  'Celíaco, sin lactosa',
  'Hipotiroidismo',
  'Bajar grasa y mejorar hábitos',
  null,
  null,
  null,
  null,
  null,
  -34.5885,
  -58.4305
),
(
  '10000000-0000-0000-0000-000000000002',
  'Martin Diaz',
  'martin.paciente@example.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  'patient',
  42,
  'Masculino',
  'Rosario, Santa Fe',
  '+54 341 555-2222',
  'Vegano',
  'Diabetes tipo 2',
  'Control de glucosa y energía',
  null,
  null,
  null,
  null,
  null,
  -32.9442,
  -60.6505
),
-- Nutritionists
(
  '20000000-0000-0000-0000-000000000001',
  'Valentina Suárez',
  'valentina.nutri@example.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  'nutritionist',
  36,
  'Femenino',
  'Recoleta, CABA',
  null,
  null,
  null,
  null,
  'Lic. en Nutrición (UBA)',
  'Nutrición clínica',
  '{"Planes de alimentación","Bioimpedancia","Antropometría","Seguimiento online"}',
  true,
  '{"OSDE","Swiss Medical","Medife"}',
  30000,
  -34.5875,
  -58.3974
),
(
  '20000000-0000-0000-0000-000000000002',
  'Santiago Herrera',
  'santiago.nutri@example.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  'nutritionist',
  40,
  'Masculino',
  'Nuñez, CABA',
  null,
  null,
  null,
  null,
  'Lic. en Nutrición (UNLP)',
  'Nutrición deportiva',
  '{"Planes de alimentación","Rutinas deportivas","Antropometría","Talleres grupales"}',
  true,
  '{"OSDE","Galeno","Sancor Salud"}',
  38000,
  -34.5453,
  -58.4637
),
(
  '20000000-0000-0000-0000-000000000003',
  'Carla Mendez',
  'carla.nutri@example.com',
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92',
  'nutritionist',
  34,
  'Femenino',
  'La Plata, Buenos Aires',
  null,
  null,
  null,
  null,
  'Lic. en Nutrición (UNC)',
  'Nutrición funcional',
  '{"Planes de alimentación","Educación alimentaria","Seguimiento online"}',
  false,
  '{"Solo particular"}',
  25000,
  -34.9205,
  -57.9536
);

insert into public.match_invitations (
  id, patient_id, nutritionist_id, status, created_at, responded_at
)
values
(
  '30000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'pending',
  now() - interval '2 hours',
  null
),
(
  '30000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  'accepted',
  now() - interval '1 day',
  now() - interval '20 hours'
),
(
  '30000000-0000-0000-0000-000000000003',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000003',
  'accepted',
  now() - interval '3 days',
  now() - interval '2 days'
);

insert into public.conversations (
  id, patient_id, nutritionist_id, created_at
)
values
(
  '40000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  now() - interval '20 hours'
),
(
  '40000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000003',
  now() - interval '2 days'
);

insert into public.messages (
  id, conversation_id, sender_id, content, created_at
)
values
(
  '50000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000002',
  'Hola Santiago, me gustaría mejorar mi plan para diabetes.',
  now() - interval '19 hours'
),
(
  '50000000-0000-0000-0000-000000000002',
  '40000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000002',
  'Perfecto Martin, armemos una estrategia de comidas semanales.',
  now() - interval '18 hours'
),
(
  '50000000-0000-0000-0000-000000000003',
  '40000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  'Hola Carla, busco opciones sin gluten para oficina.',
  now() - interval '30 hours'
),
(
  '50000000-0000-0000-0000-000000000004',
  '40000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000003',
  'Genial, te comparto un esquema práctico en 3 pasos.',
  now() - interval '29 hours'
);

insert into public.nutritionist_availability (
  id, nutritionist_id, start_time, end_time, is_booked, appointment_id
)
values
(
  '70000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  now() + interval '2 days',
  now() + interval '2 days 45 minutes',
  false,
  null
),
(
  '70000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  now() + interval '3 days',
  now() + interval '3 days 45 minutes',
  true,
  '60000000-0000-0000-0000-000000000001'
),
(
  '70000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000002',
  now() + interval '4 days',
  now() + interval '4 days 45 minutes',
  false,
  null
),
(
  '70000000-0000-0000-0000-000000000004',
  '20000000-0000-0000-0000-000000000003',
  now() + interval '2 days 3 hours',
  now() + interval '2 days 3 hours 45 minutes',
  true,
  '60000000-0000-0000-0000-000000000002'
),
(
  '70000000-0000-0000-0000-000000000005',
  '20000000-0000-0000-0000-000000000003',
  now() + interval '5 days',
  now() + interval '5 days 45 minutes',
  false,
  null
);

insert into public.appointments (
  id, patient_id, nutritionist_id, slot_id, start_time, end_time, status
)
values
(
  '60000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000002',
  '70000000-0000-0000-0000-000000000002',
  now() + interval '3 days',
  now() + interval '3 days 45 minutes',
  'scheduled'
),
(
  '60000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000003',
  '70000000-0000-0000-0000-000000000004',
  now() + interval '2 days 3 hours',
  now() + interval '2 days 3 hours 45 minutes',
  'scheduled'
);

insert into public.notifications (
  id, user_id, appointment_id, type, title, message, scheduled_for, delivered_at, is_read
)
values
(
  '80000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-000000000002',
  '60000000-0000-0000-0000-000000000001',
  'appointment_reminder',
  'Recordatorio de turno',
  'Tu turno con nutricionista es en 24 horas.',
  (now() + interval '2 days'),
  null,
  false
),
(
  '80000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  '60000000-0000-0000-0000-000000000002',
  'appointment_reminder',
  'Recordatorio de turno',
  'Tu turno con nutricionista es en 24 horas.',
  (now() + interval '1 day 3 hours'),
  null,
  false
);
