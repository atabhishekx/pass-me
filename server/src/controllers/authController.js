import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateToken } from '../utils/generateToken.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../utils/validators.js';

/**
 * @route   POST /api/auth/register
 * @access  Public
 * @desc    Register a new student account (role is always forced to 'student')
 */
export const register = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateRegisterInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, 'Please fix the validation errors.', errors);
  }

  const existingUser = await User.findOne({ email: data.email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    ...data,
    role: 'student', // Never accept client-supplied roles on public signup
    institution: req.body.institution
      ? String(req.body.institution).trim().slice(0, 160)
      : env.institutionName,
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

/**
 * @route   POST /api/auth/login
 * @access  Public
 * @desc    Authenticate user and return JWT
 */
export const login = asyncHandler(async (req, res) => {
  const { isValid, errors, data } = validateLoginInput(req.body || {});
  if (!isValid) {
    throw new ApiError(400, 'Please fix the validation errors.', errors);
  }

  const user = await User.findOne({ email: data.email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordMatch = await user.comparePassword(data.password);
  if (!isPasswordMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

/**
 * @route   GET /api/auth/me
 * @access  Private
 * @desc    Get currently authenticated user profile
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
});
