import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as userModel from './model.js';

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function sanitizeUser(user) {
  const { password: _, ...safe } = user;
  return safe;
}

export async function register(name, email, password) {
  const existingUser = await userModel.findByEmail(email);
  if (existingUser) {
    const error = new Error('User already exists');
    error.status = 409;
    throw error;
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const createdUser = await userModel.createUser(name, email, hashedPassword);
  const token = signToken(createdUser.id);
  return { user: sanitizeUser(createdUser), token };
}

export async function login(email, password) {
  const existingUser = await userModel.findByEmail(email);
  if (!existingUser) {
    const error = new Error('User not found');
    error.status = 401;
    throw error;
  }
  const isPasswordValid = await bcrypt.compare(password, existingUser.password);
  if (!isPasswordValid) {
    const error = new Error('Invalid password');
    error.status = 401;
    throw error;
  }
  const token = signToken(existingUser.id);
  return { user: sanitizeUser(existingUser), token };
}
