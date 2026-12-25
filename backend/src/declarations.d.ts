declare module 'better-sqlite3';
declare module 'pdfkit';

declare namespace Express {
  interface Request {
    rawBody?: string;
  }
}
