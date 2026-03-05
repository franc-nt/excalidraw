import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcrypt';
import { query } from '../db.js';
import { registerSchema, loginSchema } from '../schemas/auth.js';

const SALT_ROUNDS = 10;

export async function authRoutes(app: FastifyInstance) {
  // POST /auth/register
  app.post<{
    Body: { email: string; password: string; name?: string };
  }>('/auth/register', { schema: registerSchema }, async (request, reply) => {
    const { email, password, name } = request.body;

    // Check if email already exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [
      email,
    ]);
    if (existing.rows.length > 0) {
      return reply.status(409).send({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email, name, created_at',
      [email, passwordHash, name || null],
    );

    const user = result.rows[0];
    const token = app.jwt.sign({ userId: user.id, email: user.email });

    return reply.status(201).send({
      token,
      user: { id: user.id, email: user.email, name: user.name },
    });
  });

  // POST /auth/login
  app.post<{
    Body: { email: string; password: string };
  }>('/auth/login', { schema: loginSchema }, async (request, reply) => {
    const { email, password } = request.body;

    const result = await query(
      'SELECT id, email, name, password_hash FROM users WHERE email = $1',
      [email],
    );

    if (result.rows.length === 0) {
      return reply.status(401).send({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return reply.status(401).send({ error: 'Invalid email or password' });
    }

    const token = app.jwt.sign({ userId: user.id, email: user.email });

    return { token, user: { id: user.id, email: user.email, name: user.name } };
  });

  // GET /auth/me
  app.get(
    '/auth/me',
    { onRequest: [app.authenticate] },
    async (request) => {
      const { userId } = request.user;
      const result = await query(
        'SELECT id, email, name, created_at FROM users WHERE id = $1',
        [userId],
      );

      if (result.rows.length === 0) {
        throw { statusCode: 404, message: 'User not found' };
      }

      return { user: result.rows[0] };
    },
  );
}
