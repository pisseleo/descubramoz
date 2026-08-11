import * as Joi from 'joi';

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(3306),
  DB_USERNAME: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow('').default(''),
  DB_DATABASE: Joi.string().required(),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('24h'),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  GOOGLE_CLIENT_ID: Joi.string().optional(),
  GOOGLE_CLIENT_SECRET: Joi.string().optional(),
  GOOGLE_REDIRECT_URI: Joi.string().optional(),
  GOOGLE_REDIRECT_URIS: Joi.string().optional(),
  GOOGLE_CREDENTIALS_PATH: Joi.string().optional(),
  FACEBOOK_CLIENT_ID: Joi.string().optional(),
  FACEBOOK_CLIENT_SECRET: Joi.string().optional(),
  EMAIL_HOST: Joi.string().default('smtp.gmail.com'),
  EMAIL_PORT: Joi.number().default(587),
  EMAIL_SECURE: Joi.boolean().default(false),
  EMAIL_USER: Joi.string().optional(),
  EMAIL_PASSWORD: Joi.string().optional(),
  EMAIL_FROM: Joi.string().default('noreply@yourapp.com'),

  // Payment Configuration
  MPESA_BASE_URL: Joi.string().default('https://api.sandbox.vm.co.mz:18352'),
  MPESA_SERVICE_PROVIDER_CODE: Joi.string().default('171717'),
  MPESA_API_KEY: Joi.string().optional(),
  MPESA_PUBLIC_KEY: Joi.string().optional(),
  MPESA_MOCK_TOKEN: Joi.string().optional(),
  EMOLA_BASE_URL: Joi.string().default('https://api.emola.co.mz'),
  EMOLA_MERCHANT_ID: Joi.string().optional(),
  EMOLA_API_KEY: Joi.string().optional(),
});
