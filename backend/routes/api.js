const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Middlewares
const verifyToken = require('../middleware/auth');

// Controllers
const authController = require('../controllers/authController');
const productController = require('../controllers/productController');
const saleController = require('../controllers/saleController');
const reportController = require('../controllers/reportController');
const tenantController = require('../controllers/tenantController');

// ==========================================
// 1. PUBLIC ROUTES (No Token Required)
// ==========================================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

// ==========================================
// 2. PROTECTED ROUTES (Token Required)
// ==========================================

// --- Dashboard ---
router.get('/dashboard/summary', verifyToken, reportController.getDashboardData);

// --- POS / Products ---
// This route is for the POS dropdown/search
router.get('/pos/products', verifyToken, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id, name, sku, selling_price AS price, stock_quantity 
            FROM products 
            WHERE shop_id = ?`, 
            [req.user.shop_id]
        );
        res.json(rows);
    } catch (error) {
        console.error("POS Products Error:", error);
        res.status(500).json({ error: "Failed to fetch products" });
    }
});

// --- Product Management ---
router.get('/products', verifyToken, productController.getProducts);
router.post('/products/bulk', verifyToken, productController.addProducts);
router.put('/products/:id', verifyToken, productController.updateProduct);
router.delete('/products/:id', verifyToken, productController.deleteProduct);

// --- Sales & Transactions ---
router.post('/sales', verifyToken, saleController.createSale);

// --- Reports ---
router.get('/reports/sales', verifyToken, reportController.getSales);
router.get('/reports/sales/:id', verifyToken, reportController.getSaleDetails);

// --- Shop Settings (Multi-tenant) ---
// Note: We use req.user.shop_id internally for security rather than trusting the URL param
router.get('/settings', verifyToken, (req, res) => {
    req.params.shopId = req.user.shop_id;
    tenantController.getSettings(req, res);
});

router.put('/settings/shop', verifyToken, (req, res) => {
    req.params.shopId = req.user.shop_id;
    tenantController.updateShop(req, res);
});

router.get('/settings', verifyToken, tenantController.getSettings);
router.put('/settings/shop', verifyToken, tenantController.updateShop);

// ADD THIS EXACT LINE:
router.put('/settings/admin', verifyToken, tenantController.updateAdmin);

module.exports = router;