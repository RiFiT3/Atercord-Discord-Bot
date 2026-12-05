module.exports = {
  apps: [
    {
      name: 'atercord',
      script: 'index.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '256M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
