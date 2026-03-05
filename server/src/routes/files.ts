import type { FastifyInstance } from 'fastify';
import { query } from '../db.js';
import { drawingParamsSchema, updateFilesSchema } from '../schemas/drawings.js';

export async function fileRoutes(app: FastifyInstance) {
  // All routes require authentication
  app.addHook('onRequest', app.authenticate);

  // GET /drawings/:id/files - List files for a drawing
  app.get<{ Params: { id: string } }>(
    '/drawings/:id/files',
    { schema: drawingParamsSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;

      // Verify ownership
      const drawing = await query(
        'SELECT id FROM drawings WHERE id = $1 AND user_id = $2',
        [id, userId],
      );
      if (drawing.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      const result = await query(
        `SELECT id, mime_type, data_url, created_at
         FROM drawing_files WHERE drawing_id = $1`,
        [id],
      );

      return {
        files: result.rows.reduce(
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
      };
    },
  );

  // PUT /drawings/:id/files - Upsert files for a drawing
  app.put<{
    Params: { id: string };
    Body: { files: Array<{ id: string; mimeType: string; dataURL: string }> };
  }>(
    '/drawings/:id/files',
    { schema: updateFilesSchema },
    async (request, reply) => {
      const { userId } = request.user;
      const { id } = request.params;
      const { files } = request.body;

      // Verify ownership
      const drawing = await query(
        'SELECT id FROM drawings WHERE id = $1 AND user_id = $2',
        [id, userId],
      );
      if (drawing.rows.length === 0) {
        return reply.status(404).send({ error: 'Drawing not found' });
      }

      // Upsert files
      for (const file of files) {
        await query(
          `INSERT INTO drawing_files (id, drawing_id, mime_type, data_url)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id, drawing_id)
           DO UPDATE SET mime_type = $3, data_url = $4`,
          [file.id, id, file.mimeType, file.dataURL],
        );
      }

      return { saved: files.length };
    },
  );
}
