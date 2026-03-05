const uuidPattern = '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

export const drawingParamsSchema = {
  params: {
    type: 'object' as const,
    required: ['id'],
    properties: {
      id: { type: 'string', pattern: uuidPattern },
    },
  },
};

export const createDrawingSchema = {
  body: {
    type: 'object' as const,
    properties: {
      name: { type: 'string', maxLength: 255 },
      elements: { type: 'array' },
      appState: { type: 'object' },
      thumbnail: { type: 'string' },
    },
  },
};

export const updateDrawingSchema = {
  params: {
    type: 'object' as const,
    required: ['id'],
    properties: {
      id: { type: 'string', pattern: uuidPattern },
    },
  },
  body: {
    type: 'object' as const,
    properties: {
      name: { type: 'string', maxLength: 255 },
      elements: { type: 'array' },
      appState: { type: 'object' },
      thumbnail: { type: 'string' },
    },
  },
};

export const updateFilesSchema = {
  params: {
    type: 'object' as const,
    required: ['id'],
    properties: {
      id: { type: 'string', pattern: uuidPattern },
    },
  },
  body: {
    type: 'object' as const,
    required: ['files'],
    properties: {
      files: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'mimeType', 'dataURL'],
          properties: {
            id: { type: 'string' },
            mimeType: { type: 'string' },
            dataURL: { type: 'string' },
          },
        },
      },
    },
  },
};
