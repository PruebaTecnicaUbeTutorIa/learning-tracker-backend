import type { Response } from 'express';

export function sendData<T>(response: Response, data: T): void {
  response.status(200).json({ data });
}
