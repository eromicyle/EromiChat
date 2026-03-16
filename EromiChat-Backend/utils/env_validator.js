/**
 * env_validator.js
 *
 * Validates required environment variables on application startup.
 * Prevents server from starting with invalid or missing configuration.
 *
 * CRITICAL: This runs before anything else to fail fast with clear error messages.
 */

const validateEnv = () => {
  const errors = [];

  // Required variables
  const required = [
    'NODE_ENV',
    'PORT',
    'JWT_SECRET',
    'JWT_REFRESH_SECRET',
    'REDIS_URL',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
    'EMAIL_FROM',
    'ALLOWED_EMAIL_DOMAIN',
  ];

  // Database: Either DATABASE_URL OR individual DB vars
  const hasDatabaseUrl = !!process.env.DATABASE_URL;
  const hasIndividualDbVars = !!(
    process.env.DB_HOST &&
    process.env.DB_PORT &&
    process.env.DB_NAME &&
    process.env.DB_USER &&
    process.env.DB_PASSWORD
  );

  if (!hasDatabaseUrl && !hasIndividualDbVars) {
    errors.push(
      'Database configuration missing. Provide either DATABASE_URL or (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)'
    );
  }

  // Check required vars
  required.forEach((key) => {
    if (!process.env[key]) {
      errors.push(`Missing required environment variable: ${key}`);
    }
  });

  // JWT secret strength validation
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < 32) {
    errors.push('JWT_REFRESH_SECRET must be at least 32 characters long');
  }

  // CORS validation in production
  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL) {
    errors.push('CLIENT_URL is required in production for CORS configuration');
  }

  // S3 validation (optional, but if one is set, all should be set)
  const s3Vars = ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_S3_BUCKET'];
  const s3VarsSet = s3Vars.filter((key) => process.env[key]);
  if (s3VarsSet.length > 0 && s3VarsSet.length < s3Vars.length) {
    errors.push(
      `Incomplete S3 configuration. If using S3, all of these must be set: ${s3Vars.join(', ')}`
    );
  }

  // Firebase validation (optional, but if one is set, all should be set)
  const firebaseVars = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];
  const firebaseVarsSet = firebaseVars.filter((key) => process.env[key]);
  if (firebaseVarsSet.length > 0 && firebaseVarsSet.length < firebaseVars.length) {
    errors.push(
      `Incomplete Firebase configuration. If using FCM, all of these must be set: ${firebaseVars.join(', ')}`
    );
  }

  // If there are errors, print them and exit
  if (errors.length > 0) {
    console.error('\n❌ ENVIRONMENT VALIDATION FAILED:\n');
    errors.forEach((error, index) => {
      console.error(`   ${index + 1}. ${error}`);
    });
    console.error('\n💡 Check your .env file and compare with .env.example\n');
    process.exit(1);
  }

  console.log('✅ Environment variables validated successfully');
};

module.exports = { validateEnv };
