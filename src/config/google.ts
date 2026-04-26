import { google } from 'googleapis';
import { ENV } from './env';

if (!ENV.PRIVATE_KEY || !ENV.CLIENT_EMAIL) {
  throw new Error('Missing Google credentials');
}

export const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: ENV.CLIENT_EMAIL,
    private_key: ENV.PRIVATE_KEY.replace(/\\n/g, '\n'),
  },
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

export const sheets = google.sheets({ version: 'v4', auth });
