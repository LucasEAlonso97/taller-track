const databaseUrl = process.env.TEST_DATABASE_URL;

if (!databaseUrl) {
  throw new Error('Definí TEST_DATABASE_URL para correr los tests e2e.');
}

// Los tests vacían la base: nunca deben correr sobre la de desarrollo.
if (!new URL(databaseUrl).pathname.endsWith('_test')) {
  throw new Error(
    'El nombre de la base de TEST_DATABASE_URL debe terminar en "_test".',
  );
}

Object.assign(process.env, {
  DATABASE_URL: databaseUrl,
  JWT_SECRET: 'e2e-secret',
  SETUP_KEY: 'e2e-setup-key',
  CLOUDINARY_CLOUD_NAME: 'e2e',
  CLOUDINARY_API_KEY: 'e2e',
  CLOUDINARY_API_SECRET: 'e2e',
});
