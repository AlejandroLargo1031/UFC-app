import * as userService from './service.js';
import { asyncHandler } from '../middlewares/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'ValidationError', message: 'name, email y password son requeridos' });
  }
  const user = await userService.register(name, email, password);
  res.status(201).json({
    message: 'User created successfully',
    user: { id: user.user.id, nombre: user.user.nombre, email: user.user.email },
    token: user.token,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'ValidationError', message: 'email y password son requeridos' });
  }
  const user = await userService.login(email, password);
  res.status(200).json({
    message: 'User logged in successfully',
    user: { id: user.user.id, nombre: user.user.nombre, email: user.user.email },
    token: user.token,
  });
});
