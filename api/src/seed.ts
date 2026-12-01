import { pathToFileURL } from 'node:url'
import { db, now, run, stringifyJson } from './db.js'
import { hashPassword } from './auth.js'

const password = hashPassword('huellitas123')
const pruebaPassword = hashPassword('Huellitas2026!')
const demoPassword = hashPassword('Demo2026!')

function dayOffset(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function timestampOffset(days: number): string {
  return `${dayOffset(days)} 10:30:00`
}

const img = (id: string, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

const PHOTOS = {
  dog1: img('photo-1543466835-00a7907e9de1'),
  dog2: img('photo-1552053831-71594a27632d'),
  dog3: img('photo-1587300003388-59208cc962cb'),
  dog4: img('photo-1558788353-f76d92427f16'),
  dog5: img('photo-1517849845537-4d257902454a'),
  dog6: img('photo-1537151625747-768eb6cf92b2'),
  dog7: img('photo-1564349683136-77e08dba1ef7'),
  dog8: img('photo-1589924691995-400dc9ecc119'),
  cat1: img('photo-1514888286974-6c03e2ca1dba'),
  cat2: img('photo-1573865526739-10659fec78a5'),
  cat3: img('photo-1495360010541-f48722b34f7d'),
  cat4: img('photo-1511044568932-338cba0ad803'),
  cat5: img('photo-1533738363-b7f9aef128ce'),
  cat6: img('photo-1592194996308-7b43878e84a6'),
  clinic1: img('photo-1628009368231-7bb7cfcb0def'),
  clinic2: img('photo-1633722715463-d30f4f325e24'),
  clinic3: img('photo-1583511655857-d19b40a7a54e'),
  clinic4: img('photo-1601758228041-f3b2795255f1'),
  clinic5: img('photo-1516734212186-a967f81ad0d7'),
  shelter1: img('photo-1450778869180-41d0601e046e'),
  shelter2: img('photo-1548199973-03cce0bbc87b'),
  shelter3: img('photo-1551717743-49959800b1f6'),
  shelter4: img('photo-1548767797-d8c844163c4c'),
  shelter5: img('photo-1472491235688-bdc81a63246e'),
}

const logoAvatar = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

const AVATARS = {
  ana: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
  refugio: logoAvatar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="44" fill="#0f766e"/>
    <path d="M38 96 L100 40 L162 96" fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M56 92 V158 H144 V92" fill="none" stroke="#ffffff" stroke-width="10" stroke-linejoin="round"/>
    <g fill="#ffffff"><ellipse cx="100" cy="130" rx="22" ry="18"/><circle cx="70" cy="107" r="10"/><circle cx="89" cy="96" r="10"/><circle cx="111" cy="96" r="10"/><circle cx="130" cy="107" r="10"/></g>
  </svg>`),
  clinica: logoAvatar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="44" fill="#2563eb"/>
    <path d="M84 38 H116 V82 H160 V114 H116 V158 H84 V114 H40 V82 H84 Z" fill="#ffffff"/>
    <g fill="#0d9488"><ellipse cx="100" cy="103" rx="17" ry="14"/><circle cx="80" cy="88" r="7"/><circle cx="93" cy="79" r="7"/><circle cx="107" cy="79" r="7"/><circle cx="120" cy="88" r="7"/></g>
  </svg>`),
  admin: logoAvatar(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" rx="44" fill="#0d9488"/>
    <circle cx="100" cy="100" r="74" fill="#14b8a6" opacity="0.35"/>
    <g fill="#ffffff"><ellipse cx="100" cy="122" rx="27" ry="23"/><circle cx="66" cy="96" r="12"/><circle cx="88" cy="81" r="12"/><circle cx="112" cy="81" r="12"/><circle cx="134" cy="96" r="12"/></g>
    <text x="100" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#ffffff">Huellitas</text>
  </svg>`),
}

function reset(): void {
  const tables = [
    'followups', 'adoptions', 'evaluations', 'interviews', 'adoption_applications',
    'adoption_posts', 'animals', 'payments', 'appointments', 'medical_records',
    'pets', 'clinic_hours', 'clinic_services', 'clinics', 'shelters',
    'user_avatars', 'client_profiles', 'lost_pets', 'favorites', 'notifications', 'admin_logs', 'users',
  ]
  db.exec('PRAGMA foreign_keys = OFF')
  for (const table of tables) db.exec(`DELETE FROM ${table}`)
  db.exec('DELETE FROM sqlite_sequence')
  db.exec('PRAGMA foreign_keys = ON')
}

function user(email: string, role: string, status = 'active', secret = password): number {
  return Number(
    run('INSERT INTO users (email, password_hash, role, status) VALUES (?, ?, ?, ?)', email, secret, role, status)
      .lastInsertRowid,
  )
}

function clinic(
  ownerId: number,
  data: Record<string, unknown>,
): number {
  const id = Number(
    run(
      `INSERT INTO clinics
        (user_id, name, description, phone, email, address, city, state, latitude, longitude,
         photos, documents, verification_status, verification_note, reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ownerId,
      data.name,
      data.description,
      data.phone,
      data.email,
      data.address,
      data.city,
      data.state,
      data.latitude,
      data.longitude,
      stringifyJson(data.photos),
      stringifyJson(data.documents),
      data.verification_status,
      data.verification_note ?? null,
      data.verification_status === 'approved' ? now() : null,
    ).lastInsertRowid,
  )
  return id
}

function shelter(ownerId: number, data: Record<string, unknown>): number {
  return Number(
    run(
      `INSERT INTO shelters
        (user_id, name, description, phone, email, address, city, state, latitude, longitude,
         photos, documents, verification_status, verification_note, reviewed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ownerId,
      data.name,
      data.description,
      data.phone,
      data.email,
      data.address,
      data.city,
      data.state,
      data.latitude,
      data.longitude,
      stringifyJson(data.photos),
      stringifyJson(data.documents),
      data.verification_status,
      data.verification_note ?? null,
      data.verification_status === 'approved' ? now() : null,
    ).lastInsertRowid,
  )
}

function service(clinicId: number, name: string, description: string, price: number): number {
  return Number(
    run('INSERT INTO clinic_services (clinic_id, name, description, price) VALUES (?, ?, ?, ?)', clinicId, name, description, price)
      .lastInsertRowid,
  )
}

function animal(shelterId: number, data: Record<string, unknown>): number {
  return Number(
    run(
      `INSERT INTO animals
       (shelter_id, name, species, approximate_age, sex, health_status, description, photos,
        vaccines, treatments, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      shelterId,
      data.name,
      data.species,
      data.age,
      data.sex,
      data.health,
      data.description,
      stringifyJson(data.photos),
      stringifyJson(data.vaccines),
      stringifyJson(data.treatments),
      data.status,
    ).lastInsertRowid,
  )
}

function seed(): void {
  reset()

  const admin = user('admin@huellitas.mx', 'admin')
  const ana = user('ana@correo.com', 'client')
  const carlos = user('carlos@correo.com', 'client')
  const clinicOwner1 = user('contacto@vetcare.mx', 'clinic')
  const clinicOwner2 = user('contacto@petvida.mx', 'clinic')
  const clinicOwner3 = user('contacto@nuevaesperanza.mx', 'clinic')
  const shelterOwner1 = user('contacto@refugiohuellitas.mx', 'shelter')
  const shelterOwner2 = user('contacto@fundacionpatitas.mx', 'shelter')
  const shelterOwner3 = user('contacto@nuevoamanecer.mx', 'shelter')
  const suspended = user('suspendido@correo.com', 'client', 'suspended')
  const valeria = user('nuevo.cliente@correo.com', 'client', 'active', pruebaPassword)
  const sofia = user('cliente.demo2@correo.com', 'client', 'active', demoPassword)
  const clinicOwner4 = user('nueva.clinica@correo.com', 'clinic', 'active', pruebaPassword)
  const clinicOwner5 = user('clinica.demo2@correo.com', 'clinic', 'active', demoPassword)
  const shelterOwner4 = user('nuevo.refugio@correo.com', 'shelter', 'active', pruebaPassword)
  const shelterOwner5 = user('refugio.demo2@correo.com', 'shelter', 'active', demoPassword)

  run('INSERT INTO user_avatars (user_id, avatar_url) VALUES (?, ?)', admin, AVATARS.admin)
  run('INSERT INTO user_avatars (user_id, avatar_url) VALUES (?, ?)', ana, AVATARS.ana)
  run('INSERT INTO user_avatars (user_id, avatar_url) VALUES (?, ?)', clinicOwner1, AVATARS.clinica)
  run('INSERT INTO user_avatars (user_id, avatar_url) VALUES (?, ?)', shelterOwner1, AVATARS.refugio)

  run('INSERT INTO client_profiles (user_id, name, phone, city, about, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    ana, 'Ana López', '55 1234 5678', 'Ciudad de México', 'Amante de los animales y voluntaria en rescates.', AVATARS.ana)
  run('INSERT INTO client_profiles (user_id, name, phone, city, about, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    carlos, 'Carlos Ruiz', '55 8765 4321', 'Ciudad de México', 'Padre de Bruno y futuro adoptante.', PHOTOS.dog2)
  run('INSERT INTO client_profiles (user_id, name, phone, city) VALUES (?, ?, ?, ?)',
    suspended, 'Usuario suspendido', '55 0000 0000', 'Guadalajara')
  run('INSERT INTO client_profiles (user_id, name, phone, city, about, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    valeria, 'Valeria Martínez', '55 1812 3344', 'Ciudad de México', 'Conviví con rescatistas y hoy busco dar un hogar responsable a un peludo.', PHOTOS.dog5)
  run('INSERT INTO client_profiles (user_id, name, phone, city, about, avatar_url) VALUES (?, ?, ?, ?, ?, ?)',
    sofia, 'Sofía Ramírez', '81 2244 7788', 'Monterrey', 'Amante de los gatos y voluntaria en campañas de esterilización.', PHOTOS.cat5)

  const c1 = clinic(clinicOwner1, {
    name: 'VetCare Centro',
    description: 'Clínica veterinaria de atención integral con más de 12 años cuidando a tus mascotas. Consulta, vacunación, esterilización y urgencias.',
    phone: '55 5555 1234',
    email: 'contacto@vetcare.mx',
    address: 'Av. Insurgentes Sur 1234, Roma Norte',
    city: 'Ciudad de México',
    state: 'CDMX',
    latitude: 19.4189,
    longitude: -99.1632,
    photos: [PHOTOS.clinic1, PHOTOS.clinic3, PHOTOS.clinic4],
    documents: ['cedula-profesional.pdf', 'permiso-sanitario.pdf'],
    verification_status: 'approved',
  })
  const c2 = clinic(clinicOwner2, {
    name: 'Clínica PetVida',
    description: 'Espacio moderno y cálido para el cuidado de perros y gatos. Atención personalizada por especialistas.',
    phone: '55 2222 8899',
    email: 'contacto@petvida.mx',
    address: 'Av. Chapultepec 456, Juárez',
    city: 'Ciudad de México',
    state: 'CDMX',
    latitude: 19.4265,
    longitude: -99.1612,
    photos: [PHOTOS.clinic2, PHOTOS.clinic5, PHOTOS.cat4],
    documents: ['cedula-profesional.pdf'],
    verification_status: 'approved',
  })
  const c3 = clinic(clinicOwner3, {
    name: 'Clínica Nueva Esperanza',
    description: 'Consultorio veterinario en Guadalajara con atención personalizada a perros y gatos.',
    phone: '33 1234 9988',
    email: 'contacto@nuevaesperanza.mx',
    address: 'Av. Reforma 789, Guadalajara Centro',
    city: 'Guadalajara',
    state: 'Jalisco',
    latitude: 20.6736,
    longitude: -103.344,
    photos: [PHOTOS.clinic5, PHOTOS.dog6],
    documents: ['cedula-profesional.pdf'],
    verification_status: 'pending',
  })
  const c4 = clinic(clinicOwner4, {
    name: 'Clínica Veterinaria Huellas de Amor',
    description: 'Consultorio familiar donde cada mascota recibe atención cercana, diagnóstico claro y un plan de cuidado hecho a su medida.',
    phone: '33 2874 6690',
    email: 'nueva.clinica@correo.com',
    address: 'Av. Chapultepec Sur 1120, Americana',
    city: 'Guadalajara',
    state: 'Jalisco',
    latitude: 20.6689,
    longitude: -103.3731,
    photos: [PHOTOS.clinic4, PHOTOS.cat4, PHOTOS.dog7],
    documents: ['cedula-profesional.pdf'],
    verification_status: 'approved',
  })
  const c5 = clinic(clinicOwner5, {
    name: 'Veterinaria Patitas Felices',
    description: 'Clínica de atención integral para perros y gatos: consulta, vacunas, esterilización y cuidado dermatológico con equipo especializado.',
    phone: '81 8362 4410',
    email: 'clinica.demo2@correo.com',
    address: 'Av. Lázaro Cárdenas 2400, Valle Oriente',
    city: 'Monterrey',
    state: 'Nuevo León',
    latitude: 25.6428,
    longitude: -100.3176,
    photos: [PHOTOS.clinic3, PHOTOS.dog8, PHOTOS.clinic1],
    documents: ['cedula-profesional.pdf', 'permiso-sanitario.pdf'],
    verification_status: 'approved',
  })

  const s1 = service(c1, 'Consulta general', 'Evaluación completa de salud, diagnóstico y plan de cuidado.', 450)
  const s2 = service(c1, 'Vacunación', 'Aplicación de vacuna y registro en el expediente digital.', 320)
  const s3 = service(c1, 'Desparasitación', 'Tratamiento antiparasitario interno y externo.', 280)
  const s4 = service(c1, 'Esterilización', 'Cirugía con valoración preoperatoria y seguimiento.', 1800)
  const s5 = service(c1, 'Baño médico', 'Limpieza y cuidado dermatológico.', 400)
  const s6 = service(c2, 'Consulta general', 'Atención individualizada para perros y gatos.', 500)
  const s7 = service(c2, 'Vacunación', 'Vacunas para perros y gatos con registro digital.', 350)
  const s8 = service(c2, 'Ultrasonido', 'Estudio de imagen diagnóstico.', 950)
  const s9 = service(c2, 'Limpieza dental', 'Limpieza y evaluación bucal.', 1200)
  service(c4, 'Consulta general', 'Revisión completa y recomendaciones personalizadas.', 420)
  service(c4, 'Vacunación', 'Esquema de vacunas con registro en el expediente digital.', 300)
  service(c4, 'Baño y peluquería', 'Baño, cepillado y cuidado de oídos y uñas.', 380)
  service(c4, 'Esterilización', 'Cirugía segura con valoración previa y seguimiento.', 1600)
  service(c5, 'Consulta general', 'Valoración de salud y plan de tratamiento.', 480)
  service(c5, 'Vacunación', 'Vacunación para perros y gatos con cartilla digital.', 340)
  service(c5, 'Desparasitación', 'Control de parásitos internos y externos.', 290)
  service(c5, 'Limpieza dental', 'Evaluación bucal y limpieza profesional.', 1150)

  for (const clinicId of [c1, c2, c4, c5]) {
    for (let day = 1; day <= 6; day++) {
      run('INSERT INTO clinic_hours (clinic_id, day_of_week, open_time, close_time, slot_minutes, available) VALUES (?, ?, ?, ?, ?, ?)',
        clinicId, day, '09:00', '18:00', 30, 1)
    }
  }

  const sh1 = shelter(shelterOwner1, {
    name: 'Refugio Huellitas',
    description: 'Rescatamos, rehabilitamos y buscamos hogares responsables para perros y gatos en situación de calle.',
    phone: '55 4444 2211',
    email: 'contacto@refugiohuellitas.mx',
    address: 'Calle Alcatraz 45, Coyoacán',
    city: 'Ciudad de México',
    state: 'CDMX',
    latitude: 19.3498,
    longitude: -99.1626,
    photos: [PHOTOS.shelter1, PHOTOS.shelter4, PHOTOS.dog3],
    documents: ['registro-civil.pdf'],
    verification_status: 'approved',
  })
  const sh2 = shelter(shelterOwner2, {
    name: 'Fundación Patitas',
    description: 'Fundación dedicada al rescate y adopción responsable en el área metropolitana.',
    phone: '55 7788 9900',
    email: 'contacto@fundacionpatitas.mx',
    address: ' Blvd. Manuel Ávila Camacho 120, Naucalpan',
    city: 'Naucalpan',
    state: 'Estado de México',
    latitude: 19.5644,
    longitude: -99.2813,
    photos: [PHOTOS.shelter2, PHOTOS.shelter5, PHOTOS.dog2],
    documents: ['registro-civil.pdf'],
    verification_status: 'approved',
  })
  shelter(shelterOwner3, {
    name: 'Refugio Nuevo Amanecer',
    description: 'Espacio de rescate y rehabilitación para animales que esperan una segunda oportunidad.',
    phone: '33 5566 7788',
    email: 'contacto@nuevoamanecer.mx',
    address: 'Calle Olivo 12, Zapopan',
    city: 'Zapopan',
    state: 'Jalisco',
    latitude: 20.7212,
    longitude: -103.3906,
    photos: [PHOTOS.shelter3, PHOTOS.dog6],
    documents: ['registro-civil.pdf'],
    verification_status: 'pending',
  })
  const sh4 = shelter(shelterOwner4, {
    name: 'Refugio Corazones Peludos',
    description: 'Rescatamos perros y gatos en situación vulnerable, los rehabilitamos y buscamos familias comprometidas para cada uno.',
    phone: '55 2047 8813',
    email: 'nuevo.refugio@correo.com',
    address: 'Calle Lupita 27, La Roma',
    city: 'Naucalpan',
    state: 'Estado de México',
    latitude: 19.5631,
    longitude: -99.2825,
    photos: [PHOTOS.shelter4, PHOTOS.dog4, PHOTOS.cat4],
    documents: ['registro-civil.pdf'],
    verification_status: 'approved',
  })
  const sh5 = shelter(shelterOwner5, {
    name: 'Fundación Huella Dulce',
    description: 'Fundación monterregense dedicada al rescate, atención médica y adopción responsable de animales sin hogar.',
    phone: '81 3315 9042',
    email: 'refugio.demo2@correo.com',
    address: 'Privada Agustín Lara 318, Cumbres',
    city: 'Monterrey',
    state: 'Nuevo León',
    latitude: 25.7081,
    longitude: -100.3403,
    photos: [PHOTOS.shelter5, PHOTOS.cat5, PHOTOS.dog7],
    documents: ['registro-civil.pdf'],
    verification_status: 'approved',
  })

  const luna = Number(run('INSERT INTO pets (owner_id, name, species, breed, sex, birth_date, photo_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ana, 'Luna', 'dog', 'Labrador', 'female', '2021-04-12', PHOTOS.dog1, 'Muy dócil, le gusta correr.').lastInsertRowid)
  const mimi = Number(run('INSERT INTO pets (owner_id, name, species, breed, sex, birth_date, photo_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ana, 'Mimi', 'cat', 'Siamés', 'female', '2022-08-03', PHOTOS.cat1, 'Come poco, requiere seguimiento.').lastInsertRowid)
  const bruno = Number(run('INSERT INTO pets (owner_id, name, species, breed, sex, birth_date, photo_url, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    carlos, 'Bruno', 'dog', 'Boxer', 'male', '2020-02-20', PHOTOS.dog2, 'Alérgico al pollo.').lastInsertRowid)

  run('INSERT INTO medical_records (pet_id, clinic_id, type, title, description, record_date) VALUES (?, ?, ?, ?, ?, ?)',
    luna, c1, 'vacuna', 'Vacuna antirrábica', 'Aplicación de vacuna antirrábica anual.', dayOffset(-60))
  run('INSERT INTO medical_records (pet_id, clinic_id, type, title, description, record_date) VALUES (?, ?, ?, ?, ?, ?)',
    luna, c1, 'consulta', 'Chequeo general', 'Peso 24 kg, estado general excelente.', dayOffset(-10))
  run('INSERT INTO medical_records (pet_id, clinic_id, type, title, description, record_date) VALUES (?, ?, ?, ?, ?, ?)',
    mimi, c2, 'consulta', 'Valoración digestiva', 'Se recomienda dieta de eliminación por dos semanas.', dayOffset(-25))
  run('INSERT INTO medical_records (pet_id, clinic_id, type, title, description, record_date) VALUES (?, ?, ?, ?, ?, ?)',
    bruno, c1, 'tratamiento', 'Dermatitis alérgica', 'Tratamiento tópico y cambio de alimento.', dayOffset(-40))

  function appointment(
    clientId: number, clinicId: number, petId: number, serviceId: number,
    offset: number, time: string, status: string, paymentStatus: string, total: number,
  ): number {
    const id = Number(
      run(
        `INSERT INTO appointments (client_id, clinic_id, pet_id, service_id, date, time, total, status, payment_status, decided_at, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        clientId, clinicId, petId, serviceId, dayOffset(offset), time, total, status,
        paymentStatus, status === 'pending_payment' ? null : timestampOffset(offset),
        status === 'completed' ? timestampOffset(offset) : null,
      ).lastInsertRowid,
    )
    run(
      `INSERT INTO payments (appointment_id, client_id, amount, status, provider_reference, failure_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id, clientId, total, paymentStatus,
      paymentStatus === 'failed' ? null : `SIM-${String(id).padStart(6, '0')}`,
      paymentStatus === 'failed' ? 'Fondos insuficientes (simulación)' : null,
      timestampOffset(offset - 1), now(),
    )
    return id
  }

  appointment(ana, c1, luna, s1, 2, '10:00', 'confirmed', 'succeeded', 450)
  appointment(ana, c1, mimi, s2, 1, '11:30', 'pending_acceptance', 'succeeded', 320)
  appointment(ana, c2, luna, s9, -10, '16:00', 'completed', 'succeeded', 1200)
  appointment(ana, c1, luna, s3, -5, '12:00', 'refunded', 'refunded', 280)
  appointment(ana, c1, luna, s4, -3, '09:30', 'refund_pending', 'refund_pending', 1800)
  appointment(ana, c1, luna, s5, -1, '13:00', 'payment_failed', 'failed', 400)
  appointment(carlos, c2, bruno, s6, 4, '09:00', 'confirmed', 'succeeded', 500)
  appointment(carlos, c1, bruno, s7, -20, '15:00', 'completed', 'succeeded', 350)

  const chispa = animal(sh1, {
    name: 'Chispa', species: 'dog', age: '2 años', sex: 'female', health: 'Saludable, vacunada y desparasitada',
    description: 'Muy cariñosa y juguetona. Se lleva bien con otros perros y con niños.',
    photos: [PHOTOS.dog3, PHOTOS.dog4], vaccines: ['Antirrábica', 'Moquillo', 'Parvovirus'], treatments: ['Desparasitación'], status: 'available',
  })
  const mochi = animal(sh1, {
    name: 'Mochi', species: 'cat', age: '1 año', sex: 'male', health: 'Saludable',
    description: 'Gato tierno y curioso, perfecto para un hogar tranquilo.',
    photos: [PHOTOS.cat2, PHOTOS.cat6], vaccines: ['Antirrábica', 'Trivalente'], treatments: [], status: 'adopted',
  })
  const toby = animal(sh1, {
    name: 'Toby', species: 'dog', age: '4 años', sex: 'male', health: 'En recuperación de una lesión en la pata',
    description: 'Tranquilo y muy leal. Actualmente en proceso de adopción.',
    photos: [PHOTOS.dog1], vaccines: ['Antirrábica'], treatments: ['Antiinflamatorio'], status: 'in_process',
  })
  const nina = animal(sh1, {
    name: 'Nina', species: 'cat', age: '3 años', sex: 'female', health: 'Saludable',
    description: 'Ya encontró su hogar definitivo.',
    photos: [PHOTOS.cat3], vaccines: ['Antirrábica'], treatments: [], status: 'adopted',
  })
  const rocky = animal(sh2, {
    name: 'Rocky', species: 'dog', age: '5 meses', sex: 'male', health: 'Saludable, en crecimiento',
    description: 'Cachorro enérgico que necesita un hogar activo.',
    photos: [PHOTOS.dog2, PHOTOS.dog7], vaccines: ['Moquillo', 'Parvovirus'], treatments: [], status: 'available',
  })
  const pelusa = animal(sh2, {
    name: 'Pelusa', species: 'cat', age: '2 años', sex: 'female', health: 'Saludable',
    description: 'Muy hogareña, le encanta estar en el regazo.',
    photos: [PHOTOS.cat1, PHOTOS.cat5], vaccines: ['Antirrábica'], treatments: [], status: 'available',
  })
  const cervantes = animal(sh4, {
    name: 'Cervantes', species: 'dog', age: '1 año', sex: 'male', health: 'Saludable, vacunado y desparasitado',
    description: 'Perro muy sociable y paciente. Le encanta caminar y llevarse bien con otras mascotas.',
    photos: [PHOTOS.dog5, PHOTOS.dog4], vaccines: ['Antirrábica', 'Moquillo', 'Parvovirus'], treatments: ['Desparasitación'], status: 'available',
  })
  const almendra = animal(sh4, {
    name: 'Almendra', species: 'cat', age: '8 meses', sex: 'female', health: 'Saludable',
    description: 'Gatita dulce y juguetona que se adapta muy bien a departamentos pequeños.',
    photos: [PHOTOS.cat4, PHOTOS.cat6], vaccines: ['Antirrábica', 'Trivalente'], treatments: [], status: 'available',
  })
  const nube = animal(sh5, {
    name: 'Nube', species: 'dog', age: '2 años', sex: 'female', health: 'Saludable, esterilizada',
    description: 'Tranquila y muy cariñosa. Busca una familia que le dé calma y mucho amor.',
    photos: [PHOTOS.dog6, PHOTOS.dog8], vaccines: ['Antirrábica', 'Moquillo'], treatments: ['Esterilización'], status: 'available',
  })
  const canela = animal(sh5, {
    name: 'Canela', species: 'cat', age: '1 año', sex: 'female', health: 'Saludable',
    description: 'Gata curiosa y tierna, le gusta observar el mundo desde la ventana.',
    photos: [PHOTOS.cat3, PHOTOS.cat5], vaccines: ['Antirrábica'], treatments: [], status: 'available',
  })

  const post1 = Number(run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    chispa, sh1, 'Conoce a Chispa', 'Busca una familia con espacio y tiempo para jugar con ella.', 'Hogar con patio o paseos diarios.').lastInsertRowid)
  const post2 = Number(run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    mochi, sh1, 'Mochi busca hogar', 'Un gato dulce que se adapta fácil a departamentos.', 'Acepta departamento, sin otras mascotas.').lastInsertRowid)
  const post3 = Number(run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    toby, sh1, 'Dale una oportunidad a Toby', 'Toby está en recuperación y busca adoptante comprometido.', 'Persona responsable con tiempo para su recuperación.').lastInsertRowid)
  const post4 = Number(run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    rocky, sh2, 'Rocky quiere una familia', 'Cachorro lleno de energía y cariño.', 'Familia activa, compromiso a largo plazo.').lastInsertRowid)
  const post5 = Number(run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    pelusa, sh2, 'Adopta a Pelusa', 'Gata tranquila y cariñosa.', 'Hogar tranquilo y seguro.').lastInsertRowid)
  run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    cervantes, sh4, 'Cervantes busca familia', 'Un compañero leal para caminatas y tardes en casa.', 'Hogar con espacio o paseos diarios.')
  run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    almendra, sh4, 'Conoce a Almendra', 'Gatita muy cariñosa que se adapta a la vida en departamento.', 'Departamento seguro y sin otras mascotas.')
  run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    nube, sh5, 'Nube quiere un hogar', 'Una perrita tranquila que busca una familia amorosa.', 'Hogar tranquilo con tiempo para ella.')
  run('INSERT INTO adoption_posts (animal_id, shelter_id, title, description, requirements) VALUES (?, ?, ?, ?, ?)',
    canela, sh5, 'Adopta a Canela', 'Gata curiosa y muy tierna, ideal para un hogar con ventana soleada.', 'Hogar seguro y atención diaria.')
  run('UPDATE adoption_posts SET available = 0 WHERE id IN (?, ?)', post2, post3)

  const app1 = Number(run(
    `INSERT INTO adoption_applications (post_id, animal_id, applicant_id, shelter_id, message, experience, housing, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    post1, chispa, ana, sh1, 'Me encantaría adoptarla, tengo experiencia con perros.', 'He tenido perros por 10 años.', 'Casa con patio.', 'interview', timestampOffset(-3), now(),
  ).lastInsertRowid)
  run('INSERT INTO interviews (application_id, scheduled_at, notes, outcome) VALUES (?, ?, ?, ?)',
    app1, timestampOffset(1), 'Entrevista inicial por videollamada, familia muy comprometida.', 'Pendiente')
  run('INSERT INTO evaluations (application_id, score, result, notes) VALUES (?, ?, ?, ?)',
    app1, 88, 'favorable', 'Buen hogar, experiencia y estabilidad.')

  const app2 = Number(run(
    `INSERT INTO adoption_applications (post_id, animal_id, applicant_id, shelter_id, message, experience, housing, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    post4, rocky, carlos, sh2, 'Quiero adoptar a Rocky, tengo otro perro y se llevan bien.', 'Tengo un perro adulto.', 'Casa con jardín.', 'submitted',
  ).lastInsertRowid)
  const app3 = Number(run(
    `INSERT INTO adoption_applications (post_id, animal_id, applicant_id, shelter_id, message, experience, housing, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    post2, mochi, ana, sh1, 'Me gustaría darle un hogar a Mochi.', 'Tengo una gata en casa.', 'Departamento.', 'finalized',
  ).lastInsertRowid)
  const mochiAdoption = Number(run(
    'INSERT INTO adoptions (application_id, animal_id, adopter_id, shelter_id, delivered_at, notes) VALUES (?, ?, ?, ?, ?, ?)',
    app3, mochi, ana, sh1, timestampOffset(-15), 'Entrega realizada en el refugio con carta de compromiso.',
  ).lastInsertRowid)
  run('INSERT INTO followups (adoption_id, visit_date, wellbeing, notes) VALUES (?, ?, ?, ?)',
    mochiAdoption, dayOffset(-7), 'excelente', 'Se adaptó perfectamente al hogar.')

  const app4 = Number(run(
    `INSERT INTO adoption_applications (post_id, animal_id, applicant_id, shelter_id, message, experience, housing, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    post5, pelusa, carlos, sh2, 'Solicito información para adoptar a Pelusa.', 'Sin experiencia previa.', 'Departamento.', 'reviewing',
  ).lastInsertRowid)

  run('INSERT INTO lost_pets (user_id, name, species, description, last_seen_at, city, latitude, longitude, photo_url, contact_phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ana, 'Coco', 'dog', 'Perro pequeño color café, sin collar, muy tímido.', dayOffset(-2), 'Ciudad de México', 19.4192, -99.1621, PHOTOS.dog3, '55 1234 5678')
  run('INSERT INTO lost_pets (user_id, name, species, description, last_seen_at, city, latitude, longitude, photo_url, contact_phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    carlos, 'Sasha', 'cat', 'Gata blanca con ojos verdes, desapareció en la colonia.', dayOffset(-1), 'Ciudad de México', 19.4251, -99.1604, PHOTOS.cat2, '55 8765 4321')
  run('INSERT INTO lost_pets (user_id, name, species, description, last_seen_at, city, latitude, longitude, photo_url, contact_phone, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ana, 'Pepito', 'dog', 'Perro gris, fue visto cerca del parque.', dayOffset(-6), 'Naucalpan', 19.5632, -99.2801, PHOTOS.dog1, '55 1234 5678', 'found')

  run('INSERT INTO favorites (user_id, target_type, target_id) VALUES (?, ?, ?)', ana, 'clinic', c1)
  run('INSERT INTO favorites (user_id, target_type, target_id) VALUES (?, ?, ?)', ana, 'clinic', c2)
  run('INSERT INTO favorites (user_id, target_type, target_id) VALUES (?, ?, ?)', ana, 'animal', chispa)

  run('INSERT INTO notifications (user_id, title, message, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ana, 'Cita confirmada', 'VetCare Centro confirmó tu consulta para Luna.', 'appointment', '/cliente/citas', now())
  run('INSERT INTO notifications (user_id, title, message, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ana, 'Reembolso completado', 'Tu reembolso por Desparasitación fue confirmado.', 'payment', '/cliente/pagos', now())
  run('INSERT INTO notifications (user_id, title, message, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    clinicOwner1, 'Nueva solicitud de reservación', 'Ana López quiere agendar Vacunación para Mimi.', 'appointment', '/clinica/solicitudes', now())
  run('INSERT INTO notifications (user_id, title, message, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    shelterOwner1, 'Nueva solicitud de adopción', 'Ana López aplicó para adoptar a Chispa.', 'adoption', '/refugio/solicitudes', now())
  run('INSERT INTO notifications (user_id, title, message, type, link, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    admin, 'Solicitudes pendientes', 'Hay 1 clínica y 1 refugio esperando verificación.', 'info', '/admin/verificaciones', now())

  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de clínica', 'clinic', c1, 'VetCare Centro aprobada tras revisar documentación.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de clínica', 'clinic', c2, 'Clínica PetVida aprobada tras revisar documentación.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de refugio', 'shelter', sh1, 'Refugio Huellitas aprobado.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de refugio', 'shelter', sh2, 'Fundación Patitas aprobada.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de clínica', 'clinic', c4, 'Clínica Veterinaria Huellas de Amor aprobada tras revisar documentación.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de clínica', 'clinic', c5, 'Veterinaria Patitas Felices aprobada tras revisar documentación.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de refugio', 'shelter', sh4, 'Refugio Corazones Peludos aprobado.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Aprobación de refugio', 'shelter', sh5, 'Fundación Huella Dulce aprobada.')
  run('INSERT INTO admin_logs (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
    admin, 'Suspensión de cuenta', 'user', suspended, 'Cuenta suspendida por actividad sospechosa.')

  console.log('✓ Base de datos Huellitas lista con datos de ejemplo.')
  console.log('  Contraseña de las cuentas originales: huellitas123')
  console.log('  Contraseña de las cuentas de prueba: Huellitas2026! y Demo2026!')
  console.log('  Cuentas: admin@huellitas.mx, ana@correo.com, contacto@vetcare.mx, contacto@refugiohuellitas.mx')
}

export function seedDatabase(): void {
  try {
    db.exec('BEGIN')
    seed()
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    console.error(error)
    process.exitCode = 1
  }
}

// Solo siembra cuando se ejecuta directamente ("npm run seed").
// Si el módulo se importa (arranque del API), no hace nada por sí solo.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seedDatabase()
}
