const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
  secret: 'guitar-marketplace-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Serve static files
app.use(express.static('public'));

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// ===== User Routes =====

// Register user
app.post('/api/register', (req, res) => {
  const { username, password, email } = req.body;
  
  if (!username || !password || !email) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const query = 'INSERT INTO users (username, password, email) VALUES (?, ?, ?)';
  db.run(query, [username, password, email], function(err) {
    if (err) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }
    res.json({ success: true, userId: this.lastID });
  });
});

// Login user
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';
  db.get(query, [username, password], (err, user) => {
    if (err || !user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, username: user.username });
  });
});

// Logout user
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Get current user
app.get('/api/user', requireAuth, (req, res) => {
  const query = 'SELECT id, username, email FROM users WHERE id = ?';
  db.get(query, [req.session.userId], (err, user) => {
    if (err || !user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  });
});

// ===== Product Routes =====

// Get all products
app.get('/api/products', (req, res) => {
  const { category, search } = req.query;
  let query = `
    SELECT p.*, u.username as seller_name 
    FROM products p 
    JOIN users u ON p.seller_id = u.id 
    WHERE p.status = 'active'
  `;
  const params = [];

  if (category) {
    query += ' AND p.category = ?';
    params.push(category);
  }

  if (search) {
    query += ' AND (p.title LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  query += ' ORDER BY p.created_at DESC';

  db.all(query, params, (err, products) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(products);
  });
});

// Get single product
app.get('/api/products/:id', (req, res) => {
  const query = `
    SELECT p.*, u.username as seller_name 
    FROM products p 
    JOIN users u ON p.seller_id = u.id 
    WHERE p.id = ?
  `;
  db.get(query, [req.params.id], (err, product) => {
    if (err || !product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  });
});

// Create product listing
app.post('/api/products', requireAuth, (req, res) => {
  const { title, description, price, category, condition, image_url } = req.body;
  
  if (!title || !price) {
    return res.status(400).json({ error: 'Title and price are required' });
  }

  const query = `
    INSERT INTO products (seller_id, title, description, price, category, condition, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [req.session.userId, title, description, price, category, condition, image_url], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to create product' });
    }
    res.json({ success: true, productId: this.lastID });
  });
});

// Update product
app.put('/api/products/:id', requireAuth, (req, res) => {
  const { title, description, price, category, condition, image_url, status } = req.body;
  
  const query = `
    UPDATE products 
    SET title = ?, description = ?, price = ?, category = ?, condition = ?, image_url = ?, status = ?
    WHERE id = ? AND seller_id = ?
  `;
  
  db.run(query, [title, description, price, category, condition, image_url, status, req.params.id, req.session.userId], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update product' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }
    res.json({ success: true });
  });
});

// ===== Auction Routes =====

// Get all auctions
app.get('/api/auctions', (req, res) => {
  const query = `
    SELECT a.*, p.title, p.description, p.image_url, u.username as seller_name
    FROM auctions a
    JOIN products p ON a.product_id = p.id
    JOIN users u ON p.seller_id = u.id
    WHERE a.status = 'active' AND datetime(a.end_time) > datetime('now')
    ORDER BY a.end_time ASC
  `;
  
  db.all(query, [], (err, auctions) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(auctions);
  });
});

// Get single auction
app.get('/api/auctions/:id', (req, res) => {
  const query = `
    SELECT a.*, p.title, p.description, p.image_url, p.category, u.username as seller_name
    FROM auctions a
    JOIN products p ON a.product_id = p.id
    JOIN users u ON p.seller_id = u.id
    WHERE a.id = ?
  `;
  
  db.get(query, [req.params.id], (err, auction) => {
    if (err || !auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }
    res.json(auction);
  });
});

// Create auction
app.post('/api/auctions', requireAuth, (req, res) => {
  const { product_id, starting_price, buyout_price, duration_hours } = req.body;
  
  if (!product_id || !starting_price || !duration_hours) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Calculate end time
  const endTime = new Date(Date.now() + duration_hours * 60 * 60 * 1000).toISOString();

  const query = `
    INSERT INTO auctions (product_id, starting_price, current_price, buyout_price, end_time)
    VALUES (?, ?, ?, ?, ?)
  `;
  
  db.run(query, [product_id, starting_price, starting_price, buyout_price, endTime], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to create auction' });
    }
    res.json({ success: true, auctionId: this.lastID });
  });
});

// Get bids for auction
app.get('/api/auctions/:id/bids', (req, res) => {
  const query = `
    SELECT b.*, u.username as bidder_name
    FROM bids b
    JOIN users u ON b.bidder_id = u.id
    WHERE b.auction_id = ?
    ORDER BY b.amount DESC
  `;
  
  db.all(query, [req.params.id], (err, bids) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(bids);
  });
});

// Place bid
app.post('/api/auctions/:id/bid', requireAuth, (req, res) => {
  const { amount } = req.body;
  const auctionId = req.params.id;

  if (!amount) {
    return res.status(400).json({ error: 'Bid amount is required' });
  }

  // Check if auction is still active
  const auctionQuery = 'SELECT * FROM auctions WHERE id = ? AND status = "active" AND datetime(end_time) > datetime("now")';
  db.get(auctionQuery, [auctionId], (err, auction) => {
    if (err || !auction) {
      return res.status(404).json({ error: 'Auction not found or expired' });
    }

    if (amount <= auction.current_price) {
      return res.status(400).json({ error: 'Bid must be higher than current price' });
    }

    // Place bid
    const bidQuery = 'INSERT INTO bids (auction_id, bidder_id, amount) VALUES (?, ?, ?)';
    db.run(bidQuery, [auctionId, req.session.userId, amount], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to place bid' });
      }

      // Update auction current price
      const updateQuery = 'UPDATE auctions SET current_price = ? WHERE id = ?';
      db.run(updateQuery, [amount, auctionId], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to update auction' });
        }
        res.json({ success: true, bidId: this.lastID });
      });
    });
  });
});

// ===== Order Routes =====

// Create order (buy now)
app.post('/api/orders', requireAuth, (req, res) => {
  const { product_id } = req.body;

  if (!product_id) {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  // Get product details
  const productQuery = 'SELECT * FROM products WHERE id = ? AND status = "active"';
  db.get(productQuery, [product_id], (err, product) => {
    if (err || !product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    if (product.seller_id === req.session.userId) {
      return res.status(400).json({ error: 'Cannot buy your own product' });
    }

    // Create order
    const orderQuery = `
      INSERT INTO orders (product_id, buyer_id, seller_id, price)
      VALUES (?, ?, ?, ?)
    `;
    
    db.run(orderQuery, [product_id, req.session.userId, product.seller_id, product.price], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create order' });
      }

      // Update product status
      const updateQuery = 'UPDATE products SET status = "sold" WHERE id = ?';
      db.run(updateQuery, [product_id], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Failed to update product' });
        }
        res.json({ success: true, orderId: this.lastID });
      });
    });
  });
});

// Get user's orders (as buyer)
app.get('/api/orders/purchases', requireAuth, (req, res) => {
  const query = `
    SELECT o.*, p.title, p.image_url, u.username as seller_name
    FROM orders o
    JOIN products p ON o.product_id = p.id
    JOIN users u ON o.seller_id = u.id
    WHERE o.buyer_id = ?
    ORDER BY o.created_at DESC
  `;
  
  db.all(query, [req.session.userId], (err, orders) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(orders);
  });
});

// Get user's sales
app.get('/api/orders/sales', requireAuth, (req, res) => {
  const query = `
    SELECT o.*, p.title, p.image_url, u.username as buyer_name
    FROM orders o
    JOIN products p ON o.product_id = p.id
    JOIN users u ON o.buyer_id = u.id
    WHERE o.seller_id = ?
    ORDER BY o.created_at DESC
  `;
  
  db.all(query, [req.session.userId], (err, orders) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(orders);
  });
});

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Guitar Marketplace server running on http://localhost:${PORT}`);
});
