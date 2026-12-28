import mongoose from 'mongoose';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const EVENT_CATEGORIES = [
  'technical',
  'cultural',
  'workshop',
  'sports',
  'department',
  'club',
  'guest-lecture',
  'other',
];

export const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

export const validateRegisterInput = ({ name, email, password, department, yearOfStudy, studentId }) => {
  const errors = {};

  const cleanName = String(name || '').trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    errors.name = 'Name must be between 2 and 80 characters.';
  }

  const cleanEmail = normalizeEmail(email);
  if (!EMAIL_REGEX.test(cleanEmail)) {
    errors.email = 'Please provide a valid email address.';
  }

  const rawPassword = String(password || '');
  if (rawPassword.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (!/[A-Za-z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
    errors.password = 'Password must include at least one letter and one number.';
  }

  const cleanDepartment = department ? String(department).trim() : '';
  if (cleanDepartment.length > 80) {
    errors.department = 'Department cannot exceed 80 characters.';
  }

  const cleanYear = yearOfStudy ? String(yearOfStudy).trim() : '';
  if (cleanYear.length > 30) {
    errors.yearOfStudy = 'Year of study cannot exceed 30 characters.';
  }

  const cleanStudentId = studentId ? String(studentId).trim() : '';
  if (cleanStudentId.length > 40) {
    errors.studentId = 'Student ID / Roll number cannot exceed 40 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: cleanName,
      email: cleanEmail,
      password: rawPassword,
      ...(cleanDepartment && { department: cleanDepartment }),
      ...(cleanYear && { yearOfStudy: cleanYear }),
      ...(cleanStudentId && { studentId: cleanStudentId }),
    },
  };
};

export const validateLoginInput = ({ email, password }) => {
  const errors = {};
  const cleanEmail = normalizeEmail(email);

  if (!EMAIL_REGEX.test(cleanEmail)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!password || typeof password !== 'string') {
    errors.password = 'Password is required.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      email: cleanEmail,
      password,
    },
  };
};

export const validateEventInput = (payload, { isUpdate = false } = {}) => {
  const errors = {};
  const data = {};

  if (!isUpdate || payload.title !== undefined) {
    const title = String(payload.title || '').trim();
    if (title.length < 3 || title.length > 120) {
      errors.title = 'Title must be between 3 and 120 characters.';
    } else {
      data.title = title;
    }
  }

  if (!isUpdate || payload.description !== undefined) {
    const description = String(payload.description || '').trim();
    if (description.length < 10 || description.length > 3000) {
      errors.description = 'Description must be between 10 and 3000 characters.';
    } else {
      data.description = description;
    }
  }

  if (!isUpdate || payload.category !== undefined) {
    const category = String(payload.category || '').trim().toLowerCase();
    if (!EVENT_CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`;
    } else {
      data.category = category;
    }
  }

  if (!isUpdate || payload.date !== undefined) {
    const parsedDate = new Date(payload.date);
    if (!payload.date || Number.isNaN(parsedDate.getTime())) {
      errors.date = 'A valid event date and time is required.';
    } else {
      data.date = parsedDate;
    }
  }

  if (!isUpdate || payload.venue !== undefined) {
    const venue = String(payload.venue || '').trim();
    if (venue.length < 2 || venue.length > 160) {
      errors.venue = 'Venue must be between 2 and 160 characters.';
    } else {
      data.venue = venue;
    }
  }

  if (!isUpdate || payload.ticketPrice !== undefined) {
    const price = Number(payload.ticketPrice ?? 0);
    if (!Number.isFinite(price) || price < 0 || price > 100000) {
      errors.ticketPrice = 'Ticket price must be a number between 0 and 100000 INR.';
    } else {
      data.ticketPrice = Math.round(price * 100) / 100;
    }
  }

  if (!isUpdate || payload.capacity !== undefined) {
    const capacity = Number(payload.capacity);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
      errors.capacity = 'Capacity must be a positive integer.';
    } else {
      data.capacity = capacity;
    }
  }

  if (payload.bannerUrl !== undefined) {
    const bannerUrl = String(payload.bannerUrl || '').trim();
    if (bannerUrl && !/^https?:\/\/.+/i.test(bannerUrl)) {
      errors.bannerUrl = 'Banner URL must be a valid http(s) URL.';
    } else {
      data.bannerUrl = bannerUrl;
    }
  }

  if (payload.organizerName !== undefined) {
    const organizerName = String(payload.organizerName || '').trim();
    if (organizerName.length > 120) {
      errors.organizerName = 'Organizer name cannot exceed 120 characters.';
    } else {
      data.organizerName = organizerName;
    }
  }

  if (payload.status !== undefined) {
    const status = String(payload.status).trim().toLowerCase();
    if (!['draft', 'published', 'cancelled', 'completed'].includes(status)) {
      errors.status = 'Status must be one of: draft, published, cancelled, completed.';
    } else {
      data.status = status;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data,
  };
};
