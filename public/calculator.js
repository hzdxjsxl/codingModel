class InstallmentCalculator {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
    }

    bindEvents() {
        const form = document.getElementById('loanForm');
        const exportBtn = document.getElementById('exportBtn');
        const resetBtn = document.getElementById('resetBtn');

        form.addEventListener('submit', (e) => this.handleCalculate(e));
        exportBtn.addEventListener('click', () => this.exportToCSV());
        resetBtn.addEventListener('click', () => this.resetCalculator());

        // 实时验证输入
        const inputs = form.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', () => this.validateInput(input));
        });
    }

    async loadInitialData() {
        try {
            const response = await fetch('/api/loan-data');
            const data = await response.json();
            
            if (data.success) {
                this.populateForm(data.data);
            }
        } catch (error) {
            console.warn('无法加载初始数据，使用默认值:', error);
        }
    }

    populateForm(loanData) {
        document.getElementById('loanAmount').value = loanData.loanAmount;
        document.getElementById('annualInterestRate').value = (loanData.annualInterestRate * 100).toFixed(1);
        document.getElementById('totalPeriods').value = loanData.totalPeriods;
    }

    validateInput(input) {
        const value = parseFloat(input.value);
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);

        if (isNaN(value) || value < min || value > max) {
            input.style.borderColor = '#e53e3e';
            return false;
        } else {
            input.style.borderColor = '#38a169';
            return true;
        }
    }

    async handleCalculate(e) {
        e.preventDefault();
        
        const formData = this.getFormData();
        if (!this.validateForm(formData)) return;

        this.showLoading(true);

        // 使用 setTimeout 确保UI更新后再进行计算（性能优化）
        setTimeout(() => {
            try {
                const result = this.calculateInstallmentPlan(formData);
                this.displayResults(result);
                this.saveToBackend(formData);
            } catch (error) {
                this.showError('计算过程中出现错误: ' + error.message);
            } finally {
                this.showLoading(false);
            }
        }, 10);
    }

    getFormData() {
        return {
            loanAmount: parseFloat(document.getElementById('loanAmount').value),
            annualInterestRate: parseFloat(document.getElementById('annualInterestRate').value) / 100,
            totalPeriods: parseInt(document.getElementById('totalPeriods').value),
            repaymentMethod: document.getElementById('repaymentMethod').value
        };
    }

    validateForm(data) {
        const { loanAmount, annualInterestRate, totalPeriods } = data;
        
        if (loanAmount <= 0 || annualInterestRate <= 0 || totalPeriods <= 0) {
            this.showError('请输入有效的正数');
            return false;
        }

        if (loanAmount > 1000000) {
            this.showError('借款金额不能超过100万元');
            return false;
        }

        if (annualInterestRate > 0.5) {
            this.showError('年利率不能超过50%');
            return false;
        }

        if (totalPeriods > 360) {
            this.showError('期数不能超过360期');
            return false;
        }

        return true;
    }

    calculateInstallmentPlan(data) {
        const { loanAmount, annualInterestRate, totalPeriods, repaymentMethod } = data;
        const monthlyInterestRate = annualInterestRate / 12;

        let installments = [];
        let totalRepayment = 0;
        let totalInterest = 0;

        if (repaymentMethod === 'equal_principal') {
            // 等额本金计算
            const principalPerMonth = loanAmount / totalPeriods;
            let remainingPrincipal = loanAmount;

            for (let period = 1; period <= totalPeriods; period++) {
                const interest = remainingPrincipal * monthlyInterestRate;
                const monthlyRepayment = principalPerMonth + interest;
                
                installments.push({
                    period,
                    principal: principalPerMonth,
                    interest,
                    monthlyRepayment,
                    remainingPrincipal: remainingPrincipal - principalPerMonth
                });

                totalRepayment += monthlyRepayment;
                totalInterest += interest;
                remainingPrincipal -= principalPerMonth;
            }
        } else {
            // 等额本息计算
            const monthlyRepayment = loanAmount * monthlyInterestRate * 
                Math.pow(1 + monthlyInterestRate, totalPeriods) / 
                (Math.pow(1 + monthlyInterestRate, totalPeriods) - 1);

            let remainingPrincipal = loanAmount;

            for (let period = 1; period <= totalPeriods; period++) {
                const interest = remainingPrincipal * monthlyInterestRate;
                const principal = monthlyRepayment - interest;
                
                installments.push({
                    period,
                    principal,
                    interest,
                    monthlyRepayment,
                    remainingPrincipal: remainingPrincipal - principal
                });

                totalRepayment += monthlyRepayment;
                totalInterest += interest;
                remainingPrincipal -= principal;
            }
        }

        return {
            installments,
            summary: {
                totalRepayment,
                totalInterest,
                monthlyAverage: totalRepayment / totalPeriods,
                loanAmount,
                annualInterestRate,
                totalPeriods,
                repaymentMethod
            }
        };
    }

    displayResults(result) {
        this.displaySummary(result.summary);
        this.displayTable(result.installments);
        this.showResultSection(true);
    }

    displaySummary(summary) {
        document.getElementById('totalRepayment').textContent = 
            this.formatCurrency(summary.totalRepayment);
        document.getElementById('totalInterest').textContent = 
            this.formatCurrency(summary.totalInterest);
        document.getElementById('monthlyAverage').textContent = 
            this.formatCurrency(summary.monthlyAverage);
    }

    displayTable(installments) {
        const tableBody = document.getElementById('tableBody');
        
        // 使用 DocumentFragment 进行批量DOM操作（性能优化）
        const fragment = document.createDocumentFragment();
        
        installments.forEach(installment => {
            const row = document.createElement('tr');
            
            row.innerHTML = `
                <td>第${installment.period}期</td>
                <td>${this.calculateRepaymentDate(installment.period)}</td>
                <td>${this.formatCurrency(installment.principal)}</td>
                <td>${this.formatCurrency(installment.interest)}</td>
                <td>${this.formatCurrency(installment.monthlyRepayment)}</td>
                <td>${this.formatCurrency(Math.max(0, installment.remainingPrincipal))}</td>
            `;
            
            fragment.appendChild(row);
        });
        
        tableBody.innerHTML = '';
        tableBody.appendChild(fragment);
    }

    calculateRepaymentDate(period) {
        const today = new Date();
        const repaymentDate = new Date(today.getFullYear(), today.getMonth() + period, today.getDate());
        
        return repaymentDate.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('zh-CN', {
            style: 'currency',
            currency: 'CNY',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    }

    showResultSection(show) {
        document.getElementById('resultSection').style.display = show ? 'block' : 'none';
    }

    showLoading(show) {
        document.getElementById('loading').style.display = show ? 'flex' : 'none';
        document.getElementById('calculateBtn').disabled = show;
    }

    async saveToBackend(data) {
        try {
            await fetch('/api/loan-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
        } catch (error) {
            console.warn('保存数据到后端失败:', error);
        }
    }

    exportToCSV() {
        const table = document.getElementById('repaymentTable');
        const rows = table.querySelectorAll('tr');
        let csvContent = '';

        rows.forEach(row => {
            const cells = row.querySelectorAll('th, td');
            const rowData = Array.from(cells).map(cell => {
                let text = cell.textContent.trim();
                // 处理货币格式
                text = text.replace(/[¥,]/g, '');
                // 处理包含逗号的内容
                if (text.includes(',')) {
                    text = `"${text}"`;
                }
                return text;
            }).join(',');
            csvContent += rowData + '\n';
        });

        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `还款计划_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    resetCalculator() {
        document.getElementById('loanForm').reset();
        this.showResultSection(false);
        this.loadInitialData();
    }

    showError(message) {
        alert(message);
    }
}

// 性能优化：使用 requestAnimationFrame 确保流畅的UI更新
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 初始化计算器
document.addEventListener('DOMContentLoaded', () => {
    new InstallmentCalculator();
});

// 性能监控（可选）
if (typeof PerformanceObserver !== 'undefined') {
    const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
            if (entry.entryType === 'measure' && entry.duration > 100) {
                console.warn('性能警告:', entry.name, '耗时', entry.duration.toFixed(2), 'ms');
            }
        });
    });
    
    observer.observe({entryTypes: ['measure']});
}