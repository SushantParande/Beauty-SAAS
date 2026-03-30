const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api'); // Path to your routes file
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// This "prefixes" all your routes with /api
app.use('/api', apiRoutes); 

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));