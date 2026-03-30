const db = require('../config/db');

// 1. Get all products (Scoped to shop)
exports.getProducts = async (req, res) => {
    try {
        const shopId = req.user.shop_id;
        const [rows] = await db.query(
            `SELECT id, sku, name, brand, category_id, cost_price, 
                    selling_price, stock_quantity, reorder_level, 
                    expiry_date, created_at 
             FROM products 
             WHERE shop_id = ? 
             ORDER BY created_at DESC`, 
            [shopId]
        );
        res.json(rows);
    } catch (error) {
        console.error("Fetch Products Error:", error);
        res.status(500).json({ error: "Failed to fetch products" });
    }
};

// 2. Add single or multiple products (High-Performance Bulk Insert)
exports.addProducts = async (req, res) => {
    const products = Array.isArray(req.body) ? req.body : [req.body];
    const shopId = req.user.shop_id;

    if (products.length === 0) {
        return res.status(400).json({ error: "No product data provided." });
    }

    try {
        // Map products into an array of arrays for MySQL bulk insert: [[val1, val2], [val1, val2]]
        const values = products.map(p => {
            // Flexible mapping to handle different Excel header naming conventions
            const sku = (p.sku || p.SKU || '').toString().trim();
            const name = (p.name || p.Name || p.product_name || '').trim();

            if (!sku || !name) {
                throw new Error("Each product must have a valid SKU and Name.");
            }

            return [
                shopId,
                sku,
                name,
                p.brand || p.Brand || null,
                p.category_id || p.Category || null,
                p.cost_price || p['Cost Price'] || 0,
                p.selling_price || p['Selling Price'] || 0,
                p.stock_quantity || p.Stock || p.Quantity || 0,
                p.reorder_level || p['Reorder Level'] || 10,
                p.expiry_date || p['Expiry Date'] || null
            ];
        });

        const sql = `INSERT INTO products (
            shop_id, sku, name, brand, category_id, 
            cost_price, selling_price, stock_quantity, 
            reorder_level, expiry_date
        ) VALUES ?`;

        // The mysql2 '?' syntax for bulk inserts expects an array containing an array of arrays
        await db.query(sql, [values]);

        res.status(201).json({ 
            success: true, 
            message: `${products.length} product(s) imported successfully` 
        });

    } catch (error) {
        console.error("Insert Error:", error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ 
                error: "Duplicate SKU detected. Please ensure all SKUs in your file are unique and not already in inventory." 
            });
        }

        res.status(500).json({ error: error.message || "Internal Server Error during bulk import" });
    }
};

// 3. Update a product (Scoped & Secured)
exports.updateProduct = async (req, res) => {
    const { id } = req.params;
    const shopId = req.user.shop_id;
    const p = req.body;
    
    try {
        const [result] = await db.query(
            `UPDATE products SET 
                sku=?, name=?, brand=?, category_id=?, 
                cost_price=?, selling_price=?, stock_quantity=?, 
                reorder_level=?, expiry_date=? 
             WHERE id=? AND shop_id=?`,
            [
                p.sku, 
                p.name, 
                p.brand || null, 
                p.category_id || null, 
                p.cost_price || 0, 
                p.selling_price || 0, 
                p.stock_quantity || 0, 
                p.reorder_level || 10,
                p.expiry_date || null, 
                id,
                shopId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Product not found or unauthorized" });
        }

        res.json({ success: true, message: "Product updated successfully" });
    } catch (error) {
        console.error("Update Error:", error);
        res.status(500).json({ error: error.message });
    }
};

// 4. Delete a product
exports.deleteProduct = async (req, res) => {
    const { id } = req.params;
    const shopId = req.user.shop_id;
    
    try {
        const [result] = await db.query(
            'DELETE FROM products WHERE id=? AND shop_id=?', 
            [id, shopId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Product not found or unauthorized" });
        }

        res.json({ success: true, message: "Product deleted successfully" });
    } catch (error) {
        console.error("Delete Error:", error);
        res.status(500).json({ error: "Failed to delete product" });
    }
};