import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());

function BypassHeaders(headers) {
  const sanitized_headers = {};
  for (const [key, value] of Object.entries(headers)) {
    const lower_key = key.toLowerCase();
    if (
      lower_key === 'content-security-policy' ||
      lower_key === 'x-frame-options' ||
      lower_key === 'clear-site-data' ||
      lower_key === 'cross-origin-embedder-policy' ||
      lower_key === 'cross-origin-opener-policy' ||
      lower_key === 'content-encoding' ||
      lower_key === 'content-length' ||
      lower_key === 'transfer-encoding' ||
      lower_key === 'connection'
    ) {
      continue;
    }
    sanitized_headers[key] = value;
  }
  return sanitized_headers;
}

function RewriteScriptAndLinkUrls(html, base_url, host, device) {
  const proxy_origin = `http://${host}`;
  const device_query = device ? `&device=${encodeURIComponent(device)}` : '';

  // 1. Rewrite <script ... src="url" ...>
  let rewritten_html = html.replace(/(<script\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi, (match, before, url, after) => {
    if (url.startsWith('#') || url.startsWith('javascript:') || url.startsWith('data:')) {
      return match;
    }
    try {
      const absolute_url = new URL(url, base_url).href;
      return `${before}${proxy_origin}/proxy?url=${encodeURIComponent(absolute_url)}${device_query}${after}`;
    } catch (e) {
      return match;
    }
  });

  // 2. Rewrite <link ... href="url" ...>
  rewritten_html = rewritten_html.replace(/(<link\b[^>]*?\bhref=["'])([^"']+)(["'][^>]*>)/gi, (match, before, url, after) => {
    if (url.startsWith('#') || url.startsWith('javascript:') || url.startsWith('data:')) {
      return match;
    }
    try {
      const absolute_url = new URL(url, base_url).href;
      return `${before}${proxy_origin}/proxy?url=${encodeURIComponent(absolute_url)}${device_query}${after}`;
    } catch (e) {
      return match;
    }
  });

  return rewritten_html;
}

const DEVICE_USER_AGENTS = {
  'iPhone 15 Pro Max': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  'iPhone SE': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0.3 Mobile/15E148 Safari/604.1',
  'Samsung Galaxy S24 Ultra': 'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36',
  'Google Pixel 9 Pro': 'Mozilla/5.0 (Linux; Android 14; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  'Galaxy Z Fold 6 (Open)': 'Mozilla/5.0 (Linux; Android 14; SM-F956B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'iPad Pro 12.9': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  'iPad Air': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  'MacBook Air': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Desktop FHD': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Desktop 4K': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};

app.get('/proxy', async (req, res) => {
  const target_url = req.query.url;
  const device = req.query.device;
  if (!target_url) {
    return res.status(400).send('Missing url parameter');
  }

  try {
    const parsed_url = new URL(target_url);
    const user_agent = DEVICE_USER_AGENTS[device] || req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

    const fetch_options = {
      method: 'GET',
      headers: {
        'User-Agent': user_agent,
        'Accept': req.headers['accept'] || '*/*',
        'Accept-Language': req.headers['accept-language'] || '*',
      }
    };

    const response = await fetch(target_url, fetch_options);
    const response_headers = BypassHeaders(Object.fromEntries(response.headers.entries()));

    // Set headers
    for (const [key, value] of Object.entries(response_headers)) {
      res.setHeader(key, value);
    }

    // Force CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

    const content_type = response.headers.get('content-type') || '';
    if (content_type.includes('text/html')) {
      let html_content = await response.text();

      // Rewrite scripts and links to go through the proxy to bypass CORS
      html_content = RewriteScriptAndLinkUrls(html_content, target_url, req.headers.host, device);

      // Inject base tag and navigation override script
      const base_tag = `<base href="${parsed_url.origin}${parsed_url.pathname}">`;
      const script_tag = `
        <script>
          const active_device = ${JSON.stringify(device || '')};
          // Override links
          document.addEventListener('click', function(e) {
            const target_link = e.target.closest('a');
            if (target_link && target_link.href) {
              try {
                const url_obj = new URL(target_link.href);
                if (url_obj.protocol.startsWith('http')) {
                  e.preventDefault();
                  let proxy_url = window.location.origin + '/proxy?url=' + encodeURIComponent(target_link.href);
                  if (active_device) {
                    proxy_url += '&device=' + encodeURIComponent(active_device);
                  }
                  window.location.href = proxy_url;
                }
              } catch (err) {
                console.error('Link navigation interception error:', err);
              }
            }
          }, true);

          // Override form submits
          document.addEventListener('submit', function(e) {
            const target_form = e.target.closest('form');
            if (target_form && target_form.action) {
              try {
                const url_obj = new URL(target_form.action);
                if (url_obj.protocol.startsWith('http') && target_form.method.toLowerCase() === 'get') {
                  e.preventDefault();
                  const form_data = new FormData(target_form);
                  const query_params = new URLSearchParams(form_data).toString();
                  const full_url = target_form.action + '?' + query_params;
                  let proxy_url = window.location.origin + '/proxy?url=' + encodeURIComponent(full_url);
                  if (active_device) {
                    proxy_url += '&device=' + encodeURIComponent(active_device);
                  }
                  window.location.href = proxy_url;
                }
              } catch (err) {
                console.error('Form submission interception error:', err);
              }
            }
          }, true);
        </script>
      `;

      // Insert base tag right after <head> or at the start
      if (html_content.includes('<head>')) {
        html_content = html_content.replace('<head>', `<head>${base_tag}${script_tag}`);
      } else {
        html_content = base_tag + script_tag + html_content;
      }

      return res.send(html_content);
    } else {
      // For binary or other assets, send buffer
      const response_buffer = await response.arrayBuffer();
      return res.send(Buffer.from(response_buffer));
    }
  } catch (error) {
    console.error('Proxy error:', error);
    return res.status(500).send(`Proxy Error: ${error.message}`);
  }
});

app.listen(PORT, () => {
  console.log(`Proxy server is running on http://localhost:${PORT}`);
});
