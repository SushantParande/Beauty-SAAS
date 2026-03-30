const db = require('../config/db');

// Get Dashboard Stats, Charts, and Alerts
exports.getDashboardData = async (req, res) => {
    try {
        const shopId = req.user.shop_id; 

        // 1. Fetch Key Stats
        const [stats] = await db.query(`
            SELECT 
                (SELECT IFNULL(SUM(total_amount), 0) FROM sales WHERE shop_id = ? AND DATE(created_at) = CURDATE()) as todaySales,
                (SELECT COUNT(id) FROM sales WHERE shop_id = ? AND DATE(created_at) = CURDATE()) as todayOrders,
                (SELECT COUNT(id) FROM products WHERE shop_id = ? AND stock_quantity <= reorder_level) as lowStockCount,
                (SELECT COUNT(id) FROM products WHERE shop_id = ? AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)) as expiringSoon
            FROM DUAL`, [shopId, shopId, shopId, shopId]);

        // 2. Last 7 Days Sales (For Chart)
        const [chartData] = await db.query(`
            SELECT DAYNAME(created_at) as day, SUM(total_amount) as sales
            FROM sales
            WHERE shop_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
            GROUP BY DATE(created_at), day
            ORDER BY DATE(created_at) ASC`, [shopId]);

        // 3. Top 5 Best Sellers
        const [topItems] = await db.query(`
            SELECT p.name, SUM(si.quantity) as qty
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            JOIN sales s ON si.sale_id = s.id
            WHERE s.shop_id = ?
            GROUP BY p.id
            ORDER BY qty DESC
            LIMIT 5`, [shopId]);

        // 4. Low Stock List
        const [lowStockList] = await db.query(`
            SELECT DISTINCT name, stock_quantity as stock
            FROM products
            WHERE shop_id = ? AND stock_quantity <= reorder_level
            LIMIT 5`, [shopId]);

        res.json({
            stats: stats[0],
            chartData,
            topItems,
            lowStockList
        });
    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({ message: "Dashboard error", error: error.message });
    }
};

// Get sales list with date filters for the specific shop
exports.getSales = async (req, res) => {
    const { startDate, endDate } = req.query;
    const shopId = req.user.shop_id;

    try {
        const [rows] = await db.query(
            `SELECT s.*, 
            (SELECT SUM(quantity) FROM sale_items WHERE sale_id = s.id) as total_items 
            FROM sales s 
            WHERE s.shop_id = ? 
            AND DATE(s.created_at) BETWEEN ? AND ?
            ORDER BY s.created_at DESC`,
            [shopId, startDate, endDate]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Get specific invoice details (Scoped to shop_id for security)
exports.getSaleDetails = async (req, res) => {
    const { id } = req.params;
    const shopId = req.user.shop_id;

    try {
        // Ensure the sale belongs to the logged-in shop
        const [sale] = await db.query(
            'SELECT * FROM sales WHERE id = ? AND shop_id = ?', 
            [id, shopId]
        );

        if (sale.length === 0) {
            return res.status(404).json({ message: "Invoice not found or access denied." });
        }

        const [items] = await db.query(
            `SELECT si.*, p.name as product_name 
             FROM sale_items si 
             JOIN products p ON si.product_id = p.id 
             WHERE si.sale_id = ?`, 
            [id]
        );

        res.json({ ...sale[0], items });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};