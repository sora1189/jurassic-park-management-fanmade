export default {
  async fetch(request, env) {
    // Fail closed until account authentication and save APIs are implemented.
    return new Response('Game setup in progress', {status: 503, headers: {'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  }
};
