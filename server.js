const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DB_PATH = path.join(__dirname, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// Helper: Read database
function readDatabase(callback) {
  fs.readFile(DB_PATH, 'utf8', (err, data) => {
    if (err) {
      console.error("Error reading database:", err);
      callback({ products: [], orders: [] });
      return;
    }
    try {
      callback(JSON.parse(data));
    } catch (e) {
      console.error("Error parsing database JSON:", e);
      callback({ products: [], orders: [] });
    }
  });
}

// Helper: Write database
function writeDatabase(data, callback) {
  fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8', (err) => {
    if (err) {
      console.error("Error writing to database:", err);
      callback(false);
      return;
    }
    callback(true);
  });
}

// Helper: Parse JSON POST Body
function parseJsonBody(req, res, callback) {
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });
  req.on('end', () => {
    try {
      if (body) {
        callback(JSON.parse(body));
      } else {
        callback({});
      }
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: "Invalid JSON format" }));
    }
  });
}

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // 1. API Endpoints
  if (req.url.startsWith('/api/products')) {
    if (req.method === 'GET') {
      const urlObj = new URL(req.url, `http://localhost:${PORT}`);
      const idParam = urlObj.searchParams.get('id');

      readDatabase((db) => {
        if (idParam) {
          const id = parseInt(idParam);
          const product = db.products.find(p => p.id === id);
          if (product) {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(product));
          } else {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: "Product not found" }));
          }
        } else {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(db.products));
        }
      });
      return;
    }
  }

  if (req.url.startsWith('/api/orders')) {
    if (req.method === 'POST') {
      parseJsonBody(req, res, (orderData) => {
        readDatabase((db) => {
          // Generate a realistic order confirmation ID
          const orderId = `AMZ-${Math.floor(1000000 + Math.random() * 9000000)}-2026`;
          
          const newOrder = {
            orderId: orderId,
            timestamp: new Date().toISOString(),
            shippingAddress: orderData.shippingAddress || {},
            paymentMethod: {
              cardName: orderData.payment?.cardName || '',
              cardNumberMasked: orderData.payment?.cardNumber ? `**** **** **** ${orderData.payment.cardNumber.slice(-4)}` : '****'
            },
            items: orderData.items || [],
            totals: orderData.totals || { items: 0, tax: 0, total: 0 }
          };

          // Record inside DB
          db.orders.push(newOrder);

          writeDatabase(db, (success) => {
            if (success) {
              res.writeHead(201, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ success: true, orderId: orderId }));
            } else {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: "Failed to save order to database" }));
            }
          });
        });
      });
      return;
    }

    if (req.method === 'GET') {
      readDatabase((db) => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(db.orders));
      });
      return;
    }
  }

  // 2. Static File Serving
  let filePath = req.url === '/' ? '/index.html' : req.url;
  
  // Strip query strings/hashes
  filePath = filePath.split('?')[0].split('#')[0];
  
  const fullPath = path.join(__dirname, filePath);

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(fullPath, (readErr, content) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
        return;
      }

      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    });
  });
});

server.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`  E-commerce Database server is running!`);
  console.log(`  Access the site at: http://localhost:${PORT}`);
  console.log(`  Press Ctrl+C to stop the server.`);
  console.log(`==================================================\n`);
});
