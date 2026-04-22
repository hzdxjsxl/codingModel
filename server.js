const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

function findAvailablePort(startPort) {
  return new Promise((resolve, reject) => {
    const server = require('net').createServer();
    server.listen(startPort, () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on('error', () => resolve(findAvailablePort(startPort + 1)));
  });
}

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const loanData = {
  loanAmount: 10000,
  annualInterestRate: 0.06,
  totalPeriods: 12
};

app.get('/api/loan-data', (req, res) => {
  res.json({
    success: true,
    data: loanData
  });
});

app.post('/api/loan-data', (req, res) => {
  const { loanAmount, annualInterestRate, totalPeriods } = req.body;
  
  if (!loanAmount || !annualInterestRate || !totalPeriods) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: loanAmount, annualInterestRate, totalPeriods'
    });
  }
  
  loanData.loanAmount = parseFloat(loanAmount);
  loanData.annualInterestRate = parseFloat(annualInterestRate);
  loanData.totalPeriods = parseInt(totalPeriods);
  
  res.json({
    success: true,
    data: loanData
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

findAvailablePort(PORT).then(availablePort => {
  app.listen(availablePort, () => {
    console.log(`服务器运行在 http://localhost:${availablePort}`);
  });
}).catch(err => {
  console.error('无法启动服务器:', err);
});