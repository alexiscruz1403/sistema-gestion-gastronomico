/**
 * PM2 en la VPS. Puertos fijos del proyecto: web 3000, api 4000 (SPEC §8.1.1).
 * Las variables de entorno se leen de apps/api/.env y apps/web/.env.production en el servidor.
 */
module.exports = {
  apps: [
    {
      name: 'gastronomico-api',
      cwd: './apps/api',
      script: 'dist/main.js',
      node_args: '--env-file=.env',
      env: { NODE_ENV: 'production', PORT: 4000 },
      max_memory_restart: '350M',
      time: true,
    },
    {
      name: 'gastronomico-web',
      cwd: './apps/web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start --port 3000 --hostname 127.0.0.1',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '400M',
      time: true,
    },
  ],
};
