const fs = require('fs');
const path = require('path');

module.exports = (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const dbPath = path.join(process.cwd(), 'db.json');
    const dbData = fs.readFileSync(dbPath, 'utf8');
    const db = JSON.parse(dbData);

    const url = new URL(req.url, `http://${req.headers.host}`);
    const idParam = url.searchParams.get('id');

    if (idParam) {
      const id = parseInt(idParam);
      const product = db.products.find(p => p.id === id);
      if (product) {
        res.status(200).json(product);
      } else {
        res.status(404).json({ error: "Product not found" });
      }
    } else {
      res.status(200).json(db.products);
    }
  } catch (err) {
    console.error("Error reading products:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};
