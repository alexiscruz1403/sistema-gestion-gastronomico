import 'dotenv/config';

// Los e2e corren contra la base de test, nunca contra la de desarrollo.
process.env.NODE_ENV = 'test';
if (process.env.DATABASE_URL_TEST) {
  process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;
}
process.env.JWT_ACCESS_SECRET ??= 'secreto-de-test-con-al-menos-32-caracteres!!';
