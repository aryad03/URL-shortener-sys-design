import { generateShortCode } from './services/shortener.js';
import db from './db.js';

const PORT = process.env.PORT || 3000;

Bun.serve({
  port: PORT,
  
  async fetch(req) {
    const url = new URL(req.url);
    const method = req.method;

    // ---------------------------------------------------------
    // 1. Serving Static Frontend
    // ---------------------------------------------------------
    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(Bun.file('./public/index.html'));
    }
    if (url.pathname === '/style.css') {
      return new Response(Bun.file('./public/style.css'), { headers: { "Content-Type": "text/css" }});
    }

    // ---------------------------------------------------------
    // 2. API Endpoint: POST /api/shorten
    // ---------------------------------------------------------
    if (method === 'POST' && url.pathname === '/api/shorten') {
      try {
        const body = await req.json();
        const { longUrl } = body;

        if (!longUrl || !longUrl.startsWith('http')) {
          return Response.json({ error: 'Invalid URL. Must start with http or https' }, { status: 400 });
        }

        // Generate the Short Code
        const shortCode = await generateShortCode(longUrl);

        // Store in Redis (Key: shortCode, Value: longUrl)
        await db.set(shortCode, longUrl);

        return Response.json({
          shortCode,
          shortUrl: `http://${url.host}/${shortCode}`
        });
      } catch (err) {
        console.error("API Error:", err);
        return Response.json({ error: 'Internal Server Error' }, { status: 500 });
      }
    }

    // ---------------------------------------------------------
    // 3. The Redirect Endpoint: GET /:shortCode
    //    This is where the magic happens when someone clicks the link.
    // ---------------------------------------------------------
    if (method === 'GET' && url.pathname.length > 1) {
      // Extract the short code from the URL (e.g., /abc123D -> abc123D)
      const shortCode = url.pathname.slice(1);
      
      // Query Redis
      const longUrl = await db.get(shortCode);

      if (longUrl) {
        // Native HTTP 302 Redirect
        return Response.redirect(longUrl, 302);
      } else {
        return new Response("404 Not Found - Short URL does not exist.", { status: 404 });
      }
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`🚀 [System Design URL Shortener] Server running at http://localhost:${PORT}`);
