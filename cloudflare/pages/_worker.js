// inkliquid.pages.dev hands every request to the Worker that holds the site, the database and the hourly job.
export default { fetch: (request, env) => env.APP.fetch(request) };
