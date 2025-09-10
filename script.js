// Global data arrays
let orders = [];
let customerData = {};
let reminders = [];
let expenses = [];
let investments = [];
let workerProduction = [];
let napBookData = [];
let alertSettings = {};
let marketItems = [];
let alterations = []; // New array for alteration data
let editingOrderId = null;
let editingAlterationId = null;
let editingReminderId = null;
let editingNapId = null;
let editingProductionId = null;
let editingEstimatorId = null;
let editingExpenseId = null;
let editingInvestmentId = null;

// Utility functions
function uid() {
    return Date.now() + Math.floor(Math.random() * 1000);
}

function escapeHtml(text) {
    return text ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;") : '';
}

function toYMD(dateString) {
    return dateString ? new Date(dateString).toISOString().slice(0, 10) : 'N/A';
}

function todayYMD() {
    return new Date().toISOString().slice(0, 10);
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// Function to handle payment
function receivePayment(id, type) {
    const amount = prompt("Enter amount received:");
    if (amount === null || isNaN(amount) || parseFloat(amount) <= 0) {
        return;
    }
    const numericAmount = parseFloat(amount);
    let transaction = {};

    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (!order) {
            showToast('Order not found!');
            return;
        }
        const currentPaid = parseFloat(order.receivedPayment || 0);
        order.receivedPayment = (currentPaid + numericAmount).toFixed(2);
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: order.customerName,
            mobile: order.mobile,
            type: 'Payment Received',
            notes: `Payment received for order no. ${order.orderNo}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'order'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for order ${order.orderNo}`);
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (!alteration) {
            showToast('Alteration not found!');
            return;
        }
        const currentPaid = parseFloat(alteration.amount || 0);
        alteration.receivedPayment = (currentPaid + numericAmount).toFixed(2); // New field for received payment on alterations
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: alteration.customerName,
            mobile: alteration.mobile,
            type: 'Payment Received',
            notes: `Payment received for alteration on ${alteration.date}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'alteration'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for alteration`);
    }
    // For now, no separate ledger for payments, just update the main record
    // If you want a separate payment history, you'd save `transaction` here.
    saveAll();
    fillOrdersTable();
}

function toggleCompleteStatus(id, type) {
    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (order) {
            order.isComplete = !order.isComplete;
            saveAll();
            showToast(`Order status updated to ${order.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (alteration) {
            alteration.isComplete = !alteration.isComplete;
            saveAll();
            showToast(`Alteration status updated to ${alteration.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    }
}

// Data Management
function saveAll() {
    const data = {
        orders,
        customerData,
        reminders,
        expenses,
        investments,
        workerProduction,
        napBookData,
        alertSettings,
        alterations,
        marketItems
    };
    localStorage.setItem('ns_app_data', JSON.stringify(data));
}

function loadAll() {
    try {
        const storedData = JSON.parse(localStorage.getItem('ns_app_data'));
        if (storedData) {
            orders = storedData.orders || [];
            customerData = storedData.customerData || {};
            reminders = storedData.reminders || [];
            expenses = storedData.expenses || [];
            investments = storedData.investments || [];
            workerProduction = storedData.workerProduction || [];
            napBookData = storedData.napBookData || [];
            alertSettings = storedData.alertSettings || {};
            alterations = storedData.alterations || [];
            marketItems = storedData.marketItems || [];
        }
    } catch (e) {
        console.error("Failed to load data from localStorage", e);
    }
}

// --- Tab Rendering Functions ---

// Dashboard
function renderDashboard() {
    const appContent = document.getElementById('app-content');
    const totalOrders = orders.length;
    const totalAlterations = alterations.length;
    const totalIncome = orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0) + parseFloat(o.alterationAmount || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;

    const monthlyData = {};
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    for (let i = 0; i < 6; i++) {
        const d = new Date(currentYear, currentMonth - i, 1);
        const monthYear = `${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`;
        monthlyData[monthYear] = {
            income: 0,
            expense: 0
        };
    }
    orders.forEach(o => {
        const date = new Date(o.receivedDate || o.bookingDate);
        const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`;
        if (monthlyData[monthYear]) {
            monthlyData[monthYear].income += parseFloat(o.receivedPayment || 0) + parseFloat(o.alterationAmount || 0);
        }
    });
    alterations.forEach(a => {
        const date = new Date(a.date);
        const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`;
        if (monthlyData[monthYear]) {
            monthlyData[monthYear].income += parseFloat(a.receivedPayment || 0);
        }
    });
    expenses.forEach(e => {
        const date = new Date(e.date);
        const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`;
        if (monthlyData[monthYear]) {
            monthlyData[monthYear].expense += parseFloat(e.amount || 0);
        }
    });
    const chartLabels = Object.keys(monthlyData).reverse();
    const chartIncomeData = Object.values(monthlyData).map(m => m.income).reverse();
    const chartExpenseData = Object.values(monthlyData).map(m => m.expense).reverse();

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Dashboard</h2>
        <div class="table-wrap p-4 mb-6">
            <h3 class="text-xl font-semibold mb-3">Global Search</h3>
            <input type="text" id="global-search" class="form-input w-full md:w-1/2" placeholder="Search orders, customers, or mobile numbers..." />
            <div id="search-results" class="mt-4"></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center mb-6">
            <div class="data-card p-4 border rounded shadow-sm bg-blue-100" onclick="navigateToTab('orders')">
                <h4 class="text-sm text-blue-700">Total Orders</h4>
                <p class="text-2xl font-bold mt-1 text-blue-800">${totalOrders + totalAlterations}</p>
            </div>
            <div class="data-card p-4 border rounded shadow-sm bg-green-100" onclick="navigateToTab('payments', 'income')">
                <h4 class="text-sm text-green-700">Total Income</h4>
                <p class="text-2xl font-bold mt-1 text-green-800">₹${totalIncome.toFixed(2)}</p>
            </div>
            <div class="data-card p-4 border rounded shadow-sm bg-red-100" onclick="navigateToTab('payments', 'expense')">
                <h4 class="text-sm text-red-700">Total Expense</h4>
                <p class="text-2xl font-bold mt-1 text-red-800">₹${totalExpense.toFixed(2)}</p>
            </div>
            <div class="p-4 border rounded shadow-sm ${netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}">
                <h4 class="text-sm text-gray-600">Net Profit</h4>
                <p class="text-2xl font-bold mt-1">₹${netProfit.toFixed(2)}</p>
            </div>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Last 6 Months Income vs. Expense</h3>
            <div class="chart-container" style="height: 350px;">
                <canvas id="incomeExpenseChart"></canvas>
            </div>
        </div>
    `;

    document.getElementById('global-search').addEventListener('input', globalSearch);

    const ctx = document.getElementById('incomeExpenseChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chartLabels,
            datasets: [{
                label: 'Income',
                data: chartIncomeData,
                backgroundColor: 'rgba(75, 192, 192, 0.6)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            }, {
                label: 'Expense',
                data: chartExpenseData,
                backgroundColor: 'rgba(255, 99, 132, 0.6)',
                borderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Amount (₹)'
                    }
                }
            }
        }
    });
}

function globalSearch() {
    const searchValue = document.getElementById('global-search').value.toLowerCase();
    const resultsContainer = document.getElementById('search-results');
    resultsContainer.innerHTML = '';

    if (searchValue.length < 2) {
        return;
    }

    const allItems = [...orders.map(o => ({
        ...o,
        type: 'order',
        displayId: o.orderNo
    })), ...alterations.map(a => ({
        ...a,
        type: 'alteration',
        displayId: `ALT-${a.id}`
    }))];

    const filteredItems = allItems.filter(item =>
        (item.customerName && item.customerName.toLowerCase().includes(searchValue)) ||
        (item.mobile && item.mobile.includes(searchValue)) ||
        (item.displayId && item.displayId.toLowerCase().includes(searchValue))
    ).sort((a, b) => new Date(b.date || b.bookingDate) - new Date(a.date || a.bookingDate));

    if (filteredItems.length === 0) {
        resultsContainer.innerHTML = `<p class="text-gray-500">No matching records found.</p>`;
        return;
    }

    const tableRows = filteredItems.map(item => {
        let totalAmount, paid, dueAmount, status, notes;
        if (item.type === 'order') {
            totalAmount = parseFloat(item.totalAmount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.orderType;
        } else { // alteration
            totalAmount = parseFloat(item.amount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.notes;
        }

        const statusColor = status === 'Completed' ? 'text-green-600' : 'text-red-600';

        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(item.date || item.bookingDate)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.displayId)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.customerName)}</td>
                <td class="py-2 px-3 border-b">₹${totalAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${paid.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${dueAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${status}</td>
                <td class="py-2 px-3 border-b">
                    <button class="small-btn ghost" onclick="editItem('${item.id}', '${item.type}')">Edit</button>
                    <button class="small-btn primary" onclick="receivePayment('${item.id}', '${item.type}')">Pay</button>
                </td>
            </tr>
        `;
    }).join('');

    resultsContainer.innerHTML = `
        <div class="table-scroll table-wrap">
            <h4 class="font-semibold text-lg mb-2">Search Results</h4>
            <table class="w-full text-left">
                <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Order No./Type</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Total</th><th class="py-2 px-3 border-b">Paid</th><th class="py-2 px-3 border-b">Due</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                <tbody>${tableRows}</tbody>
            </table>
        </div>
    `;
}

// Orders
function renderOrdersTable() {
    const appContent = document.getElementById('app-content');
    const allItems = [...orders.map(o => ({
        ...o,
        isOrder: true
    })), ...alterations.map(a => ({
        ...a,
        isAlteration: true
    }))];
    const totalAmountDue = allItems.reduce((sum, item) => {
        if (item.isOrder) {
            return sum + (parseFloat(item.totalAmount || 0) - parseFloat(item.receivedPayment || 0));
        }
        return sum + (parseFloat(item.amount || 0) - parseFloat(item.receivedPayment || 0));
    }, 0);

    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Orders & Alterations</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100"><h4 class="text-sm text-blue-700">Total Orders</h4><p class="text-2xl font-bold mt-1 text-blue-800">${orders.length + alterations.length}</p></div>
            <div class="p-4 border rounded shadow-sm bg-red-100"><h4 class="text-sm text-red-700">Total Amount Due</h4><p class="text-2xl font-bold mt-1 text-red-800">₹${totalAmountDue.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-green-100"><h4 class="text-sm text-green-700">Total Received</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${(orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0)).toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-3">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Records</h3>
                <input type="text" id="order-search" class="form-input w-48" placeholder="Search orders..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Order No./Type</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Total</th><th class="py-2 px-3 border-b">Paid</th><th class="py-2 px-3 border-b">Due</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="orders-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('order-search').addEventListener('input', fillOrdersTable);
    fillOrdersTable();
}

function fillOrdersTable() {
    const tbody = document.getElementById('orders-tbody');
    const searchValue = document.getElementById('order-search').value.toLowerCase();
    const allItems = [...orders.map(o => ({
        ...o,
        type: 'order',
        displayId: o.orderNo
    })), ...alterations.map(a => ({
        ...a,
        type: 'alteration',
        displayId: `ALT-${a.id}`
    }))];

    const filteredItems = allItems.filter(item =>
        (item.customerName && item.customerName.toLowerCase().includes(searchValue)) ||
        (item.mobile && item.mobile.includes(searchValue)) ||
        (item.displayId && item.displayId.toLowerCase().includes(searchValue))
    ).sort((a, b) => new Date(b.date || b.bookingDate) - new Date(a.date || a.bookingDate));

    if (filteredItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="py-4 text-center text-gray-500">No records found.</td></tr>`;
        return;
    }

    const rows = filteredItems.map(item => {
        let totalAmount, paid, dueAmount, status, notes;
        if (item.type === 'order') {
            totalAmount = parseFloat(item.totalAmount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.orderType;
        } else { // alteration
            totalAmount = parseFloat(item.amount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.notes;
        }

        const statusColor = status === 'Completed' ? 'text-green-600' : 'text-red-600';

        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(item.date || item.bookingDate)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.displayId)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.customerName)}</td>
                <td class="py-2 px-3 border-b">₹${totalAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${paid.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${dueAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${status}</td>
                <td class="py-2 px-3 border-b flex gap-1">
                    <button class="small-btn ghost" onclick="editItem('${item.id}', '${item.type}')">Edit</button>
                    <button class="small-btn ghost" onclick="deleteItem('${item.id}', '${item.type}')">Del</button>
                    <button class="small-btn primary" onclick="receivePayment('${item.id}', '${item.type}')">Pay</button>
                </td>
            </tr>
        `;
    }).join('');
    tbody.innerHTML = rows;
}

function editItem(id, type) {
    if (type === 'order') {
        editOrder(id);
    } else if (type === 'alteration') {
        editAlteration(id);
    }
}

function deleteItem(id, type) {
    if (type === 'order') {
        deleteOrder(id);
    } else if (type === 'alteration') {
        deleteAlteration(id);
    }
}

function editOrder(id) {
    renderNewOrderForm();
    const orderToEdit = orders.find(o => o.id === Number(id));
    if (!orderToEdit) {
        showToast('Order not found!');
        return;
    }
    document.getElementById('order-no').value = orderToEdit.orderNo;
    document.getElementById('order-no').disabled = true;
    document.getElementById('order-type').value = orderToEdit.orderType;
    document.getElementById('customer-name').value = orderToEdit.customerName;
    document.getElementById('customer-mobile').value = orderToEdit.mobile;
    document.getElementById('booking-date').value = toYMD(orderToEdit.bookingDate);
    document.getElementById('delivery-date').value = toYMD(orderToEdit.deliveryDate);
    document.getElementById('total-amount').value = orderToEdit.totalAmount;
    document.getElementById('received-payment').value = orderToEdit.receivedPayment;
    document.getElementById('is-complete-toggle').checked = orderToEdit.isComplete;
    document.getElementById('order-notes').value = orderToEdit.notes;
    document.getElementById('alteration-amount').value = orderToEdit.alterationAmount || 0;
    editingOrderId = Number(id);
    showToast('Editing order...');
}

function deleteOrder(id) {
    if (confirm('Are you sure you want to delete this order?')) {
        orders = orders.filter(o => o.id !== Number(id));
        saveAll();
        showToast('Order deleted!');
        fillOrdersTable();
    }
}

// New Suit Order
function renderNewOrderForm() {
    const appContent = document.getElementById('app-content');
    const newOrderNo = 'ORD-' + uid();
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">New Suit Order</h2>
        <div class="table-wrap p-4">
            <form id="order-form" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">Order No.</label><input type="text" id="order-no" class="form-input" value="${newOrderNo}" readonly required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Order Type</label><select id="order-type" class="form-select" required><option value="Suit">Suit</option><option value="Shirt">Shirt</option><option value="Pant">Pant</option><option value="Lehenga">Lehenga</option><option value="Blouse">Blouse</option></select></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Name</label><input type="text" id="customer-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Mobile</label><input type="tel" id="customer-mobile" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Booking Date</label><input type="date" id="booking-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Delivery Date</label><input type="date" id="delivery-date" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Total Amount</label><input type="number" id="total-amount" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Received Payment</label><input type="number" id="received-payment" class="form-input" value="0"></div>
                    <div><label class="block text-sm font-medium text-gray-700">Alteration Amount</label><input type="number" id="alteration-amount" class="form-input" value="0"></div>
                    <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="is-complete-toggle"><span class="toggle-slider"></span></label></div>
                </div>
                <div><label class="block text-sm font-medium text-gray-700">Notes</label><textarea id="order-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary w-full">Save Order</button>
            </form>
        </div>
    `;
    document.getElementById('order-form').addEventListener('submit', handleOrderSubmit);
}

function handleOrderSubmit(e) {
    e.preventDefault();
    const newOrder = {
        id: editingOrderId || uid(),
        orderNo: document.getElementById('order-no').value,
        orderType: document.getElementById('order-type').value,
        customerName: document.getElementById('customer-name').value,
        mobile: document.getElementById('customer-mobile').value,
        bookingDate: document.getElementById('booking-date').value,
        deliveryDate: document.getElementById('delivery-date').value,
        totalAmount: document.getElementById('total-amount').value,
        receivedPayment: document.getElementById('received-payment').value,
        alterationAmount: document.getElementById('alteration-amount').value,
        isComplete: document.getElementById('is-complete-toggle').checked,
        notes: document.getElementById('order-notes').value
    };
    if (editingOrderId) {
        orders = orders.map(o => o.id === editingOrderId ? newOrder : o);
        editingOrderId = null;
        showToast('Order updated!');
    } else {
        orders.push(newOrder);
        showToast('Order saved!');
    }
    saveAll();
    document.getElementById('order-form').reset();
    const customer = {
        name: newOrder.customerName,
        mobile: newOrder.mobile
    };
    if (!customerData[newOrder.mobile]) {
        customerData[newOrder.mobile] = customer;
        saveAll();
    }
}

// Alterations
function renderAlterationsForm() {
    editingAlterationId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alterations</h2>
        <div class="table-wrap mb-4 p-3">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Alteration</h3>
            <form id="alteration-form" class="space-y-3">
                <div><label class="text-sm">Customer Name</label><input type="text" id="alt-customer-name" class="form-input" required /></div>
                <div><label class="text-sm">Mobile Number</label><input type="tel" id="alt-mobile" class="form-input" required /></div>
                <div><label class="text-sm">Item</label><input type="text" id="alt-item" class="form-input" placeholder="e.g., Suit, Shirt" required /></div>
                <div><label class="text-sm">Alteration Details</label><textarea id="alt-notes" class="form-textarea" required></textarea></div>
                <div><label class="text-sm">Date</label><input type="date" id="alt-date" class="form-input" value="${todayYMD()}" required /></div>
                <div><label class="text-sm">Amount (₹)</label><input type="number" id="alt-amount" class="form-input" value="0" required /></div>
                <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="alt-is-complete-toggle"><span class="toggle-slider"></span></label></div>
                <button type="submit" class="small-btn primary">Save Alteration</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditAlteration()" id="cancel-alt-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-3">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h3 class="text-xl font-semibold">Alteration History</h3>
                <div class="flex gap-2 w-full md:w-auto">
                    <input type="date" id="alt-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="alt-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="alt-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Details</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="alteration-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('alteration-form').addEventListener('submit', handleAlterationSubmit);
    document.getElementById('alt-search').addEventListener('input', fillAlterationsTable);
    document.getElementById('alt-filter-from').addEventListener('change', fillAlterationsTable);
    document.getElementById('alt-filter-to').addEventListener('change', fillAlterationsTable);
    fillAlterationsTable();
}

function handleAlterationSubmit(e) {
    e.preventDefault();
    const newAlteration = {
        id: editingAlterationId || uid(),
        date: document.getElementById('alt-date').value,
        customerName: document.getElementById('alt-customer-name').value,
        mobile: document.getElementById('alt-mobile').value,
        item: document.getElementById('alt-item').value,
        notes: document.getElementById('alt-notes').value,
        amount: parseFloat(document.getElementById('alt-amount').value || 0),
        isComplete: document.getElementById('alt-is-complete-toggle').checked,
        receivedPayment: parseFloat(document.getElementById('alt-amount').value || 0)
    };
    if (editingAlterationId) {
        alterations = alterations.map(alt => alt.id === Number(editingAlterationId) ? newAlteration : alt);
        showToast('Alteration updated.');
    } else {
        alterations.push(newAlteration);
        showToast('Alteration saved.');
    }
    editingAlterationId = null;
    document.getElementById('cancel-alt-btn').style.display = 'none';
    saveAll();
    fillAlterationsTable();
    document.getElementById('alteration-form').reset();
    const customer = {
        name: newAlteration.customerName,
        mobile: newAlteration.mobile
    };
    if (!customerData[newAlteration.mobile]) {
        customerData[newAlteration.mobile] = customer;
        saveAll();
    }
}

function fillAlterationsTable() {
    const tbody = document.getElementById('alteration-tbody');
    const search = document.getElementById('alt-search').value.toLowerCase();
    const fromDate = document.getElementById('alt-filter-from').value;
    const toDate = document.getElementById('alt-filter-to').value;
    const filteredAlterations = alterations
        .filter(alt => {
            const matchesSearch = alt.customerName.toLowerCase().includes(search) || alt.mobile.includes(search) || alt.item.toLowerCase().includes(search) || alt.notes.toLowerCase().includes(search);
            const matchesDate = (!fromDate || alt.date >= fromDate) && (!toDate || alt.date <= toDate);
            return matchesSearch && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const rows = filteredAlterations.map(alt => {
        const statusColor = alt.isComplete ? 'text-green-600' : 'text-red-600';
        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(alt.date)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(alt.customerName)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(alt.item)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(alt.notes)}</td>
                <td class="py-2 px-3 border-b">₹${alt.amount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${alt.isComplete ? 'Completed' : 'Pending'}</td>
                <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editAlteration('${alt.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteAlteration('${alt.id}')">Del</button></td>
            </tr>
        `
    }).join('');
    tbody.innerHTML = rows || `<tr><td colspan="7" class="py-4 text-center text-gray-500">No alteration entries found.</td></tr>`;
}

function editAlteration(id) {
    const alterationToEdit = alterations.find(alt => alt.id === Number(id));
    if (!alterationToEdit) {
        showToast('Alteration not found!');
        return;
    }
    document.getElementById('alt-customer-name').value = alterationToEdit.customerName;
    document.getElementById('alt-mobile').value = alterationToEdit.mobile;
    document.getElementById('alt-item').value = alterationToEdit.item;
    document.getElementById('alt-notes').value = alterationToEdit.notes;
    document.getElementById('alt-date').value = alterationToEdit.date;
    document.getElementById('alt-amount').value = alterationToEdit.amount;
    document.getElementById('alt-is-complete-toggle').checked = alterationToEdit.isComplete;
    editingAlterationId = id;
    document.getElementById('cancel-alt-btn').style.display = 'inline-block';
    showToast('Editing alteration...');
}

function cancelEditAlteration() {
    editingAlterationId = null;
    document.getElementById('alteration-form').reset();
    document.getElementById('cancel-alt-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteAlteration(id) {
    if (confirm('Are you sure you want to delete this alteration entry?')) {
        alterations = alterations.filter(alt => alt.id !== Number(id));
        saveAll();
        showToast('Alteration deleted.');
        fillAlterationsTable();
    }
}

// Payments Tab
function renderPayments() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Payments Ledgers</h2>
        <div class="flex gap-4 mb-8">
            <button class="btn btn-primary" onclick="showExpenseLedger()">Expense Ledger</button>
            <button class="btn btn-primary" onclick="showInvestmentLedger()">Investment Ledger</button>
        </div>
        <div id="ledger-view">
            <p class="text-gray-500">Please select a ledger to view details.</p>
        </div>
    `;
}

function showExpenseLedger() {
    editingExpenseId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Expense Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Expense</h4>
            <form id="expense-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="exp-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Category</label><select id="exp-type" class="form-select" required> <option value="">Select Category</option> <option value="Home Bill">Home Bill</option> <option value="Foods">Foods</option> <option value="Shop Bills">Shop Bills</option> <option value="Shop Material">Shop Material</option> <option value="Worker Salary">Worker Salary</option> <option value="School Fee">School Fee</option> <option value="Extra Expense">Extra Expense</option> </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="exp-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="exp-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Expense</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditExpense()" id="cancel-exp-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h4 class="font-semibold text-lg">Expense History</h4>
                <div class="flex gap-2 w-full md:w-auto">
                    <select id="exp-filter-category" class="form-select w-full md:w-auto">
                        <option value="">All Categories</option>
                        <option value="Home Bill">Home Bill</option>
                        <option value="Foods">Foods</option>
                        <option value="Shop Bills">Shop Bills</option>
                        <option value="Shop Material">Shop Material</option>
                        <option value="Worker Salary">Worker Salary</option>
                        <option value="School Fee">School Fee</option>
                        <option value="Extra Expense">Extra Expense</option>
                    </select>
                    <input type="date" id="exp-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="exp-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="exp-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Category</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="expense-tbody"></tbody>
                    <tfoot id="expense-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('expense-form').addEventListener('submit', handleExpenseSubmit);
    document.getElementById('exp-search').addEventListener('input', fillExpensesTable);
    document.getElementById('exp-filter-from').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-to').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-category').addEventListener('change', fillExpensesTable);
    fillExpensesTable();
}

function handleExpenseSubmit(e) {
    e.preventDefault();
    const newExpense = {
        id: editingExpenseId || uid(),
        date: document.getElementById('exp-date').value,
        category: document.getElementById('exp-type').value,
        notes: document.getElementById('exp-notes').value,
        amount: parseFloat(document.getElementById('exp-amount').value || 0)
    };
    if (editingExpenseId) {
        expenses = expenses.map(exp => exp.id === editingExpenseId ? newExpense : exp);
        showToast('Expense updated!');
        editingExpenseId = null;
        document.getElementById('cancel-exp-btn').style.display = 'none';
    } else {
        expenses.push(newExpense);
        showToast('Expense saved!');
    }
    saveAll();
    fillExpensesTable();
    document.getElementById('expense-form').reset();
}

function fillExpensesTable() {
    const tbody = document.getElementById('expense-tbody');
    const tfoot = document.getElementById('expense-tfoot');
    const search = document.getElementById('exp-search').value.toLowerCase();
    const categoryFilter = document.getElementById('exp-filter-category').value;
    const fromDate = document.getElementById('exp-filter-from').value;
    const toDate = document.getElementById('exp-filter-to').value;
    const filteredExpenses = expenses
        .filter(exp => {
            const matchesSearch = exp.notes.toLowerCase().includes(search);
            const matchesCategory = !categoryFilter || exp.category === categoryFilter;
            const matchesDate = (!fromDate || exp.date >= fromDate) && (!toDate || exp.date <= toDate);
            return matchesSearch && matchesCategory && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalFilteredExpense = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

    const rows = filteredExpenses.map(exp => {
        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(exp.date)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(exp.category)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(exp.notes)}</td>
                <td class="py-2 px-3 border-b">₹${exp.amount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editExpense('${exp.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteExpense('${exp.id}')">Del</button></td>
            </tr>
        `
    }).join('');
    tbody.innerHTML = rows || `<tr><td colspan="5" class="py-4 text-center text-gray-500">No expense entries found.</td></tr>`;
    tfoot.innerHTML = `<tr><td colspan="3" class="py-2 px-3 font-bold text-right">Total:</td><td class="py-2 px-3 font-bold">₹${totalFilteredExpense.toFixed(2)}</td><td></td></tr>`;
}

function editExpense(id) {
    const expenseToEdit = expenses.find(exp => exp.id === Number(id));
    if (!expenseToEdit) {
        showToast('Expense not found!');
        return;
    }
    document.getElementById('exp-date').value = expenseToEdit.date;
    document.getElementById('exp-type').value = expenseToEdit.category;
    document.getElementById('exp-notes').value = expenseToEdit.notes;
    document.getElementById('exp-amount').value = expenseToEdit.amount;
    editingExpenseId = id;
    document.getElementById('cancel-exp-btn').style.display = 'inline-block';
    showToast('Editing expense...');
}

function cancelEditExpense() {
    editingExpenseId = null;
    document.getElementById('expense-form').reset();
    document.getElementById('cancel-exp-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense entry?')) {
        expenses = expenses.filter(exp => exp.id !== Number(id));
        saveAll();
        showToast('Expense deleted.');
        fillExpensesTable();
    }
}

function showInvestmentLedger() {
    editingInvestmentId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalInvestment = investments.reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Investment Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Investment</h4>
            <form id="investment-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="inv-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Type</label><select id="inv-type" class="form-select" required> <option value="">Select Type</option> <option value="Fixed Deposit">Fixed Deposit</option> <option value="Mutual Fund">Mutual Fund</option> <option value="Stocks">Stocks</option> <option value="Gold">Gold</option> <option value="Other">Other</option> </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="inv-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="inv-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Investment</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditInvestment()" id="cancel-inv-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h4 class="font-semibold text-lg">Investment History</h4>
                <div class="flex gap-2 w-full md:w-auto">
                    <input type="text" id="inv-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Type</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="investment-tbody"></tbody>
                    <tfoot id="investment-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('investment-form').addEventListener('submit', handleInvestmentSubmit);
    document.getElementById('inv-search').addEventListener('input', fillInvestmentsTable);
    fillInvestmentsTable();
}

function handleInvestmentSubmit(e) {
    e.preventDefault();
    const newInvestment = {
        id: editingInvestmentId || uid(),
        date: document.getElementById('inv-date').value,
        type: document.getElementById('inv-type').value,
        notes: document.getElementById('inv-notes').value,
        amount: parseFloat(document.getElementById('inv-amount').value || 0)
    };
    if (editingInvestmentId) {
        investments = investments.map(inv => inv.id === editingInvestmentId ? newInvestment : inv);
        showToast('Investment updated!');
        editingInvestmentId = null;
        document.getElementById('cancel-inv-btn').style.display = 'none';
    } else {
        investments.push(newInvestment);
        showToast('Investment saved!');
    }
    saveAll();
    fillInvestmentsTable();
    document.getElementById('investment-form').reset();
}

function fillInvestmentsTable() {
    const tbody = document.getElementById('investment-tbody');
    const tfoot = document.getElementById('investment-tfoot');
    const searchValue = document.getElementById('inv-search').value.toLowerCase();

    const filteredInvestments = investments.filter(inv =>
        (inv.notes && inv.notes.toLowerCase().includes(searchValue)) ||
        (inv.type && inv.type.toLowerCase().includes(searchValue))
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalFilteredInvestment = filteredInvestments.reduce((sum, i) => sum + i.amount, 0);

    const rows = filteredInvestments.map(inv => {
        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(inv.date)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(inv.type)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(inv.notes)}</td>
                <td class="py-2 px-3 border-b">₹${inv.amount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editInvestment('${inv.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteInvestment('${inv.id}')">Del</button></td>
            </tr>
        `;
    }).join('');
    tbody.innerHTML = rows || `<tr><td colspan="5" class="py-4 text-center text-gray-500">No investment entries found.</td></tr>`;
    tfoot.innerHTML = `<tr><td colspan="3" class="py-2 px-3 font-bold text-right">Total:</td><td class="py-2 px-3 font-bold">₹${totalFilteredInvestment.toFixed(2)}</td><td></td></tr>`;
}

function editInvestment(id) {
    const investmentToEdit = investments.find(inv => inv.id === Number(id));
    if (!investmentToEdit) {
        showToast('Investment not found!');
        return;
    }
    document.getElementById('inv-date').value = investmentToEdit.date;
    document.getElementById('inv-type').value = investmentToEdit.type;
    document.getElementById('inv-notes').value = investmentToEdit.notes;
    document.getElementById('inv-amount').value = investmentToEdit.amount;
    editingInvestmentId = id;
    document.getElementById('cancel-inv-btn').style.display = 'inline-block';
    showToast('Editing investment...');
}

function cancelEditInvestment() {
    editingInvestmentId = null;
    document.getElementById('investment-form').reset();
    document.getElementById('cancel-inv-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteInvestment(id) {
    if (confirm('Are you sure you want to delete this investment entry?')) {
        investments = investments.filter(inv => inv.id !== Number(id));
        saveAll();
        showToast('Investment deleted.');
        fillInvestmentsTable();
    }
}

// Reminders
function renderReminders() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Reminders</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Set New Reminder</h3>
            <form id="reminder-form" class="space-y-4">
                <div><label class="block text-sm font-medium">Date</label><input type="date" id="reminder-date" class="form-input" value="${todayYMD()}" required></div>
                <div><label class="block text-sm font-medium">Description</label><textarea id="reminder-notes" class="form-textarea" required></textarea></div>
                <button type="submit" class="btn btn-primary">Save Reminder</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">All Reminders</h3>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="reminders-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('reminder-form').addEventListener('submit', handleReminderSubmit);
    fillRemindersTable();
}

function handleReminderSubmit(e) {
    e.preventDefault();
    const newReminder = {
        id: uid(),
        date: document.getElementById('reminder-date').value,
        notes: document.getElementById('reminder-notes').value
    };
    reminders.push(newReminder);
    saveAll();
    showToast('Reminder saved!');
    document.getElementById('reminder-form').reset();
    fillRemindersTable();
}

function fillRemindersTable() {
    const tbody = document.getElementById('reminders-tbody');
    const sortedReminders = reminders.sort((a, b) => new Date(a.date) - new Date(b.date));
    const rows = sortedReminders.map(r => `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(r.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(r.notes)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="deleteReminder('${r.id}')">Delete</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="3" class="py-4 text-center text-gray-500">No reminders set.</td></tr>`;
}

function deleteReminder(id) {
    if (confirm('Are you sure you want to delete this reminder?')) {
        reminders = reminders.filter(r => r.id !== Number(id));
        saveAll();
        showToast('Reminder deleted!');
        fillRemindersTable();
    }
}

// Alerts
function renderAlerts() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alert Settings</h2>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Payment Reminders</h3>
            <div class="flex items-center gap-4 mb-4">
                <label class="text-sm font-medium">Enable Payment Reminders</label>
                <label class="toggle-switch">
                    <input type="checkbox" id="payment-reminder-toggle" onchange="toggleAlert('paymentReminders')">
                    <span class="toggle-slider"></span>
                </label>
            </div>
            <div>
                <label class="block text-sm font-medium mb-1">Days before due date to remind:</label>
                <input type="number" id="payment-reminder-days" class="form-input w-20" min="1" value="3" onchange="updateAlertSetting('paymentReminderDays', this.value)">
            </div>
        </div>
    `;
    document.getElementById('payment-reminder-toggle').checked = alertSettings.paymentReminders || false;
    document.getElementById('payment-reminder-days').value = alertSettings.paymentReminderDays || 3;
}

function toggleAlert(key) {
    alertSettings[key] = !alertSettings[key];
    saveAll();
    showToast('Alert setting updated!');
}

function updateAlertSetting(key, value) {
    alertSettings[key] = value;
    saveAll();
    showToast('Alert setting updated!');
}

// AI Suggestions (Placeholder)
function renderAISuggestions() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">AI Suggestions</h2>
        <div class="p-4 bg-gray-100 rounded">
            <p class="text-gray-600">This section is for future AI-powered suggestions, such as stock level predictions or marketing campaign ideas.</p>
        </div>
    `;
}

// Customer Profiles
function renderCustomerProfiles() {
    const appContent = document.getElementById('app-content');
    const customerList = Object.values(customerData);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Customer Profiles</h2>
        <div class="table-wrap p-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Customers</h3>
                <input type="text" id="customer-search" class="form-input w-48" placeholder="Search by name or mobile..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Name</th><th class="py-2 px-3 border-b">Mobile</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="customers-tbody"></tbody>
                </table>
            </div>
        </div>
        <div id="customer-history" class="mt-8 hidden-details"></div>
    `;
    document.getElementById('customer-search').addEventListener('input', fillCustomersTable);
    fillCustomersTable();
}

function fillCustomersTable() {
    const tbody = document.getElementById('customers-tbody');
    const searchValue = document.getElementById('customer-search').value.toLowerCase();
    const filteredCustomers = Object.values(customerData).filter(c =>
        c.name.toLowerCase().includes(searchValue) || c.mobile.includes(searchValue)
    ).sort((a, b) => a.name.localeCompare(b.name));

    const rows = filteredCustomers.map(c => `
        <tr>
            <td class="py-2 px-3 border-b">${escapeHtml(c.name)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(c.mobile)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn primary" onclick="viewCustomerHistory('${c.mobile}')">View History</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="3" class="py-4 text-center text-gray-500">No customers found.</td></tr>`;
}

function viewCustomerHistory(mobile) {
    const customer = customerData[mobile];
    if (!customer) return;

    const historyDiv = document.getElementById('customer-history');
    historyDiv.classList.remove('hidden-details');

    const customerOrders = orders.filter(o => o.mobile === mobile).sort((a, b) => new Date(b.bookingDate) - new Date(a.bookingDate));
    const orderHistory = customerOrders.map(o => `
        <li class="mb-2 p-3 border rounded">
            <p><strong>Order No:</strong> ${escapeHtml(o.orderNo)}</p>
            <p><strong>Type:</strong> ${escapeHtml(o.orderType)}</p>
            <p><strong>Booking Date:</strong> ${toYMD(o.bookingDate)}</p>
            <p><strong>Total Amount:</strong> ₹${parseFloat(o.totalAmount || 0).toFixed(2)}</p>
            <p><strong>Paid:</strong> ₹${parseFloat(o.receivedPayment || 0).toFixed(2)}</p>
            <p><strong>Status:</strong> ${o.isComplete ? 'Completed' : 'Pending'}</p>
        </li>
    `).join('');

    const customerAlterations = alterations.filter(a => a.mobile === mobile).sort((a, b) => new Date(b.date) - new Date(a.date));
    const alterationHistory = customerAlterations.map(a => `
        <li class="mb-2 p-3 border rounded">
            <p><strong>Item:</strong> ${escapeHtml(a.item)}</p>
            <p><strong>Details:</strong> ${escapeHtml(a.notes)}</p>
            <p><strong>Date:</strong> ${toYMD(a.date)}</p>
            <p><strong>Amount:</strong> ₹${parseFloat(a.amount || 0).toFixed(2)}</p>
            <p><strong>Status:</strong> ${a.isComplete ? 'Completed' : 'Pending'}</p>
        </li>
    `).join('');

    const customerMeasurements = napBookData.filter(n => n.mobile === mobile);
    const measurementHistory = customerMeasurements.map(m => `
        <li class="mb-2 p-3 border rounded">
            <p><strong>Date:</strong> ${toYMD(m.date)}</p>
            <p><strong>Measurements:</strong></p>
            <ul class="list-disc ml-5">
                <li>L: ${m.L || 'N/A'}</li>
                <li>C: ${m.C || 'N/A'}</li>
                <li>W: ${m.W || 'N/A'}</li>
                <li>P: ${m.P || 'N/A'}</li>
                <li>H: ${m.H || 'N/A'}</li>
                <li>SL: ${m.SL || 'N/A'}</li>
                <li>SM: ${m.SM || 'N/A'}</li>
                <li>NF: ${m.NF || 'N/A'}</li>
                <li>NB: ${m.NB || 'N/A'}</li>
                <li>BL: ${m.BL || 'N/A'}</li>
                <li>BM: ${m.BM || 'N/A'}</li>
            </ul>
        </li>
    `).join('');

    historyDiv.innerHTML = `
        <div class="table-wrap p-4">
            <h3 class="text-xl font-bold mb-3">History for ${escapeHtml(customer.name)} (${escapeHtml(customer.mobile)})</h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <h4 class="font-semibold mb-2">Orders</h4>
                    <ul class="list-none">${orderHistory || '<p>No orders found.</p>'}</ul>
                </div>
                <div>
                    <h4 class="font-semibold mb-2">Alterations</h4>
                    <ul class="list-none">${alterationHistory || '<p>No alterations found.</p>'}</ul>
                </div>
                <div>
                    <h4 class="font-semibold mb-2">Measurements</h4>
                    <ul class="list-none">${measurementHistory || '<p>No measurements found.</p>'}</ul>
                </div>
            </div>
        </div>
    `;
}

// Nap Book (Measurements)
function renderNapBook() {
    editingNapId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Nap Book (Measurements)</h2>
        <div class="table-wrap p-4 mb-6">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Customer Measurements</h3>
            <form id="nap-form" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium">Customer Name</label><input type="text" id="nap-customer-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Mobile Number</label><input type="tel" id="nap-mobile" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Date</label><input type="date" id="nap-date" class="form-input" value="${todayYMD()}" required></div>
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
                    <div><label class="block text-sm font-medium">L (Length)</label><input type="text" id="nap-L" class="form-input"></div>
                    <div><label class="block text-sm font-medium">C (Chest)</label><input type="text" id="nap-C" class="form-input"></div>
                    <div><label class="block text-sm font-medium">W (Waist)</label><input type="text" id="nap-W" class="form-input"></div>
                    <div><label class="block text-sm font-medium">P (Pate)</label><input type="text" id="nap-P" class="form-input"></div>
                    <div><label class="block text-sm font-medium">H (Hip)</label><input type="text" id="nap-H" class="form-input"></div>
                    <div><label class="block text-sm font-medium">SL (Sleeves Lenth)</label><input type="text" id="nap-SL" class="form-input"></div>
                    <div><label class="block text-sm font-medium">SM (Sleeves Mori)</label><input type="text" id="nap-SM" class="form-input"></div>
                    <div><label class="block text-sm font-medium">NF (Neck Front)</label><input type="text" id="nap-NF" class="form-input"></div>
                    <div><label class="block text-sm font-medium">NB (Neck Back)</label><input type="text" id="nap-NB" class="form-input"></div>
                    <div><label class="block text-sm font-medium">BL (Bottom Lenth)</label><input type="text" id="nap-BL" class="form-input"></div>
                    <div><label class="block text-sm font-medium">BM (Bottom Mori)</label><input type="text" id="nap-BM" class="form-input"></div>
                </div>
                <div class="flex gap-2">
                    <button type="submit" class="btn btn-primary">Save Measurements</button>
                    <button type="button" class="btn small-btn ghost" onclick="cancelEditNap()" id="cancel-nap-btn" style="display:none;">Cancel</button>
                </div>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">Saved Measurements</h3>
                <input type="text" id="nap-search" class="form-input w-48" placeholder="Search..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead>
                        <tr>
                            <th class="py-2 px-3 border-b">Customer</th>
                            <th class="py-2 px-3 border-b">Mobile</th>
                            <th class="py-2 px-3 border-b">Date</th>
                            <th class="py-2 px-3 border-b">Measurements</th>
                            <th class="py-2 px-3 border-b">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="nap-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('nap-form').addEventListener('submit', handleNapBookSubmit);
    document.getElementById('nap-search').addEventListener('input', fillNapBookTable);
    fillNapBookTable();
}

function handleNapBookSubmit(e) {
    e.preventDefault();
    const newNapEntry = {
        id: editingNapId || uid(),
        customerName: document.getElementById('nap-customer-name').value,
        mobile: document.getElementById('nap-mobile').value,
        date: document.getElementById('nap-date').value,
        L: document.getElementById('nap-L').value,
        C: document.getElementById('nap-C').value,
        W: document.getElementById('nap-W').value,
        P: document.getElementById('nap-P').value,
        H: document.getElementById('nap-H').value,
        SL: document.getElementById('nap-SL').value,
        SM: document.getElementById('nap-SM').value,
        NF: document.getElementById('nap-NF').value,
        NB: document.getElementById('nap-NB').value,
        BL: document.getElementById('nap-BL').value,
        BM: document.getElementById('nap-BM').value,
    };

    if (editingNapId) {
        napBookData = napBookData.map(n => n.id === editingNapId ? newNapEntry : n);
        editingNapId = null;
        document.getElementById('cancel-nap-btn').style.display = 'none';
        showToast('Measurements updated!');
    } else {
        napBookData.push(newNapEntry);
        showToast('Measurements saved!');
    }
    saveAll();
    document.getElementById('nap-form').reset();
    fillNapBookTable();

    // Update or create customer profile
    if (!customerData[newNapEntry.mobile]) {
        customerData[newNapEntry.mobile] = {
            name: newNapEntry.customerName,
            mobile: newNapEntry.mobile
        };
        saveAll();
    }
}

function fillNapBookTable() {
    const tbody = document.getElementById('nap-tbody');
    const searchValue = document.getElementById('nap-search').value.toLowerCase();
    const filteredNaps = napBookData.filter(n =>
        n.customerName.toLowerCase().includes(searchValue) || n.mobile.includes(searchValue)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    const rows = filteredNaps.map(n => `
        <tr>
            <td class="py-2 px-3 border-b">${escapeHtml(n.customerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(n.mobile)}</td>
            <td class="py-2 px-3 border-b">${toYMD(n.date)}</td>
            <td class="py-2 px-3 border-b">
                ${n.L ? 'L: ' + escapeHtml(n.L) + ', ' : ''}
                ${n.C ? 'C: ' + escapeHtml(n.C) + ', ' : ''}
                ${n.W ? 'W: ' + escapeHtml(n.W) + ', ' : ''}
                ${n.P ? 'P: ' + escapeHtml(n.P) + ', ' : ''}
                ${n.H ? 'H: ' + escapeHtml(n.H) + ', ' : ''}
                ${n.SL ? 'SL: ' + escapeHtml(n.SL) + ', ' : ''}
                ${n.SM ? 'SM: ' + escapeHtml(n.SM) + ', ' : ''}
                ${n.NF ? 'NF: ' + escapeHtml(n.NF) + ', ' : ''}
                ${n.NB ? 'NB: ' + escapeHtml(n.NB) + ', ' : ''}
                ${n.BL ? 'BL: ' + escapeHtml(n.BL) + ', ' : ''}
                ${n.BM ? 'BM: ' + escapeHtml(n.BM) : ''}
            </td>
            <td class="py-2 px-3 border-b">
                <button class="small-btn ghost" onclick="editNap('${n.id}')">Edit</button>
                <button class="small-btn ghost" onclick="deleteNap('${n.id}')">Del</button>
            </td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="5" class="py-4 text-center text-gray-500">No measurements found.</td></tr>`;
}

function editNap(id) {
    const napToEdit = napBookData.find(n => n.id === Number(id));
    if (!napToEdit) {
        showToast('Measurement not found!');
        return;
    }
    document.getElementById('nap-customer-name').value = napToEdit.customerName;
    document.getElementById('nap-mobile').value = napToEdit.mobile;
    document.getElementById('nap-date').value = napToEdit.date;
    document.getElementById('nap-L').value = napToEdit.L || '';
    document.getElementById('nap-C').value = napToEdit.C || '';
    document.getElementById('nap-W').value = napToEdit.W || '';
    document.getElementById('nap-P').value = napToEdit.P || '';
    document.getElementById('nap-H').value = napToEdit.H || '';
    document.getElementById('nap-SL').value = napToEdit.SL || '';
    document.getElementById('nap-SM').value = napToEdit.SM || '';
    document.getElementById('nap-NF').value = napToEdit.NF || '';
    document.getElementById('nap-NB').value = napToEdit.NB || '';
    document.getElementById('nap-BL').value = napToEdit.BL || '';
    document.getElementById('nap-BM').value = napToEdit.BM || '';
    editingNapId = id;
    document.getElementById('cancel-nap-btn').style.display = 'inline-block';
    showToast('Editing measurement...');
}

function cancelEditNap() {
    editingNapId = null;
    document.getElementById('nap-form').reset();
    document.getElementById('cancel-nap-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteNap(id) {
    if (confirm('Are you sure you want to delete this measurement entry?')) {
        napBookData = napBookData.filter(n => n.id !== Number(id));
        saveAll();
        showToast('Measurement deleted.');
        fillNapBookTable();
    }
}

// Worker Manager
function renderWorkerManager() {
    const appContent = document.getElementById('app-content');
    const totalProduction = workerProduction.reduce((sum, wp) => sum + parseFloat(wp.amount || 0), 0);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Shop Worker</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Production Entry</h3>
            <form id="production-form" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium">Worker Name</label><input type="text" id="worker-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Date</label><input type="date" id="production-date" class="form-input" value="${todayYMD()}" required></div>
                </div>
                <div><label class="block text-sm font-medium">Item Description</label><input type="text" id="production-notes" class="form-input" placeholder="e.g., 2 Suits stitched" required></div>
                <div><label class="block text-sm font-medium">Amount (₹)</label><input type="number" id="production-amount" class="form-input" required></div>
                <button type="submit" class="btn btn-primary">Save Production</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">Production History</h3>
                <input type="text" id="production-search" class="form-input w-48" placeholder="Search..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Worker</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="production-tbody"></tbody>
                    <tfoot id="production-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('production-form').addEventListener('submit', handleProductionSubmit);
    document.getElementById('production-search').addEventListener('input', fillProductionTable);
    fillProductionTable();
}

function handleProductionSubmit(e) {
    e.preventDefault();
    const newProduction = {
        id: editingProductionId || uid(),
        workerName: document.getElementById('worker-name').value,
        date: document.getElementById('production-date').value,
        notes: document.getElementById('production-notes').value,
        amount: parseFloat(document.getElementById('production-amount').value)
    };
    if (editingProductionId) {
        workerProduction = workerProduction.map(wp => wp.id === editingProductionId ? newProduction : wp);
        showToast('Production entry updated!');
        editingProductionId = null;
    } else {
        workerProduction.push(newProduction);
        showToast('Production entry saved!');
    }
    saveAll();
    document.getElementById('production-form').reset();
    fillProductionTable();
}

function fillProductionTable() {
    const tbody = document.getElementById('production-tbody');
    const tfoot = document.getElementById('production-tfoot');
    const searchValue = document.getElementById('production-search').value.toLowerCase();
    const filteredProduction = workerProduction.filter(wp =>
        wp.workerName.toLowerCase().includes(searchValue) || wp.notes.toLowerCase().includes(searchValue)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalFilteredAmount = filteredProduction.reduce((sum, wp) => sum + wp.amount, 0);

    const rows = filteredProduction.map(wp => `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(wp.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(wp.workerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(wp.notes)}</td>
            <td class="py-2 px-3 border-b">₹${wp.amount.toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editProduction('${wp.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteProduction('${wp.id}')">Del</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="5" class="py-4 text-center text-gray-500">No production entries found.</td></tr>`;
    tfoot.innerHTML = `<tr><td colspan="3" class="py-2 px-3 font-bold text-right">Total:</td><td class="py-2 px-3 font-bold">₹${totalFilteredAmount.toFixed(2)}</td><td></td></tr>`;
}

function editProduction(id) {
    const productionToEdit = workerProduction.find(wp => wp.id === Number(id));
    if (!productionToEdit) {
        showToast('Production entry not found!');
        return;
    }
    document.getElementById('worker-name').value = productionToEdit.workerName;
    document.getElementById('production-date').value = productionToEdit.date;
    document.getElementById('production-notes').value = productionToEdit.notes;
    document.getElementById('production-amount').value = productionToEdit.amount;
    editingProductionId = id;
    showToast('Editing production entry...');
}

function deleteProduction(id) {
    if (confirm('Are you sure you want to delete this production entry?')) {
        workerProduction = workerProduction.filter(wp => wp.id !== Number(id));
        saveAll();
        showToast('Production entry deleted.');
        fillProductionTable();
    }
}

// Market Estimator
function renderMarketEstimator() {
    const appContent = document.getElementById('app-content');
    const totalMarketValue = marketItems.reduce((sum, item) => sum + (parseFloat(item.price || 0) * parseInt(item.quantity || 0)), 0);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Market Budget</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Item</h3>
            <form id="market-form" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium">Item Name</label><input type="text" id="market-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Price (₹)</label><input type="number" id="market-price" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Quantity</label><input type="number" id="market-quantity" class="form-input" required></div>
                    <div><label class="block text-sm font-medium">Date</label><input type="date" id="market-date" class="form-input" value="${todayYMD()}" required></div>
                </div>
                <div><label class="block text-sm font-medium">Notes</label><textarea id="market-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary">Save Item</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Item List</h3>
            <div class="flex justify-between items-center mb-4">
                <input type="text" id="market-search" class="form-input w-48" placeholder="Search items..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Price</th><th class="py-2 px-3 border-b">Quantity</th><th class="py-2 px-3 border-b">Total</th><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="market-tbody"></tbody>
                    <tfoot id="market-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('market-form').addEventListener('submit', handleMarketSubmit);
    document.getElementById('market-search').addEventListener('input', fillMarketTable);
    fillMarketTable();
}

function handleMarketSubmit(e) {
    e.preventDefault();
    const newItem = {
        id: editingEstimatorId || uid(),
        name: document.getElementById('market-name').value,
        price: parseFloat(document.getElementById('market-price').value),
        quantity: parseInt(document.getElementById('market-quantity').value),
        date: document.getElementById('market-date').value,
        notes: document.getElementById('market-notes').value
    };
    if (editingEstimatorId) {
        marketItems = marketItems.map(item => item.id === editingEstimatorId ? newItem : item);
        showToast('Item updated!');
        editingEstimatorId = null;
    } else {
        marketItems.push(newItem);
        showToast('Item saved!');
    }
    saveAll();
    document.getElementById('market-form').reset();
    fillMarketTable();
}

function fillMarketTable() {
    const tbody = document.getElementById('market-tbody');
    const tfoot = document.getElementById('market-tfoot');
    const searchValue = document.getElementById('market-search').value.toLowerCase();
    const filteredItems = marketItems.filter(item =>
        item.name.toLowerCase().includes(searchValue) || item.notes.toLowerCase().includes(searchValue)
    ).sort((a, b) => new Date(b.date) - new Date(a.date));

    const totalFilteredValue = filteredItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const rows = filteredItems.map(item => `
        <tr>
            <td class="py-2 px-3 border-b">${escapeHtml(item.name)}</td>
            <td class="py-2 px-3 border-b">₹${item.price.toFixed(2)}</td>
            <td class="py-2 px-3 border-b">${item.quantity}</td>
            <td class="py-2 px-3 border-b">₹${(item.price * item.quantity).toFixed(2)}</td>
            <td class="py-2 px-3 border-b">${toYMD(item.date)}</td>
            <td class="py-2 px-3 border-b">
                <button class="small-btn ghost" onclick="editMarketItem('${item.id}')">Edit</button>
                <button class="small-btn ghost" onclick="deleteMarketItem('${item.id}')">Del</button>
            </td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="6" class="py-4 text-center text-gray-500">No market items found.</td></tr>`;
    tfoot.innerHTML = `<tr><td colspan="3" class="py-2 px-3 font-bold text-right">Total:</td><td class="py-2 px-3 font-bold">₹${totalFilteredValue.toFixed(2)}</td><td></td></tr>`;
}

function editMarketItem(id) {
    const itemToEdit = marketItems.find(item => item.id === Number(id));
    if (!itemToEdit) {
        showToast('Item not found!');
        return;
    }
    document.getElementById('market-name').value = itemToEdit.name;
    document.getElementById('market-price').value = itemToEdit.price;
    document.getElementById('market-quantity').value = itemToEdit.quantity;
    document.getElementById('market-date').value = itemToEdit.date;
    document.getElementById('market-notes').value = itemToEdit.notes;
    editingEstimatorId = id;
    showToast('Editing market item...');
}

function deleteMarketItem(id) {
    if (confirm('Are you sure you want to delete this market item?')) {
        marketItems = marketItems.filter(item => item.id !== Number(id));
        saveAll();
        showToast('Market item deleted.');
        fillMarketTable();
    }
}

// Backup/Restore
function renderBackupRestore() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Backup & Restore</h2>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Backup Data</h3>
            <p class="mb-4">Click the button below to download a backup of all your data as a JSON file.</p>
            <button class="btn btn-primary" onclick="backupData()">Download Backup</button>
            <h3 class="text-xl font-semibold mt-8 mb-3">Restore Data</h3>
            <p class="mb-4">Upload a backup file to restore your data. <strong>Warning:</strong> This will overwrite all your current data!</p>
            <input type="file" id="restore-file" accept=".json" class="mb-2">
            <button class="btn btn-primary" onclick="restoreData()">Restore from File</button>
        </div>
    `;
    document.getElementById('restore-file').addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
            document.getElementById('restore-data-btn').disabled = false;
        } else {
            document.getElementById('restore-data-btn').disabled = true;
        }
    });
}

function backupData() {
    const data = {
        orders,
        customerData,
        reminders,
        expenses,
        investments,
        workerProduction,
        napBookData,
        alertSettings,
        alterations,
        marketItems
    };
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], {
        type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ns_app_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup downloaded successfully!');
}

function restoreData() {
    if (!confirm('Are you sure you want to restore? This will overwrite all existing data.')) {
        return;
    }
    const fileInput = document.getElementById('restore-file');
    const file = fileInput.files[0];
    if (!file) {
        showToast('Please select a file to restore.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const restoredData = JSON.parse(event.target.result);
            if (restoredData) {
                orders = restoredData.orders || [];
                customerData = restoredData.customerData || {};
                reminders = restoredData.reminders || [];
                expenses = restoredData.expenses || [];
                investments = restoredData.investments || [];
                workerProduction = restoredData.workerProduction || [];
                napBookData = restoredData.napBookData || [];
                alertSettings = restoredData.alertSettings || {};
                alterations = restoredData.alterations || [];
                marketItems = restoredData.marketItems || [];
                saveAll();
                showToast('Data restored successfully!');
                navigateToTab('dashboard');
            }
        } catch (e) {
            showToast('Invalid file format. Please upload a valid JSON backup file.');
        }
    };
    reader.readAsText(file);
}

// Settings (Placeholder)
function renderSettings() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Settings</h2>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">General Settings</h3>
            <p class="text-gray-600">This section is for future settings, like theme customization or currency options.</p>
        </div>
    `;
}

// Tab switching logic
const tabs = {
    'dashboard': renderDashboard,
    'orders': renderOrdersTable,
    'new-order': renderNewOrderForm,
    'alterations': renderAlterationsForm,
    'payments': renderPayments,
    'reminders': renderReminders,
    'alerts': renderAlerts,
    'ai-suggestions': renderAISuggestions,
    'customer-profiles': renderCustomerProfiles,
    'nap-book': renderNapBook,
    'worker-manager': renderWorkerManager,
    'market-estimator': renderMarketEstimator,
    'backup-restore': renderBackupRestore,
    'settings': renderSettings,
};

let activeTab = 'dashboard';

function navigateToTab(tabId, subView = null) {
    if (tabId && tabs[tabId]) {
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        const newTab = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
        if (newTab) {
            newTab.classList.add('active');
        }
        activeTab = tabId;
        tabs[activeTab]();

        if (subView === 'expense') {
            showExpenseLedger();
        } else if (subView === 'income') {
            // No need to do anything specific, payments tab defaults to showing expense ledger
            // We can add a function to show income if we implement that.
        }
    }
}

document.getElementById('nav-header').addEventListener('click', (event) => {
    const tab = event.target.closest('.nav-tab');
    if (tab) {
        const tabId = tab.dataset.tab;
        if (tabId) {
            navigateToTab(tabId);
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadAll();
    navigateToTab(activeTab);
});