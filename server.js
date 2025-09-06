const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// --- API ROUTES ---

// Get all products 
app.get('/api/products', (req, res) => {
    res.sendFile(path.join(__dirname, 'db', 'products.json'));
});

// Get a single product by ID [cite: 28]
app.get('/api/products/:id', (req, res) => {
    const products = JSON.parse(fs.readFileSync(path.join(__dirname, 'db', 'products.json')));
    const product = products.find(p => p.id == req.params.id);
    if (product) {
        res.json(product);
    } else {
        res.status(404).json({ message: 'Product not found' });
    }
});

// User Login [cite: 30]
app.post('/api/login', (req, res) => {
    const users = JSON.parse(fs.readFileSync(path.join(__dirname, 'db', 'users.json')));
    const { username, password } = req.body;
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
        res.json({ success: true, username: user.username });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

// Process an order [cite: 29]
app.post('/api/orders', (req, res) => {
    const newOrder = req.body;
    // In a real app, you'd save this to the database. 
    // For this example, we just log it and send a success response.
    console.log('New Order Received:', newOrder); 
    const ordersFilePath = path.join(__dirname, 'db', 'orders.json');
    const orders = JSON.parse(fs.readFileSync(ordersFilePath));
    orders.push({orderId: Date.now(), ...newOrder});
    fs.writeFileSync(ordersFilePath, JSON.stringify(orders, null, 2));

    res.json({ success: true, message: 'Order placed successfully!' });
});


app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});