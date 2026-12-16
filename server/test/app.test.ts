import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createApp, errorHandler } from '../src/app.js';

describe('HTTP app', () => {
  let clientDistPath: string;
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    clientDistPath = await mkdtemp(path.join(tmpdir(), 'expense-tracker-client-'));

    await mkdir(path.join(clientDistPath, 'assets'));
    await writeFile(
      path.join(clientDistPath, 'index.html'),
      '<!doctype html><html><body><div id="root">Expense Tracker</div></body></html>',
    );
    await writeFile(path.join(clientDistPath, 'assets', 'app.js'), 'console.log("app");');

    const app = createApp({ clientDistPath });

    server = await new Promise<Server>((resolve) => {
      const listeningServer = app.listen(0, '127.0.0.1', () => {
        resolve(listeningServer);
      });
    });

    const address = server.address();

    if (address === null || typeof address === 'string') {
      throw new Error('Expected the test server to listen on a TCP port');
    }

    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await rm(clientDistPath, { recursive: true, force: true });
  });

  it('returns the health status from GET /api/v1/health', async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    await expect(response.json()).resolves.toEqual({ status: 'ok' });
  });

  it('serves the built React index.html at the root route', async () => {
    const response = await fetch(`${baseUrl}/`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toContain('Expense Tracker');
  });

  it('serves static assets from the client build', async () => {
    const response = await fetch(`${baseUrl}/assets/app.js`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('console.log("app");');
  });

  it('falls back to index.html for client-side routes', async () => {
    const response = await fetch(`${baseUrl}/transactions/123`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toContain('Expense Tracker');
  });

  it('returns a JSON 404 for unknown API routes instead of index.html', async () => {
    const response = await fetch(`${baseUrl}/api/v1/unknown`);

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('application/json');
    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'API route not found',
      },
    });
  });

  it('returns a JSON 404 for the /api base path', async () => {
    const response = await fetch(`${baseUrl}/api`);

    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('application/json');
    await expect(response.json()).resolves.toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'API route not found',
      },
    });
  });

  it('includes a request ID header on responses', async () => {
    const response = await fetch(`${baseUrl}/api/v1/health`);

    expect(response.headers.get('x-request-id')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});

describe('errorHandler', () => {
  it('returns a generic 500 response without exposing internal error details', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const app = express();

    app.get('/boom', () => {
      throw new Error('sensitive internal detail');
    });
    app.use(errorHandler);

    const server = await new Promise<Server>((resolve) => {
      const listeningServer = app.listen(0, '127.0.0.1', () => {
        resolve(listeningServer);
      });
    });

    try {
      const address = server.address();

      if (address === null || typeof address === 'string') {
        throw new Error('Expected the test server to listen on a TCP port');
      }

      const response = await fetch(`http://127.0.0.1:${address.port}/boom`);
      const body = await response.text();

      expect(response.status).toBe(500);
      expect(response.headers.get('content-type')).toContain('application/json');
      expect(JSON.parse(body)).toEqual({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Something went wrong',
        },
      });
      expect(body).not.toContain('sensitive internal detail');
      expect(consoleError).toHaveBeenCalledOnce();
    } finally {
      consoleError.mockRestore();
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  });
});
