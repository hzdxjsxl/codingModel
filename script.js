// 格式化金额
function formatCurrency(amount) {
  return amount.toFixed(2);
}

// 计算分期还款计划
function calculatePaymentSchedule(principal, annualRate, periods) {
  const monthlyRate = annualRate / 12;
  const monthlyPayment = principal * monthlyRate * Math.pow(1 + monthlyRate, periods) / 
                       (Math.pow(1 + monthlyRate, periods) - 1);
  
  const schedule = [];
  let remainingPrincipal = principal;
  
  for (let i = 1; i <= periods; i++) {
    const interestPayment = remainingPrincipal * monthlyRate;
    const principalPayment = monthlyPayment - interestPayment;
    remainingPrincipal -= principalPayment;
    
    // 最后一期处理，确保剩余本金为0
    if (i === periods) {
      remainingPrincipal = 0;
    }
    
    schedule.push({
      period: i,
      payment: monthlyPayment,
      principal: principalPayment,
      interest: interestPayment,
      remaining: remainingPrincipal
    });
  }
  
  return schedule;
}

// 渲染还款计划
function renderSchedule(schedule) {
  const scheduleBody = document.getElementById('scheduleBody');
  scheduleBody.innerHTML = '';
  
  schedule.forEach(item => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${item.period}</td>
      <td>¥${formatCurrency(item.payment)}</td>
      <td>¥${formatCurrency(item.principal)}</td>
      <td>¥${formatCurrency(item.interest)}</td>
      <td>¥${formatCurrency(item.remaining)}</td>
    `;
    scheduleBody.appendChild(row);
  });
}

// 获取借款信息并计算还款计划
async function getLoanInfo() {
  try {
    const response = await fetch('http://localhost:3000/api/loan-info');
    const data = await response.json();
    
    // 更新借款信息
    document.getElementById('totalAmount').textContent = `¥${formatCurrency(data.totalAmount)}`;
    document.getElementById('interestRate').textContent = `${(data.interestRate * 100).toFixed(2)}%`;
    document.getElementById('totalPeriods').textContent = `${data.totalPeriods}期`;
    
    // 计算并渲染还款计划
    const schedule = calculatePaymentSchedule(data.totalAmount, data.interestRate, data.totalPeriods);
    renderSchedule(schedule);
  } catch (error) {
    console.error('获取借款信息失败:', error);
    document.getElementById('scheduleBody').innerHTML = '<tr><td colspan="5">获取数据失败，请重试</td></tr>';
  }
}

// 页面加载完成后获取借款信息
window.addEventListener('DOMContentLoaded', getLoanInfo); 