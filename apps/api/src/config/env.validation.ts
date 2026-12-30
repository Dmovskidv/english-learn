import Joi from 'joi';

/**
 * Startup validation of required environment variables.
 * Variables for not-yet-implemented features (AI provider) are optional
 * until their phase ships.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(3000),
  DATABASE_URL: Joi.string().required(),
  FRONTEND_ORIGIN: Joi.string().required(),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_TTL: Joi.string().pattern(/^\d+[smhd]$/).default('15m'),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_TTL: Joi.string().pattern(/^\d+[smhd]$/).default('30d'),

  AI_PROVIDER: Joi.string().valid('mock', 'openai').default('mock'),
  OPENAI_API_KEY: Joi.string().allow('').optional(),
  OPENAI_MODEL: Joi.string().allow('').optional(),
});
