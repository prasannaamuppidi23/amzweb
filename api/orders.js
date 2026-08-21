const fs = require('fs');
const path = require('path');

// Ephemeral in-memory fallback for serverless execution
let memoryOrders = [];

module.exports = (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const dbPath = path.join(process.cwd(), 'db.json');

  if (req.method === 'POST') {
    try {
      const orderData = req.body;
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

      // Add to in-memory fallback
      memoryOrders.push(newOrder);

      // Try to persist to db.json (will succeed locally, will fail silently/gracefully on Vercel)
      try {
        const dbData = fs.readFileSync(dbPath, 'utf8');
        const db = JSON.parse(dbData);
        db.orders.push(newOrder);
        fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
      } catch (writeErr) {
        console.warn("Could not write to local db.json (normal in read-only serverless environment):", writeErr.message);
      }

      res.status(201).json({ success: true, orderId: orderId });
    } catch (err) {
      console.error("Error processing order:", err);
      res.status(500).json({ error: "Internal server error" });
    }
    return;
  }

  if (req.method === 'GET') {
    try {
      const dbData = fs.readFileSync(dbPath, 'utf8');
      const db = JSON.parse(dbData);
      
      // Combine file-based orders with any ephemeral in-memory orders
      const combinedOrders = [...db.orders, ...memoryOrders];
      
      // Filter duplicates in case the write succeeded
      const uniqueOrdersMap = new Map();
      combinedOrders.forEach(o => uniqueOrdersMap.set(o.orderId, o));
      
      res.status(200).json(Array.from(uniqueOrdersMap.values()));
    } catch (err) {
      console.error("Error fetching orders:", err);
      res.status(500).json({ error: "Internal server error" });
    }
    return;
  }

  res.status(405).json({ error: "Method not allowed" });
};
