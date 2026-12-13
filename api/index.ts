import 'reflect-metadata';
import express, { type Express, type Request, type Response } from 'express';
import { createNestApp } from '../src/app.factory';

const server: Express = express();
let readyPromise: Promise<Express> | null = null;

async function getHandler(): Promise<Express> {
  if (!readyPromise) {
    readyPromise = createNestApp(server)
      .then(async (app) => {
        await app.init();
        return server;
      })
      .catch((error) => {
        readyPromise = null;
        throw error;
      });
  }
  return readyPromise;
}

export default async function handler(req: Request, res: Response) {
  const app = await getHandler();
  return app(req, res);
}
