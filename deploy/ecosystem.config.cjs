// One process on purpose: totals and used tokens live in its memory. It handles far more traffic than this site needs.
module.exports = {
  apps: [{
    name: 'ho-payega-kya', cwd: require('path').join(__dirname, '..'), script: 'server.js',
    instances: 1, exec_mode: 'fork', max_memory_restart: '350M', kill_timeout: 6000,
    env: { NODE_ENV: 'production' }
  }]
};
