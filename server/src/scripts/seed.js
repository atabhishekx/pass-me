import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { CheckInLog } from '../models/CheckInLog.js';
import { Event } from '../models/Event.js';
import { Registration } from '../models/Registration.js';
import { User } from '../models/User.js';
import { generateQrDataUrl } from '../utils/qr.js';

const ADMIN_EMAIL = (process.env.DEMO_ADMIN_EMAIL || 'admin@passme.test').toLowerCase();
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || 'Admin@123';
const STUDENT_EMAIL = (process.env.DEMO_STUDENT_EMAIL || 'student@passme.test').toLowerCase();
const STUDENT_PASSWORD = process.env.DEMO_STUDENT_PASSWORD || 'Student@123';

const daysFromNow = (days, hour = 10, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const daysAgo = (days, hour = 11, minute = 15) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const ensureUser = async ({ name, email, password, role, department, yearOfStudy, studentId }) => {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      name,
      email,
      password,
      role,
      institution: env.institutionName,
      department,
      yearOfStudy: yearOfStudy || '',
      studentId: studentId || '',
    });
    console.log(`[seed] Created ${role}: ${email}`);
  } else {
    console.log(`[seed] User exists: ${email}`);
  }
  return user;
};

// Authentic TCET Mumbai events grounded in TSDW, Life@TCET, ACM SIGAI, S4DS, CSI-TCET & IETE-TCET
const sampleEvents = (adminId) => [
  {
    title: 'Hackanova 4.0',
    description:
      '2-day interdisciplinary coding hackathon on AI/ML & Blockchain under the theme "Redefining Norms through Intelligence". Includes Software and Hardware innovation tracks for teams of 2–4 builders.',
    category: 'technical',
    tags: ['hackathon', 'ai', 'ml', 'blockchain'],
    bannerUrl:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(14, 9, 0),
    venue: 'TCET Campus Auditorium & Labs',
    ticketPrice: 0,
    capacity: 240,
    organizerName: 'CSI-TCET & AI Dept',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Zephyr 2026 — Annual Technical Festival',
    description:
      'TCET’s flagship multi-day technical symposium organized by TSDW alongside ACM SIGAI, CSI, IEEE, and OWASP. Features 60+ coding contests, robotics challenges, CTF cybersecurity rounds, and hands-on tech workshops.',
    category: 'technical',
    tags: ['zephyr', 'tech-fest', 'robotics', 'ctf'],
    bannerUrl:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(21, 9, 30),
    venue: 'TCET Main Campus, Kandivali (E)',
    ticketPrice: 199,
    capacity: 500,
    organizerName: 'TSDW · ACM SIGAI · CSI-TCET',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'LeaderCon 2026',
    description:
      'One-day student leadership conference featuring keynote talks and fireside panels with industry leaders, founders, and notable TCET alumni.',
    category: 'guest-lecture',
    tags: ['leadership', 'career', 'seminar'],
    bannerUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(10, 10, 0),
    venue: 'TCET Main Auditorium',
    ticketPrice: 0,
    capacity: 300,
    organizerName: 'TSDW Student Council',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Reflex 8.0 — E-Games Tournament',
    description:
      'TCET’s high-energy e-sports competition featuring online preliminary brackets and offline LAN finals on campus across popular tactical and arena titles.',
    category: 'sports',
    tags: ['esports', 'gaming', 'lan-finals'],
    bannerUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(8, 13, 0),
    venue: 'Campus Gaming Lab, Wing B',
    ticketPrice: 99,
    capacity: 128,
    organizerName: 'TSDW Sports & E-Sports',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Bollywood Day & Talent Hunt',
    description:
      'Campus-wide cultural showcase celebrating singing, solo & group dance, costume contests, and live stage performances under a classic Bollywood theme.',
    category: 'cultural',
    tags: ['cultural', 'dance', 'singing', 'talent'],
    bannerUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(16, 15, 30),
    venue: 'TCET Open Air Amphitheatre',
    ticketPrice: 0,
    capacity: 450,
    organizerName: 'TSDW Cultural Council',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Garba Day 2026',
    description:
      'Annual Navratri Garba celebration featuring live dhol, traditional Gujarati attire, group choreography rounds, and festive campus energy.',
    category: 'cultural',
    tags: ['garba', 'navratri', 'festival'],
    bannerUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(28, 17, 30),
    venue: 'TCET Auditorium / Ganesh Hall',
    ticketPrice: 149,
    capacity: 600,
    organizerName: 'TSDW Cultural Council',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Debate E-Darbar 2026',
    description:
      'Inter-collegiate parliamentary debate competition with intra-college preliminary rounds followed by heated finals judged by faculty and literary alumni.',
    category: 'club',
    tags: ['debate', 'literary', 'speaking'],
    bannerUrl:
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(11, 14, 0),
    venue: 'Seminar Hall A, 2nd Floor',
    ticketPrice: 0,
    capacity: 120,
    organizerName: 'TSDW Literary Wing',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Techvision 2026 — Tech Expo',
    description:
      'One-day campus technology exhibition showcasing student engineering prototypes, live hardware demos, and project posters across departments.',
    category: 'department',
    tags: ['expo', 'prototypes', 'innovation'],
    bannerUrl:
      'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(22, 10, 0),
    venue: 'TCET Main Lobby & Atrium',
    ticketPrice: 0,
    capacity: 350,
    organizerName: 'TSDW & Engineering Depts',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Clash of Prompts (Prompt Alchemy)',
    description:
      'Hands-on AI/ML prompt engineering challenge hosted by S4DS (AI&DS). Compete on structured reasoning, creative generation, and evaluation rubrics.',
    category: 'workshop',
    tags: ['ai', 'prompts', 'ml', 's4ds'],
    bannerUrl:
      'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(6, 14, 30),
    venue: 'ML Lab, AI & DS Wing',
    ticketPrice: 0,
    capacity: 90,
    organizerName: 'S4DS (AI & DS Society)',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Dataverse 2026',
    description:
      'Competitive data-science datathon exploring real-world datasets, exploratory visualization, predictive modeling, and storytelling presentations.',
    category: 'technical',
    tags: ['datascience', 'datathon', 'analytics'],
    bannerUrl:
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(19, 9, 30),
    venue: 'TCET Analytics Lab',
    ticketPrice: 0,
    capacity: 110,
    organizerName: 'S4DS (AI & DS Society)',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Multicon-W — Engineering Conference',
    description:
      'TCET’s flagship multi-disciplinary academic conference featuring parallel research tracks in AI, IoT, clean energy, computing, and engineering management.',
    category: 'guest-lecture',
    tags: ['conference', 'research', 'ieee'],
    bannerUrl:
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(30, 9, 0),
    venue: 'TCET Conference Complex, Mumbai',
    ticketPrice: 499,
    capacity: 250,
    organizerName: 'CSI-TCET & Research Cell',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Aether — National Student Conference',
    description:
      'National student conference hosted by IETE-TCET bringing together electronics, telecom, embedded systems, and AI researchers for technical paper presentations.',
    category: 'department',
    tags: ['iete', 'electronics', 'conference'],
    bannerUrl:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(25, 10, 0),
    venue: 'Seminar Hall C, E&TC Wing',
    ticketPrice: 149,
    capacity: 150,
    organizerName: 'IETE-TCET',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Think AI 3.0',
    description:
      'Intensive AI hackathon & technical seminar hosted by IETE-TCET challenging teams to ship practical intelligent prototypes under tight demo deadlines.',
    category: 'technical',
    tags: ['ai', 'hackathon', 'iete'],
    bannerUrl:
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(17, 9, 0),
    venue: 'Innovation Lab, 4th Floor',
    ticketPrice: 0,
    capacity: 100,
    organizerName: 'IETE-TCET',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Git & GitHub: Beyond Push & Pull',
    description:
      'Practical workshop covering branching workflows, rebasing, pull request reviews, conflict resolution, and open-source collaboration habits.',
    category: 'workshop',
    tags: ['git', 'github', 'devops'],
    bannerUrl:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(5, 16, 0),
    venue: 'Lab 402, Computer Wing',
    ticketPrice: 0,
    capacity: 80,
    organizerName: 'IETE-TCET · Open Source Guild',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  // Sold-out edge-case fixture
  {
    title: 'Founders Fireside Chat (VIP Lab)',
    description:
      'Intimate roundtable session for student builders — intentionally seeded at full capacity (2/2) to test sold-out and overbooking protection.',
    category: 'department',
    tags: ['founders', 'vip', 'sold-out'],
    bannerUrl:
      'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(12, 17, 0),
    venue: 'Incubation Room 101',
    ticketPrice: 499,
    capacity: 2,
    organizerName: 'Abhishek Vishwakarma · Innovation Cell',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
];

const ensureRegistration = async (spec) => {
  const existing = await Registration.findOne({
    event: spec.event,
    user: spec.user,
    registrationStatus: { $in: ['pending', 'confirmed'] },
  });
  if (existing) return existing;

  const byCode = spec.ticketCode
    ? await Registration.findOne({ ticketCode: spec.ticketCode })
    : null;
  if (byCode) return byCode;

  const qrDataUrl =
    spec.registrationStatus === 'confirmed' && spec.ticketCode
      ? await generateQrDataUrl({
          ticketCode: spec.ticketCode,
          eventId: spec.event,
          userId: spec.user,
        })
      : '';

  return Registration.create({
    ...spec,
    qrDataUrl,
  });
};

const syncEventCounters = async (eventIds) => {
  for (const eventId of eventIds) {
    const [registeredCount, reservedCount] = await Promise.all([
      Registration.countDocuments({ event: eventId, registrationStatus: 'confirmed' }),
      Registration.countDocuments({ event: eventId, registrationStatus: 'pending' }),
    ]);
    await Event.updateOne({ _id: eventId }, { $set: { registeredCount, reservedCount } });
  }
};

const seed = async () => {
  if (env.isProduction) {
    console.error('[seed] Refusing to seed demo accounts in production.');
    process.exit(1);
  }

  try {
    await connectDB();

    const admin = await ensureUser({
      name: 'Abhishek Vishwakarma',
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      department: 'AI & ML — Event Operations',
      studentId: 'PM-ADM-001',
    });

    const sanchita = await ensureUser({
      name: 'Sanchita Warkad',
      email: STUDENT_EMAIL,
      password: STUDENT_PASSWORD,
      role: 'student',
      department: 'AI & ML',
      yearOfStudy: 'TE',
      studentId: 'PM-DEMO-001',
    });

    const radha = await ensureUser({
      name: 'Radha',
      email: 'radha@passme.test',
      password: STUDENT_PASSWORD,
      role: 'student',
      department: 'Computer Engineering',
      yearOfStudy: 'SE',
      studentId: 'PM-DEMO-002',
    });

    const krishna = await ensureUser({
      name: 'Krishna',
      email: 'krishna@passme.test',
      password: STUDENT_PASSWORD,
      role: 'student',
      department: 'AI & DS',
      yearOfStudy: 'BE',
      studentId: 'PM-DEMO-003',
    });

    const eventMap = {};
    let upsertedEvents = 0;
    for (const item of sampleEvents(admin._id)) {
      const existing = await Event.findOne({ title: item.title });
      if (!existing) {
        eventMap[item.title] = await Event.create(item);
        upsertedEvents += 1;
      } else {
        // Keep event details/tags fresh without wiping counters
        existing.description = item.description;
        existing.tags = item.tags;
        existing.organizerName = item.organizerName;
        existing.venue = item.venue;
        existing.bannerUrl = item.bannerUrl;
        await existing.save();
        eventMap[item.title] = existing;
      }
    }

    const hackanova = eventMap['Hackanova 4.0'];
    const zephyr = eventMap['Zephyr 2026 — Annual Technical Festival'];
    const reflex = eventMap['Reflex 8.0 — E-Games Tournament'];
    const garba = eventMap['Garba Day 2026'];
    const promptClash = eventMap['Clash of Prompts (Prompt Alchemy)'];
    const multicon = eventMap['Multicon-W — Engineering Conference'];
    const vip = eventMap['Founders Fireside Chat (VIP Lab)'];

    const regSpecs = [
      {
        event: hackanova._id,
        user: sanchita._id,
        ticketCode: 'PM-A4C00001',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: false,
        createdAt: daysAgo(5, 10, 15),
      },
      {
        event: zephyr._id,
        user: radha._id,
        ticketCode: 'PM-2E9F0002',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: zephyr.ticketPrice,
        razorpayOrderId: 'order_SeedZephyr001',
        razorpayPaymentId: 'pay_SeedZephyr001',
        checkedIn: true,
        checkedInAt: daysAgo(1, 17, 45),
        checkedInBy: admin._id,
        createdAt: daysAgo(6, 12, 30),
      },
      {
        event: reflex._id,
        user: krishna._id,
        ticketCode: 'PM-3EF10003',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: reflex.ticketPrice,
        razorpayOrderId: 'order_SeedReflex001',
        razorpayPaymentId: 'pay_SeedReflex001',
        checkedIn: false,
        createdAt: daysAgo(4, 15, 0),
      },
      {
        event: garba._id,
        user: sanchita._id,
        ticketCode: 'PM-6A4B0004',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: garba.ticketPrice,
        razorpayOrderId: 'order_SeedGarba001',
        razorpayPaymentId: 'pay_SeedGarba001',
        checkedIn: false,
        createdAt: daysAgo(3, 18, 20),
      },
      {
        event: promptClash._id,
        user: krishna._id,
        ticketCode: 'PM-9F1A0005',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: false,
        createdAt: daysAgo(2, 11, 5),
      },
      {
        event: multicon._id,
        user: radha._id,
        registrationStatus: 'pending',
        paymentStatus: 'pending',
        amountPaid: multicon.ticketPrice,
        razorpayOrderId: 'order_SeedMultiPend01',
        reservationExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        checkedIn: false,
        createdAt: daysAgo(0, 10, 0),
      },
      {
        event: vip._id,
        user: sanchita._id,
        ticketCode: 'PM-C0FFEE01',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: vip.ticketPrice,
        razorpayOrderId: 'order_SeedVip001',
        razorpayPaymentId: 'pay_SeedVip001',
        checkedIn: false,
        createdAt: daysAgo(8, 10, 0),
      },
      {
        event: vip._id,
        user: radha._id,
        ticketCode: 'PM-C0FFEE02',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: vip.ticketPrice,
        razorpayOrderId: 'order_SeedVip002',
        razorpayPaymentId: 'pay_SeedVip002',
        checkedIn: true,
        checkedInAt: daysAgo(0, 10, 45),
        checkedInBy: admin._id,
        createdAt: daysAgo(7, 19, 30),
      },
    ];

    let createdRegs = 0;
    let zephyrReg = null;
    for (const spec of regSpecs) {
      const before = await Registration.exists({
        event: spec.event,
        user: spec.user,
        ...(spec.ticketCode && { ticketCode: spec.ticketCode }),
      });
      const reg = await ensureRegistration(spec);
      if (!before) createdRegs += 1;
      if (spec.ticketCode === 'PM-2E9F0002') zephyrReg = reg;
    }

    await syncEventCounters(Object.values(eventMap).map((e) => e._id));

    if (zephyrReg) {
      const existsLog = await CheckInLog.exists({ ticketCode: 'PM-2E9F0002' });
      if (!existsLog) {
        await CheckInLog.insertMany([
          {
            registration: zephyrReg._id,
            ticketCode: 'PM-2E9F0002',
            scanner: admin._id,
            valid: true,
            status: 'checked_in',
            message: 'Check-in successful for Radha.',
            attemptedAt: daysAgo(1, 17, 45),
          },
          {
            registration: zephyrReg._id,
            ticketCode: 'PM-2E9F0002',
            scanner: admin._id,
            valid: false,
            status: 'already_checked_in',
            message: 'Duplicate entry blocked: PM-2E9F0002 was already checked in.',
            attemptedAt: daysAgo(1, 17, 48),
          },
        ]);
      }
    }

    const [totalUsers, totalEvents, totalRegs, totalLogs] = await Promise.all([
      User.countDocuments(),
      Event.countDocuments(),
      Registration.countDocuments(),
      CheckInLog.countDocuments(),
    ]);

    console.log(
      `[seed] TCET seed complete. Added ${upsertedEvents} event(s), ${createdRegs} registration(s). Totals: users=${totalUsers}, events=${totalEvents}, registrations=${totalRegs}, checkInLogs=${totalLogs}`
    );
  } catch (err) {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seed();
