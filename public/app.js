// Global state
let currentUser = null;
let currentSection = 'products';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadProducts();
    
    // Toggle auction fields
    document.getElementById('isAuction').addEventListener('change', (e) => {
        document.getElementById('auctionFields').style.display = e.target.checked ? 'block' : 'none';
    });
});

// Authentication
async function checkAuth() {
    try {
        const response = await fetch('/api/user');
        if (response.ok) {
            currentUser = await response.json();
            updateUIForAuth(true);
        } else {
            updateUIForAuth(false);
        }
    } catch (error) {
        updateUIForAuth(false);
    }
}

function updateUIForAuth(isAuthenticated) {
    const authButtons = document.getElementById('authButtons');
    const userMenu = document.getElementById('userMenu');
    const welcomeUser = document.getElementById('welcomeUser');

    if (isAuthenticated) {
        authButtons.style.display = 'none';
        userMenu.style.display = 'flex';
        welcomeUser.textContent = `Welcome, ${currentUser.username}!`;
    } else {
        authButtons.style.display = 'flex';
        userMenu.style.display = 'none';
    }
}

async function login(event) {
    event.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            await checkAuth();
            showSection('products');
            showMessage('Login successful!', 'success');
        } else {
            const error = await response.json();
            showMessage(error.error || 'Login failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

async function register(event) {
    event.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
            showSection('login');
        } else {
            const error = await response.json();
            showMessage(error.error || 'Registration failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

async function logout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        currentUser = null;
        updateUIForAuth(false);
        showSection('products');
        showMessage('Logged out successfully', 'success');
    } catch (error) {
        showMessage('Logout failed', 'error');
    }
}

// Products
async function loadProducts() {
    const search = document.getElementById('searchInput')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';

    try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (category) params.append('category', category);

        const response = await fetch(`/api/products?${params}`);
        const products = await response.json();
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(products) {
    const container = document.getElementById('productsList');
    
    if (products.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No products found</p></div>';
        return;
    }

    container.innerHTML = products.map(product => `
        <div class="product-card" onclick="viewProduct(${product.id})">
            <div class="product-image">
                ${product.image_url ? 
                    `<img src="${product.image_url}" alt="${product.title}">` : 
                    '🎸'
                }
            </div>
            <div class="product-info">
                <div class="product-title">${product.title}</div>
                <div class="product-price">$${product.price.toFixed(2)}</div>
                <div class="product-seller">Seller: ${product.seller_name}</div>
                <span class="product-category">${product.category || 'Uncategorized'}</span>
            </div>
        </div>
    `).join('');
}

function filterProducts() {
    loadProducts();
}

async function viewProduct(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        const product = await response.json();

        const detailHTML = `
            ${product.image_url ? 
                `<img src="${product.image_url}" alt="${product.title}" class="detail-image">` : 
                '<div class="product-image" style="height: 300px;">🎸</div>'
            }
            <h2>${product.title}</h2>
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <div class="detail-section">
                <h3>Description</h3>
                <p>${product.description || 'No description provided'}</p>
            </div>
            <div class="detail-section">
                <h3>Details</h3>
                <p><strong>Category:</strong> ${product.category || 'N/A'}</p>
                <p><strong>Condition:</strong> ${product.condition || 'N/A'}</p>
                <p><strong>Seller:</strong> ${product.seller_name}</p>
            </div>
            ${currentUser && currentUser.id !== product.seller_id && product.status === 'active' ? 
                `<button class="buy-button" onclick="buyProduct(${product.id})">Buy Now</button>` : 
                ''
            }
        `;

        document.getElementById('productDetail').innerHTML = detailHTML;
        document.getElementById('productModal').style.display = 'flex';
    } catch (error) {
        showMessage('Error loading product details', 'error');
    }
}

async function buyProduct(productId) {
    if (!currentUser) {
        showMessage('Please login to buy products', 'error');
        closeModal();
        showSection('login');
        return;
    }

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_id: productId })
        });

        if (response.ok) {
            showMessage('Purchase successful!', 'success');
            closeModal();
            loadProducts();
        } else {
            const error = await response.json();
            showMessage(error.error || 'Purchase failed', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

function closeModal() {
    document.getElementById('productModal').style.display = 'none';
}

// Auctions
async function loadAuctions() {
    try {
        const response = await fetch('/api/auctions');
        const auctions = await response.json();
        displayAuctions(auctions);
    } catch (error) {
        console.error('Error loading auctions:', error);
    }
}

function displayAuctions(auctions) {
    const container = document.getElementById('auctionsList');
    
    if (auctions.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No active auctions</p></div>';
        return;
    }

    container.innerHTML = auctions.map(auction => {
        const endTime = new Date(auction.end_time);
        const timeLeft = getTimeLeft(endTime);
        
        return `
            <div class="auction-card" onclick="viewAuction(${auction.id})">
                <div class="auction-badge">🔨 LIVE AUCTION</div>
                <div class="product-image">
                    ${auction.image_url ? 
                        `<img src="${auction.image_url}" alt="${auction.title}">` : 
                        '🎸'
                    }
                </div>
                <div class="product-info">
                    <div class="product-title">${auction.title}</div>
                    <div class="product-price">$${auction.current_price.toFixed(2)}</div>
                    <div class="auction-timer">⏱️ ${timeLeft}</div>
                    <div class="product-seller">Seller: ${auction.seller_name}</div>
                </div>
            </div>
        `;
    }).join('');
}

function getTimeLeft(endTime) {
    const now = new Date();
    const diff = endTime - now;
    
    if (diff <= 0) return 'Ended';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m left`;
}

async function viewAuction(auctionId) {
    try {
        const [auctionRes, bidsRes] = await Promise.all([
            fetch(`/api/auctions/${auctionId}`),
            fetch(`/api/auctions/${auctionId}/bids`)
        ]);

        const auction = await auctionRes.json();
        const bids = await bidsRes.json();

        const detailHTML = `
            ${auction.image_url ? 
                `<img src="${auction.image_url}" alt="${auction.title}" class="detail-image">` : 
                '<div class="product-image" style="height: 300px;">🎸</div>'
            }
            <h2>${auction.title}</h2>
            <div class="product-price">Current Bid: $${auction.current_price.toFixed(2)}</div>
            <div class="auction-timer">⏱️ ${getTimeLeft(new Date(auction.end_time))}</div>
            <div class="detail-section">
                <h3>Description</h3>
                <p>${auction.description || 'No description provided'}</p>
            </div>
            <div class="detail-section">
                <h3>Details</h3>
                <p><strong>Starting Price:</strong> $${auction.starting_price.toFixed(2)}</p>
                ${auction.buyout_price ? `<p><strong>Buy Now Price:</strong> $${auction.buyout_price.toFixed(2)}</p>` : ''}
                <p><strong>Category:</strong> ${auction.category || 'N/A'}</p>
                <p><strong>Seller:</strong> ${auction.seller_name}</p>
            </div>
            ${currentUser ? `
                <div class="bid-form">
                    <input type="number" id="bidAmount" placeholder="Your bid" step="0.01" min="${auction.current_price + 1}">
                    <button class="buy-button" onclick="placeBid(${auction.id})">Place Bid</button>
                </div>
            ` : '<p>Please login to place a bid</p>'}
            <div class="detail-section">
                <h3>Bid History</h3>
                <div class="bid-history">
                    ${bids.length > 0 ? bids.map(bid => `
                        <div class="bid-item">
                            <span>${bid.bidder_name}</span>
                            <span>$${bid.amount.toFixed(2)}</span>
                        </div>
                    `).join('') : '<p>No bids yet</p>'}
                </div>
            </div>
        `;

        document.getElementById('auctionDetail').innerHTML = detailHTML;
        document.getElementById('auctionModal').style.display = 'flex';
    } catch (error) {
        showMessage('Error loading auction details', 'error');
    }
}

async function placeBid(auctionId) {
    const amount = parseFloat(document.getElementById('bidAmount').value);
    
    if (!amount || amount <= 0) {
        showMessage('Please enter a valid bid amount', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/auctions/${auctionId}/bid`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount })
        });

        if (response.ok) {
            showMessage('Bid placed successfully!', 'success');
            closeAuctionModal();
            loadAuctions();
        } else {
            const error = await response.json();
            showMessage(error.error || 'Failed to place bid', 'error');
        }
    } catch (error) {
        showMessage('Network error', 'error');
    }
}

function closeAuctionModal() {
    document.getElementById('auctionModal').style.display = 'none';
}

// Create Listing
async function createListing(event) {
    event.preventDefault();

    if (!currentUser) {
        showMessage('Please login to create a listing', 'error');
        showSection('login');
        return;
    }

    const title = document.getElementById('productTitle').value;
    const description = document.getElementById('productDescription').value;
    const price = parseFloat(document.getElementById('productPrice').value);
    const category = document.getElementById('productCategory').value;
    const condition = document.getElementById('productCondition').value;
    const image_url = document.getElementById('productImage').value;
    const isAuction = document.getElementById('isAuction').checked;

    try {
        // Create product
        const productResponse = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description, price, category, condition, image_url })
        });

        if (!productResponse.ok) {
            throw new Error('Failed to create product');
        }

        const productResult = await productResponse.json();

        // If auction, create auction
        if (isAuction) {
            const duration_hours = parseInt(document.getElementById('auctionDuration').value);
            const buyout_price = parseFloat(document.getElementById('buyoutPrice').value) || null;

            const auctionResponse = await fetch('/api/auctions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    product_id: productResult.productId,
                    starting_price: price,
                    buyout_price,
                    duration_hours
                })
            });

            if (!auctionResponse.ok) {
                throw new Error('Failed to create auction');
            }
        }

        showMessage(isAuction ? 'Auction created successfully!' : 'Product listed successfully!', 'success');
        document.getElementById('sellForm').reset();
        showSection('products');
        loadProducts();
    } catch (error) {
        showMessage(error.message || 'Failed to create listing', 'error');
    }
}

// Section Navigation
function showSection(sectionName) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => section.style.display = 'none');

    // Show selected section
    const sectionMap = {
        'products': 'productsSection',
        'auctions': 'auctionsSection',
        'sell': 'sellSection',
        'login': 'loginSection',
        'register': 'registerSection',
        'myListings': 'myListingsSection'
    };

    const sectionId = sectionMap[sectionName];
    if (sectionId) {
        document.getElementById(sectionId).style.display = 'block';
        currentSection = sectionName;

        // Load data for section
        if (sectionName === 'products') {
            loadProducts();
        } else if (sectionName === 'auctions') {
            loadAuctions();
        } else if (sectionName === 'myListings') {
            loadMyListings();
        }
    }
}

async function loadMyListings() {
    if (!currentUser) {
        showMessage('Please login to view your listings', 'error');
        showSection('login');
        return;
    }

    try {
        const response = await fetch('/api/products');
        const allProducts = await response.json();
        const myProducts = allProducts.filter(p => p.seller_id === currentUser.id);
        
        const container = document.getElementById('myListingsList');
        
        if (myProducts.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>You have no listings yet</p></div>';
            return;
        }

        container.innerHTML = myProducts.map(product => `
            <div class="product-card">
                <div class="product-image">
                    ${product.image_url ? 
                        `<img src="${product.image_url}" alt="${product.title}">` : 
                        '🎸'
                    }
                </div>
                <div class="product-info">
                    <div class="product-title">${product.title}</div>
                    <div class="product-price">$${product.price.toFixed(2)}</div>
                    <div class="product-seller">Status: ${product.status}</div>
                    <span class="product-category">${product.category || 'Uncategorized'}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        showMessage('Error loading your listings', 'error');
    }
}

// Utility Functions
function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = type;
    messageDiv.textContent = message;
    
    const main = document.querySelector('main');
    main.insertBefore(messageDiv, main.firstChild);
    
    setTimeout(() => messageDiv.remove(), 5000);
}
