// Dry run by default; requires WORKER_DATABASE_URL, never migration credentials.
process.argv.splice(2,0,'media');
await import('../apps/api/src/worker.js');
export {};
