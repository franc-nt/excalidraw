import type { FastifyInstance } from 'fastify';
import { query } from '../db.js';
import {
  drawingParamsSchema,
  createDrawingSchema,
  updateDrawingSchema,
} from '../schemas/drawings.js';

export async function drawingRoutes(app: FastifyInstance) {
  // All routes require authentication
  app.addHook('onRequest', app.authenticate);

  // GET /drawings - List user's drawings (metadata only)
  app.get('/drawings', async (request) => {
    const { userId } = request.user;
    const result = await query(
      `SELECT id, name, thumbnail, created_at, updated_at
       FROM drawings WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [userId],
    );
    return { drawings: result.rows };
  });

  // GET /drawings/:id - Load full drawing
  app.get<{ Params: { id: string } }>(
    '/drawings/:id',
    { schema: drawingParamsSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;

      const result = await query(
        `SELECT id, name, elements, app_state, thumbnail, created_at, updated_at
         FROM drawings WHERE id = $1 AND user_id = $2`,
        [id, userId],
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      // Also load associated files
      const filesResult = await query(
        `SELECT id, mime_type, data_url, created_at
         FROM drawing_files WHERE drawing_id = $1`,
        [id],
      );

      const drawing = result.rows[0];
      return {
        drawing: {
          ...drawing,
          appState: drawing.app_state,
          files: filesResult.rows.reduce(
            (acc: Record<string, any>, f: any) => {
              acc[f.id] = {
                id: f.id,
                mimeType: f.mime_type,
                dataURL: f.data_url,
                created: new Date(f.created_at).getTime(),
              };
              return acc;
            },
            {},
          ),
        },
      };
    },
  );

  // POST /drawings - Create new drawing
  app.post<{
    Body: {
      name?: string;
      elements?: any[];
      appState?: Record<string, any>;
      thumbnail?: string;
    };
  }>('/drawings', { schema: createDrawingSchema }, async (request, reply) => {
    const { userId } = request.user;
    const { name, elements, appState, thumbnail } = request.body;

    const result = await query(
      `INSERT INTO drawings (user_id, name, elements, app_state, thumbnail)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, elements, app_state, thumbnail, created_at, updated_at`,
      [
        userId,
        name || 'Sem título',
        JSON.stringify(elements || []),
        JSON.stringify(appState || {}),
        thumbnail || null,
      ],
    );

    return reply.status(201).send({ drawing: result.rows[0] });
  });

  // PUT /drawings/:id - Update drawing
  app.put<{
    Params: { id: string };
    Body: {
      name?: string;
      elements?: any[];
      appState?: Record<string, any>;
      thumbnail?: string;
    };
  }>(
    '/drawings/:id',
    { schema: updateDrawingSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;
      const { name, elements, appState, thumbnail } = request.body;

      // Build dynamic SET clause
      const sets: string[] = [];
      const values: any[] = [];
      let paramIdx = 1;

      if (name !== undefined) {
        sets.push(`name = $${paramIdx++}`);
        values.push(name);
      }
      if (elements !== undefined) {
        sets.push(`elements = $${paramIdx++}`);
        values.push(JSON.stringify(elements));
      }
      if (appState !== undefined) {
        sets.push(`app_state = $${paramIdx++}`);
        values.push(JSON.stringify(appState));
      }
      if (thumbnail !== undefined) {
        sets.push(`thumbnail = $${paramIdx++}`);
        values.push(thumbnail);
      }

      if (sets.length === 0) {
        return reply.status(400).send({ error: 'No fields to update' });
      }

      values.push(id, userId);
      const result = await query(
        `UPDATE drawings SET ${sets.join(', ')}
         WHERE id = $${paramIdx++} AND user_id = $${paramIdx}
         RETURNING id, name, thumbnail, created_at, updated_at`,
        values,
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      return { drawing: result.rows[0] };
    },
  );

  // DELETE /drawings/:id
  app.delete<{ Params: { id: string } }>(
    '/drawings/:id',
    { schema: drawingParamsSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;

      const result = await query(
        'DELETE FROM drawings WHERE id = $1 AND user_id = $2 RETURNING id',
        [id, userId],
      );

      if (result.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      return { deleted: true };
    },
  );

  // POST /drawings/:id/duplicate
  app.post<{ Params: { id: string } }>(
    '/drawings/:id/duplicate',
    { schema: drawingParamsSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;

      // Get original drawing
      const original = await query(
        `SELECT name, elements, app_state, thumbnail
         FROM drawings WHERE id = $1 AND user_id = $2`,
        [id, userId],
      );

      if (original.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      const src = original.rows[0];
      const result = await query(
        `INSERT INTO drawings (user_id, name, elements, app_state, thumbnail)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, name, thumbnail, created_at, updated_at`,
        [
          userId,
          `${src.name} (cópia)`,
          JSON.stringify(src.elements),
          JSON.stringify(src.app_state),
          src.thumbnail,
        ],
      );

      // Copy files too
      await query(
        `INSERT INTO drawing_files (id, drawing_id, mime_type, data_url)
         SELECT id, $1, mime_type, data_url
         FROM drawing_files WHERE drawing_id = $2`,
        [result.rows[0].id, id],
      );

      return reply.status(201).send({ drawing: result.rows[0] });
    },
  );
}
