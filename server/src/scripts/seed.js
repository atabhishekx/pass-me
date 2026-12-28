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

const sampleEvents = (adminId) => [
  {
    title: 'Zephyr AI Hackathon 2027',
    description:
      'A 24-hour flagship hackathon focused on applied AI, developer tooling, and real-world campus problem statements. Teams of up to 4 builders welcome.',
    category: 'technical',
    bannerUrl:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(14, 9, 0),
    venue: 'Main Auditorium & Innovation Lab',
    ticketPrice: 299,
    capacity: 200,
    organizerName: 'Abhishek Vishwakarma · AI & ML Committee',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Sojourn Cultural Night',
    description:
      'An evening of live student bands, choreographed showcases, and stage performances celebrating campus talent across departments.',
    category: 'cultural',
    bannerUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(21, 18, 0),
    venue: 'Open Air Amphitheatre',
    ticketPrice: 199,
    capacity: 500,
    organizerName: 'Sanchita Warkad · Cultural Council',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Full-Stack API & System Design Workshop',
    description:
      'Hands-on session covering REST API architecture, MongoDB indexing, payment signature verification, and concurrency-safe ticketing systems.',
    category: 'workshop',
    bannerUrl:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(7, 14, 0),
    venue: 'Seminar Hall B, 3rd Floor',
    ticketPrice: 0,
    capacity: 120,
    organizerName: 'Radha · Developers Guild',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Inter-Department Futsal Cup',
    description:
      'Fast-paced 5-a-side knockout futsal tournament open to all undergraduate branches. Spectator entry passes issued instantly via QR.',
    category: 'sports',
    bannerUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(10, 8, 30),
    venue: 'College Sports Turf',
    ticketPrice: 0,
    capacity: 300,
    organizerName: 'Krishna · Sports Committee',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Deploying Production LLMs — Guest Lecture',
    description:
      'Industry engineering talk on latency optimization, evaluation harnesses, and cost-aware inference pipelines for modern AI products.',
    category: 'guest-lecture',
    bannerUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(18, 11, 0),
    venue: 'Auditorium A',
    ticketPrice: 0,
    capacity: 250,
    organizerName: 'Department of AI & ML',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  {
    title: 'Open Source & GitHub Club Meetup',
    description:
      'Beginner-friendly session on pull requests, issue triage, code reviews, and contributing to active open-source repositories.',
    category: 'club',
    bannerUrl:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    date: daysFromNow(5, 16, 0),
    venue: 'Lab 402, Computer Wing',
    ticketPrice: 0,
    capacity: 80,
    organizerName: 'Open Source Club',
    institution: env.institutionName,
    status: 'published',
    createdBy: adminId,
  },
  // Edge-case fixture: tiny capacity event intentionally filled to capacity
  {
    title: 'Founders Fireside Chat (VIP Lab)',
    description:
      'Intimate roundtable session for student builders — intentionally seeded at full capacity (2/2) to test sold-out and overbooking protection.',
    category: 'department',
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

  const doc = await Registration.create({
    ...spec,
    qrDataUrl,
  });
  return doc;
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

    // Seed events
    const eventMap = {};
    let createdEvents = 0;
    for (const item of sampleEvents(admin._id)) {
      let ev = await Event.findOne({ title: item.title });
      if (!ev) {
        ev = await Event.create(item);
        createdEvents += 1;
      }
      eventMap[item.title] = ev;
    }

    const hackathon = eventMap['Zephyr AI Hackathon 2027'];
    const cultural = eventMap['Sojourn Cultural Night'];
    const workshop = eventMap['Full-Stack API & System Design Workshop'];
    const futsal = eventMap['Inter-Department Futsal Cup'];
    const lecture = eventMap['Deploying Production LLMs — Guest Lecture'];
    const club = eventMap['Open Source & GitHub Club Meetup'];
    const vip = eventMap['Founders Fireside Chat (VIP Lab)'];

    // Transactional registrations covering paid, free, pending, failed, checked-in & sold-out
    const regSpecs = [
      // Paid confirmed (not checked in)
      {
        event: hackathon._id,
        user: sanchita._id,
        ticketCode: 'PM-A1B2C3D4',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: hackathon.ticketPrice,
        razorpayOrderId: 'order_SeedHack001',
        razorpayPaymentId: 'pay_SeedHack001',
        checkedIn: false,
        createdAt: daysAgo(6, 10, 20),
      },
      // Paid confirmed (checked in)
      {
        event: hackathon._id,
        user: radha._id,
        ticketCode: 'PM-7E8C5D2F',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: hackathon.ticketPrice,
        razorpayOrderId: 'order_SeedHack002',
        razorpayPaymentId: 'pay_SeedHack002',
        checkedIn: true,
        checkedInAt: daysAgo(1, 18, 30),
        checkedInBy: admin._id,
        createdAt: daysAgo(5, 14, 10),
      },
      // Paid confirmed (Cultural)
      {
        event: cultural._id,
        user: krishna._id,
        ticketCode: 'PM-4D5E6F70',
        registrationStatus: 'confirmed',
        paymentStatus: 'paid',
        amountPaid: cultural.ticketPrice,
        razorpayOrderId: 'order_SeedCult001',
        razorpayPaymentId: 'pay_SeedCult001',
        checkedIn: false,
        createdAt: daysAgo(4, 16, 45),
      },
      // Paid pending (active hold for 15 min)
      {
        event: cultural._id,
        user: radha._id,
        registrationStatus: 'pending',
        paymentStatus: 'pending',
        amountPaid: cultural.ticketPrice,
        razorpayOrderId: 'order_SeedPending001',
        reservationExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
        checkedIn: false,
        createdAt: daysAgo(0, 12, 0),
      },
      // Paid failed (cancelled attempt)
      {
        event: hackathon._id,
        user: krishna._id,
        registrationStatus: 'cancelled',
        paymentStatus: 'failed',
        amountPaid: hackathon.ticketPrice,
        razorpayOrderId: 'order_SeedFailed001',
        checkedIn: false,
        createdAt: daysAgo(3, 9, 15),
      },
      // Free confirmed (Workshop, Futsal, Lecture, Club)
      {
        event: workshop._id,
        user: krishna._id,
        ticketCode: 'PM-3F4A1B8C',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: false,
        createdAt: daysAgo(5, 11, 30),
      },
      {
        event: futsal._id,
        user: sanchita._id,
        ticketCode: 'PM-9A0B4D6E',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: true,
        checkedInAt: daysAgo(1, 9, 10),
        checkedInBy: admin._id,
        createdAt: daysAgo(7, 15, 5),
      },
      {
        event: lecture._id,
        user: radha._id,
        ticketCode: 'PM-2C3D4E5F',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: false,
        createdAt: daysAgo(2, 13, 25),
      },
      {
        event: club._id,
        user: krishna._id,
        ticketCode: 'PM-8F9E0D1C',
        registrationStatus: 'confirmed',
        paymentStatus: 'free',
        amountPaid: 0,
        checkedIn: false,
        createdAt: daysAgo(2, 17, 40),
      },
      // Sold-out edge case: 2/2 seats filled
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

    let seededRegs = 0;
    let checkedInReg = null;
    for (const spec of regSpecs) {
      const before = await Registration.exists({
        event: spec.event,
        user: spec.user,
        ...(spec.ticketCode && { ticketCode: spec.ticketCode }),
      });
      const reg = await ensureRegistration(spec);
      if (!before) seededRegs += 1;
      if (spec.ticketCode === 'PM-7E8C5D2F') checkedInReg = reg;
    }

    // Recalculate exact event counters so stats match registrations 100%
    await syncEventCounters(Object.values(eventMap).map((e) => e._id));

    // Seed sample CheckInLog audit trail (valid scan + duplicate attempt)
    if (checkedInReg) {
      const logCount = await CheckInLog.countDocuments();
      if (logCount === 0) {
        await CheckInLog.insertMany([
          {
            registration: checkedInReg._id,
            ticketCode: 'PM-7E8C5D2F',
            scanner: admin._id,
            valid: true,
            status: 'checked_in',
            message: 'Check-in successful for Radha.',
            attemptedAt: daysAgo(1, 18, 30),
          },
          {
            registration: checkedInReg._id,
            ticketCode: 'PM-7E8C5D2F',
            scanner: admin._id,
            valid: false,
            status: 'already_checked_in',
            message: 'Duplicate entry blocked: PM-7E8C5D2F was already checked in.',
            attemptedAt: daysAgo(1, 18, 35),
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
      `[seed] Complete. Added ${createdEvents} event(s), ${seededRegs} registration(s). Totals: users=${totalUsers}, events=${totalEvents}, registrations=${totalRegs}, checkInLogs=${totalLogs}`
    );
  } catch (err) {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seed();
