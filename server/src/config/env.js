require('dotenv').config();

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL:
    process.env.DATABASE_URL ||
    process.env.SUPABASE_POOLER_URL ||
    process.env.SUPABASE_DIRECT_CONNECTION_STRING ||
    '',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  UNIVERSITY_EMAIL_DOMAIN: process.env.UNIVERSITY_EMAIL_DOMAIN,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS || process.env.SMTP_PASSWORD,
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_FROM_EMAIL,
  BREVO_API_KEY: process.env.BREVO_API_KEY || '',
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  ALLOWED_ORIGIN_PATTERNS: process.env.ALLOWED_ORIGIN_PATTERNS || '',
  GROQ_API_KEY: process.env.GROQ_API_KEY || '',
  GROQ_MODEL: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  RIDE_COMPLETION_BUFFER_HOURS: Number(process.env.RIDE_COMPLETION_BUFFER_HOURS) || 3,
};

const validateEnv = () => {
  const required = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
  if (env.NODE_ENV === 'production') {
    required.push('UNIVERSITY_EMAIL_DOMAIN');
  }
  const missing = required.filter((key) => !env[key] || String(env[key]).trim() === '');
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }
};

module.exports = {
  ...env,
  validateEnv,
};
