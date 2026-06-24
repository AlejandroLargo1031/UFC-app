import { pool } from '../configs/db.js';

export const createUser = async (name, email, password) => {
    const result = await pool.query('INSERT INTO usuarios (nombre, email, password) VALUES ($1, $2, $3) RETURNING *', [name, email, password]);
    if (result.rows.length === 0) {
        throw new Error('Failed to create user');
    }
    return result.rows[0];
};

export const findByEmail = async (email) => {
    const result = await pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    return result.rows[0];
};

export const getUserById = async (id) => {
    const result = await pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
    if (result.rows.length === 0) {
        throw new Error('User not found');
    }
    return result.rows[0];
};

export const getUsers = async () => {
    const result = await pool.query('SELECT * FROM usuarios');
    return result.rows;
};

export const updateUser = async (id, name, email, password) => {
    const result = await pool.query('UPDATE usuarios SET nombre = $1, email = $2, password = $3 WHERE id = $4 RETURNING *', [name, email, password, id]);
    if (result.rows.length === 0) {
        throw new Error('User not found');
    }
    return result.rows[0];
};

export const deleteUser = async (id) => {
    const result = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
        throw new Error('User not found');
    }
    return result.rows[0];
};

