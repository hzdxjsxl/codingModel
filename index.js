const express = require('express');
const app = express();
const port = 3000;

// 启用CORS
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// 模拟数据
const loanData = {
  totalAmount: 500000,
  interestRate: 0.05,
  totalPeriods: 12
};

// API端点
app.get('/api/loan-info', (req, res) => {
  res.json(loanData);
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});