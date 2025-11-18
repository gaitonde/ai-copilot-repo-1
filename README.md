# Guitar Marketplace 🎸

An online marketplace for guitar enthusiasts to buy, sell, and auction guitars. Similar to platforms like Whatnot, this application provides a community-driven marketplace experience.

## Features

### 🛒 Buy & Sell
- Browse available guitars for sale
- Search and filter by category (Electric, Acoustic, Bass, Classical, Accessories)
- View detailed product information including condition and seller details
- Direct purchase functionality
- User authentication and session management

### 🔨 Auctions
- Live auction system with real-time bidding
- Set starting prices and optional buy-now prices
- Auction timers showing time remaining
- Bid history tracking
- Automatic price updates as bids come in

### 👤 User Management
- User registration and authentication
- Personal listing management
- Track purchases and sales
- Secure session-based authentication

### 📱 Modern Interface
- Responsive design for desktop and mobile
- Clean, intuitive user interface
- Real-time updates
- Modal-based product and auction details

## Technology Stack

- **Backend**: Node.js with Express.js
- **Database**: SQLite3
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Session Management**: express-session
- **No external frontend frameworks** - lightweight and fast

## Installation

1. Clone the repository:
```bash
git clone https://github.com/gaitonde/ai-copilot-repo-1.git
cd ai-copilot-repo-1
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## Database Schema

The application uses SQLite with the following tables:

- **users**: User accounts and authentication
- **products**: Guitar listings with details
- **auctions**: Auction configurations and status
- **bids**: Bidding history for auctions
- **orders**: Purchase transactions

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - Login user
- `POST /api/logout` - Logout user
- `GET /api/user` - Get current user info

### Products
- `GET /api/products` - List all products (supports search and category filters)
- `GET /api/products/:id` - Get single product details
- `POST /api/products` - Create new product listing (requires auth)
- `PUT /api/products/:id` - Update product (requires auth)

### Auctions
- `GET /api/auctions` - List active auctions
- `GET /api/auctions/:id` - Get auction details
- `POST /api/auctions` - Create auction (requires auth)
- `GET /api/auctions/:id/bids` - Get bid history
- `POST /api/auctions/:id/bid` - Place bid (requires auth)

### Orders
- `POST /api/orders` - Create order (buy product)
- `GET /api/orders/purchases` - Get user's purchases
- `GET /api/orders/sales` - Get user's sales

## Usage Guide

### Selling a Guitar

1. Register/Login to your account
2. Click "Sell" in the navigation
3. Fill in guitar details:
   - Title and description
   - Price
   - Category and condition
   - Optional image URL
4. Choose to list as regular sale or auction:
   - For auctions: set duration and optional buy-now price
5. Submit the listing

### Buying a Guitar

1. Browse available guitars on the home page
2. Use search and filters to find specific items
3. Click on a guitar to view details
4. Click "Buy Now" to purchase (login required)

### Participating in Auctions

1. Navigate to the "Auctions" section
2. Click on an active auction to view details
3. Enter your bid amount (must be higher than current bid)
4. Submit your bid (login required)
5. Track the auction timer and bid history

## Project Structure

```
ai-copilot-repo-1/
├── server.js           # Express server and API routes
├── database.js         # Database schema and initialization
├── package.json        # Project dependencies
├── public/
│   ├── index.html     # Main HTML page
│   ├── styles.css     # Styling
│   └── app.js         # Frontend JavaScript
└── README.md          # This file
```

## Security Notes

⚠️ **This is a demonstration application. The following security measures should be implemented for production use:**

### Current Security Limitations

1. **Authentication**
   - Passwords stored in plain text (use bcrypt or similar in production)
   - No password complexity requirements
   - No account lockout after failed attempts

2. **Rate Limiting**
   - No rate limiting on API endpoints
   - Vulnerable to brute force attacks
   - Recommended: Add express-rate-limit middleware

3. **CSRF Protection**
   - No CSRF token validation
   - Recommended: Add csurf middleware for production

4. **Session Security**
   - Sessions not using secure cookies (requires HTTPS)
   - No session expiration handling
   - Recommended: Use `secure: true` and `httpOnly: true` cookie options in production

5. **Input Validation**
   - Basic validation only
   - Recommended: Add comprehensive input sanitization
   - Use parameterized queries (already implemented for SQL injection prevention)

6. **HTTPS**
   - Application runs on HTTP
   - Recommended: Use HTTPS in production with valid SSL certificates

### Production Recommendations

```javascript
// Add rate limiting
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Add CSRF protection
const csrf = require('csurf');
app.use(csrf());

// Hash passwords
const bcrypt = require('bcrypt');
const hashedPassword = await bcrypt.hash(password, 10);

// Secure session cookies
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,      // requires HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));
```

## Future Enhancements

- Payment integration (Stripe, PayPal)
- Image upload functionality
- Real-time notifications for auction updates
- User ratings and reviews
- Advanced search with filters
- Messaging system between buyers and sellers
- Email notifications
- Admin dashboard
- Multi-currency support

## Contributing

This is a community marketplace for guitar enthusiasts. Contributions are welcome!

## License

ISC
