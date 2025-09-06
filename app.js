document.addEventListener('DOMContentLoaded', () => {
    // --- STATE MANAGEMENT ---
    let allProducts = [];
    let cart = [];
    let currentUser = null;

    // --- DOM SELECTORS ---
    const appRoot = document.getElementById('app-root');
    const modalContainer = document.getElementById('modal-container');
    const cartCountSpan = document.getElementById('cart-count');
    const navHome = document.getElementById('nav-home');
    const navLogin = document.getElementById('nav-login');
    const navCart = document.getElementById('nav-cart');
    const canvas = document.getElementById('starfield');
    const ctx = canvas.getContext('2d');

    // --- Starfield Animation ---
    const setupStarfield = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        let stars = [];
        for (let i = 0; i < 150; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 1.5,
                alpha: Math.random(),
                dAlpha: 0.01 * (Math.random() > 0.5 ? 1 : -1)
            });
        }
        function drawStars() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = "rgba(229, 231, 235, 0.8)";
            stars.forEach(star => {
                ctx.save();
                ctx.globalAlpha = star.alpha;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                star.alpha += star.dAlpha;
                if (star.alpha > 1 || star.alpha < 0) star.dAlpha *= -1;
            });
            requestAnimationFrame(drawStars);
        }
        drawStars();
    };
    setupStarfield();
    window.addEventListener('resize', setupStarfield);


    // --- API CALLS ---
    const api = {
        getProducts: () => fetch('/api/products').then(res => res.json()),
        getProduct: (id) => fetch(`/api/products/${id}`).then(res => res.json()),
        getReviews: (productId) => fetch(`/api/reviews/${productId}`).then(res => res.json()),
        login: (username, password) => fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        }).then(res => res.json()),
        placeOrder: (order) => fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order)
        }).then(res => res.json())
    };

    // --- RENDER FUNCTIONS ---
    const renderHomePage = async () => {
        if (allProducts.length === 0) {
            allProducts = await api.getProducts();
        }
        const categories = [...new Set(allProducts.map(p => p.category))];

        appRoot.innerHTML = `
            <div class="container">
                <div class="hero-section">
                    <h2>Discover the Future</h2>
                    <p>Next-generation tech, curated for the modern world.</p>
                </div>
                <div class="controls-container">
                    <input type="text" id="search-bar" class="search-bar" placeholder="Search for products...">
                    <div class="filter-buttons">
                        <button class="active" data-category="all">All</button>
                        ${categories.map(cat => `<button data-category="${cat}">${cat}</button>`).join('')}
                    </div>
                </div>
                <div class="products-grid">
                    ${renderProductCards(allProducts)}
                </div>
            </div>
        `;
        addEventListenersForHomePage();
    };

    const renderProductCards = (products) => {
        if(products.length === 0) return `<p style="text-align:center; color: var(--text-secondary);">No products found.</p>`;
        return products.map(product => `
            <div class="product-card" data-id="${product.id}">
                <img src="${product.image}" alt="${product.name}">
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p>$${product.price.toFixed(2)}</p>
                </div>
            </div>
        `).join('');
    };

    const renderProductDetailPage = async (id) => {
        const product = await api.getProduct(id);
        appRoot.innerHTML = `
            <div class="container product-detail-view">
                <div class="product-detail-image">
                    <img src="${product.image}" alt="${product.name}">
                </div>
                <div class="product-detail-info">
                    <button class="back-btn">&larr; Back to Products</button>
                    <h2>${product.name}</h2>
                    <p class="price">$${product.price.toFixed(2)}</p>
                    <p class="description">${product.description}</p>
                    <button class="primary-btn add-to-cart-btn" data-id="${product.id}">Add to Cart</button>

                    <div class="reviews-section">
                        <h3>Reviews</h3>
                        <div id="reviews-list">
                            <p>Loading reviews...</p>
                        </div>
                        <form id="review-form">
                            <h4>Leave a Review</h4>
                            <textarea placeholder="Your comment..." required></textarea>
                            <button type="submit" class="primary-btn">Submit</button>
                        </form>
                    </div>
                </div>
            </div>
        `;
        document.querySelector('.back-btn').addEventListener('click', renderHomePage);
        document.querySelector('.add-to-cart-btn').addEventListener('click', (e) => addToCart(e.target.dataset.id, product));
        // In a real app, form submission would post data. For now, it's a visual.
        document.getElementById('review-form').addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Thank you for your review!');
            e.target.reset();
        });
    };
    
    // --- (Cart and Login Modal render functions are the same, but will adopt new CSS) ---
    // (Copy cart and login modal functions from previous version here)
    const renderLoginModal = () => {
        modalContainer.classList.remove('hidden');
        modalContainer.innerHTML = `<div class="modal-content"><span class="close-modal">&times;</span><h2>Login</h2><form id="login-form"><input type="text" id="username" placeholder="Username (try 'Alex')" required><input type="password" id="password" placeholder="Password (it's 'password123')" required><button type="submit" class="primary-btn">Login</button></form><p id="login-error" style="color:red;"></p></div>`;
    };
    const renderCartModal = () => {
        modalContainer.classList.remove('hidden');
        const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        modalContainer.innerHTML = `<div class="modal-content"><span class="close-modal">&times;</span><h2>Your Cart</h2><div id="cart-items">${cart.length === 0 ? '<p>Your cart is empty.</p>' : cart.map(item => `<div class="cart-item"><img src="${item.image}" alt="${item.name}"><div class="cart-item-info"><h4>${item.name}</h4><p>$${item.price.toFixed(2)}</p></div><div class="cart-item-actions">Qty: <input type="number" min="1" value="${item.quantity}" class="cart-quantity" data-id="${item.id}"><button class="remove-from-cart" data-id="${item.id}">Remove</button></div></div>`).join('')}</div>${cart.length > 0 ? `<p id="cart-total">Total: $${cartTotal.toFixed(2)}</p><button class="primary-btn" id="checkout-btn">Checkout</button>` : ''}</div>`;
    };

    // --- LOGIC & EVENT LISTENERS ---
    const addEventListenersForHomePage = () => {
        document.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => renderProductDetailPage(card.dataset.id));
        });

        const searchBar = document.getElementById('search-bar');
        searchBar.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filtered = allProducts.filter(p => p.name.toLowerCase().includes(searchTerm));
            document.querySelector('.products-grid').innerHTML = renderProductCards(filtered);
            // Re-add listeners to the new cards
            addEventListenersForHomePage(); 
        });

        document.querySelectorAll('.filter-buttons button').forEach(button => {
            button.addEventListener('click', (e) => {
                document.querySelector('.filter-buttons .active').classList.remove('active');
                e.target.classList.add('active');
                const category = e.target.dataset.category;
                const filtered = category === 'all' ? allProducts : allProducts.filter(p => p.category === category);
                document.querySelector('.products-grid').innerHTML = renderProductCards(filtered);
                // Re-add listeners to the new cards
                addEventListenersForHomePage(); 
            });
        });
    };
    
    // (Cart logic functions are the same)
    // (Copy cart logic functions from previous version here)
    const updateCartCount = () => { cartCountSpan.textContent = cart.reduce((sum, item) => sum + item.quantity, 0); };
    const addToCart = (id, product) => { const existingItem = cart.find(item => item.id == id); if (existingItem) { existingItem.quantity++; } else { cart.push({ ...product, quantity: 1 }); } updateCartCount(); alert(`${product.name} added to cart!`); };
    const removeFromCart = (id) => { cart = cart.filter(item => item.id != id); updateCartCount(); renderCartModal(); };
    const updateCartQuantity = (id, quantity) => { const item = cart.find(item => item.id == id); if (item) { item.quantity = parseInt(quantity, 10); if (item.quantity <= 0) { removeFromCart(id); } else { updateCartCount(); renderCartModal(); } } };
    const checkout = async () => { if(!currentUser) { alert('Please login to place an order.'); renderLoginModal(); return; } if (cart.length === 0) { alert('Your cart is empty.'); return; } const orderDetails = { user: currentUser, items: cart, total: cart.reduce((sum, item) => sum + item.price * item.quantity, 0) }; const result = await api.placeOrder(orderDetails); if(result.success) { alert('Order placed successfully!'); cart = []; updateCartCount(); closeModal(); } else { alert('There was an error placing your order.'); } };

    // (Modal and global event handling is the same)
    const closeModal = () => modalContainer.classList.add('hidden');
    navHome.addEventListener('click', (e) => { e.preventDefault(); renderHomePage(); });
    navLogin.addEventListener('click', (e) => { e.preventDefault(); renderLoginModal(); });
    navCart.addEventListener('click', (e) => { e.preventDefault(); renderCartModal(); });
    modalContainer.addEventListener('click', (e) => { if (e.target === modalContainer || e.target.classList.contains('close-modal')) { closeModal(); } if (e.target.id === 'login-form') { e.preventDefault(); const username = e.target.querySelector('#username').value; const password = e.target.querySelector('#password').value; api.login(username, password).then(data => { if (data.success) { currentUser = data.username; alert(`Welcome, ${currentUser}!`); closeModal(); } else { e.target.querySelector('#login-error').textContent = data.message; } }); } if (e.target.id === 'checkout-btn') { checkout(); } if (e.target.classList.contains('remove-from-cart')) { removeFromCart(e.target.dataset.id); } if (e.target.classList.contains('cart-quantity')) { e.target.addEventListener('change', () => { updateCartQuantity(e.target.dataset.id, e.target.value); }); } });

    // --- INITIALIZATION ---
    renderHomePage();
});