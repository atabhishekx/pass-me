import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';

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
];

const seed = async () => {
  if (env.isProduction) {
    console.error('[seed] Refusing to seed demo accounts in production.');
    process.exit(1);
  }

  try {
    await connectDB();

    let admin = await User.findOne({ email: ADMIN_EMAIL });
    if (!admin) {
      admin = await User.create({
        name: 'Abhishek Vishwakarma',
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin',
        institution: env.institutionName,
        department: 'AI & ML — Event Operations',
      });
      console.log(`[seed] Created demo admin: ${ADMIN_EMAIL}`);
    } else {
      console.log(`[seed] Demo admin already exists: ${ADMIN_EMAIL}`);
    }

    let student = await User.findOne({ email: STUDENT_EMAIL });
    if (!student) {
      student = await User.create({
        name: 'Sanchita Warkad',
        email: STUDENT_EMAIL,
        password: STUDENT_PASSWORD,
        role: 'student',
        institution: env.institutionName,
        department: 'AI & ML',
        yearOfStudy: 'TE',
        studentId: 'PM-DEMO-001',
      });
      console.log(`[seed] Created demo student: ${STUDENT_EMAIL}`);
    } else {
      console.log(`[seed] Demo student already exists: ${STUDENT_EMAIL}`);
    }

    const events = sampleEvents(admin._id);
    let createdCount = 0;

    for (const item of events) {
      const exists = await Event.exists({ title: item.title });
      if (!exists) {
        await Event.create(item);
        createdCount += 1;
      }
    }

    console.log(
      `[seed] Seed complete. Added ${createdCount} new event(s) (${events.length - createdCount} already existed).`
    );
  } catch (err) {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

seed();
