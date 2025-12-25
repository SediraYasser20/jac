// JAC Service Center Management System - Main Application

// Auto-detect API base URL based on current location
const getApiBase = () => {
    const path = window.location.pathname;
    const parts = path.split('/').filter(p => p);
    // If we're in a subdirectory (e.g., /q/), use that, otherwise use root
    const base = parts.length > 0 && !parts[0].endsWith('.html') ? `/${parts[0]}` : '';
    return `${window.location.origin}${base}/api`;
};

const API_BASE = getApiBase();

// App State
const AppState = {
    currentPage: 'dashboard',
    user: null,
    data: {}
};

// API Helper
const API = {
    async request(endpoint, options = {}) {
        try {
            const response = await fetch(`${API_BASE}/${endpoint}`, options);
            const contentType = response.headers.get("content-type");

            if (contentType && contentType.indexOf("application/json") !== -1) {
                const data = await response.json();
                if (!response.ok) {
                    return { success: false, error: data.error || data.message || `Server error: ${response.status}` };
                }
                return data;
            } else {
                const text = await response.text();
                if (!response.ok) {
                    return { success: false, error: `Server error (${response.status}): ${text.substring(0, 100)}` };
                }
                return { success: true, message: text };
            }
        } catch (error) {
            console.error('API Request Error:', error);
            return { success: false, error: 'Network error or server is unreachable' };
        }
    },

    async get(endpoint) {
        return this.request(endpoint);
    },

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    },

    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    },

    async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    }
};

// Global Search Helper
window.filterTable = (term, tableId) => {
    term = term.toLowerCase();
    const rows = document.querySelectorAll(`#${tableId} tbody tr`);
    rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
};

// Modal Manager
const Modal = {
    overlay: null,
    modal: null,
    title: null,
    body: null,

    init() {
        this.overlay = document.getElementById('modalOverlay');
        this.modal = document.getElementById('modal');
        this.title = document.getElementById('modalTitle');
        this.body = document.getElementById('modalBody');

        document.getElementById('modalClose').addEventListener('click', () => this.close());
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) this.close();
        });
    },

    open(title, content) {
        this.title.textContent = title;
        this.body.innerHTML = content;
        this.overlay.classList.add('active');
    },

    close() {
        this.overlay.classList.remove('active');
    }
};

// Toast Notifications
const Toast = {
    show(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? 'linear-gradient(135deg, #10B981, #34D399)' :
                type === 'error' ? 'linear-gradient(135deg, #EF4444, #F87171)' :
                    'linear-gradient(135deg, #4F46E5, #6366F1)'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 0.75rem;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
        `;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// Page Router
const Router = {
    pages: {},

    register(name, renderFn) {
        this.pages[name] = renderFn;
    },

    async navigate(pageName) {
        const page = this.pages[pageName];
        if (!page) {
            console.error(`Page ${pageName} not found`);
            return;
        }

        AppState.currentPage = pageName;

        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === pageName) {
                item.classList.add('active');
            }
        });

        // Update Breadcrumbs
        const breadcrumbs = document.getElementById('breadcrumbs');
        if (breadcrumbs) {
            let html = '<a href="#" onclick="Router.navigate(\'dashboard\')">Home</a>';

            // Map pages to titles/parents
            const pageMap = {
                'dashboard': { title: 'Dashboard' },
                'products': { title: 'Products' },
                'stock-movements': { title: 'Stock Movements', parent: 'products' },
                'services': { title: 'Services' },
                'clients': { title: 'Clients' },
                'invoices': { title: 'Invoices' },
                'create-invoice': { title: 'New Invoice', parent: 'invoices' },
                'view-invoice': { title: 'View Invoice', parent: 'invoices' },
                'payments': { title: 'Payments' },
                'bank': { title: 'Financial' },
                'reports': { title: 'Reports' }
            };

            const info = pageMap[pageName.split('?')[0]] || { title: pageName };

            if (info.parent) {
                const parentInfo = pageMap[info.parent];
                html += ` <span class="separator">/</span> <a href="#" onclick="Router.navigate('${info.parent}')">${parentInfo.title}</a>`;
            }

            if (pageName !== 'dashboard') {
                html += ` <span class="separator">/</span> <span class="current">${info.title}</span>`;
            }

            breadcrumbs.innerHTML = html;
        }

        // Render page
        const container = document.getElementById('pageContainer');
        container.innerHTML = '<div class="loading">Loading...</div>';

        try {
            const content = typeof page === 'function' ? await page() : await page.render();
            container.innerHTML = content;
            if (page.init) await page.init();

            container.classList.add('animate-slide-in');
            setTimeout(() => container.classList.remove('animate-slide-in'), 400);
        } catch (error) {
            console.error('Error rendering page:', error);
            container.innerHTML = '<div class="error">Error loading page</div>';
        }
    }
};

// ==================== DASHBOARD PAGE ====================
Router.register('dashboard', async () => {
    const data = await API.get('dashboard');
    const stats = data.data || {};

    return `
        <div class="page-header">
            <h1 class="page-title">Dashboard</h1>
            <p class="page-subtitle">Welcome to JAC Service Center Management System</p>
        </div>
        
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Today's Revenue</h3>
                        <div class="kpi-value">${parseFloat(stats.today_revenue || 0).toLocaleString()} DZD</div>
                    </div>
                    <div class="kpi-icon success">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke="currentColor" stroke-width="2"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-footer">
                    <span class="kpi-trend up">↑ 12%</span>
                    <span style="color: var(--gray-500)">vs yesterday</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Monthly Revenue</h3>
                        <div class="kpi-value">${parseFloat(stats.monthly_revenue || 0).toLocaleString()} DZD</div>
                    </div>
                    <div class="kpi-icon primary">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" fill="currentColor"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-footer">
                    <span class="kpi-trend up">↑ 8%</span>
                    <span style="color: var(--gray-500)">vs last month</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Pending Invoices</h3>
                        <div class="kpi-value">${stats.pending_invoices_count || 0}</div>
                    </div>
                    <div class="kpi-icon warning">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="currentColor"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-footer">
                    <span style="color: var(--gray-400)">Amount: ${parseFloat(stats.pending_invoices_amount || 0).toLocaleString()} DZD</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Low Stock Alerts</h3>
                        <div class="kpi-value">${stats.low_stock_count || 0}</div>
                    </div>
                    <div class="kpi-icon danger">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" fill="currentColor"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-footer">
                    <span style="color: var(--danger-400)">Requires attention</span>
                </div>
            </div>

            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Bank Balance</h3>
                        <div class="kpi-value" style="color: var(--primary)">${parseFloat(stats.bank_balance || 0).toLocaleString()} DZD</div>
                    </div>
                    <div class="kpi-icon primary">
                        <svg viewBox="0 0 24 24" fill="none">
                            <path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z" fill="currentColor"/>
                        </svg>
                    </div>
                </div>
                <div class="kpi-footer">
                    <span style="color: var(--gray-400)">Total Cash on Hand</span>
                </div>
            </div>
        </div>

        <div class="card mt-2">
            <div class="card-header">
                <h2 class="card-title">Quick Actions</h2>
            </div>
            <div class="card-body">
                <div class="flex gap-1">
                    <button class="btn btn-primary" onclick="Router.navigate('create-invoice')">
                        <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                        </svg>
                        New Invoice
                    </button>
                    <button class="btn btn-secondary" onclick="showAddClientModal()">
                        <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                            <path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/>
                        </svg>
                        Add Client
                    </button>
                    <button class="btn btn-secondary" onclick="showAddProductModal()">
                        <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                            <path d="M11 9h2V7h-2v2zm1 11c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-18C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v-6h-2v6z" fill="currentColor"/>
                        </svg>
                        Add Product
                    </button>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Recent Invoices</h2>
                <button class="btn btn-primary btn-sm" onclick="Router.navigate('invoices')">View All</button>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Invoice #</th>
                                <th>Client</th>
                                <th>Date</th>
                                <th>Amount</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${(stats.recent_invoices || []).map(inv => `
                                <tr>
                                    <td><strong>${inv.invoice_number}</strong></td>
                                    <td>${inv.client_name}</td>
                                    <td>${inv.invoice_date}</td>
                                    <td>${parseFloat(inv.total_amount || 0).toLocaleString()} DZD</td>
                                    <td><span class="status-badge ${getStatusClass(inv.status)}">${inv.status}</span></td>
                                </tr>
                            `).join('') || '<tr><td colspan="5" style="text-align: center; color: var(--gray-500);">No recent invoices</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== PRODUCTS PAGE ====================
Router.register('products', async () => {
    const response = await API.get('products');
    const products = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Product Inventory</h1>
                <p class="page-subtitle">Manage JAC vehicle and engine parts</p>
            </div>
            <button class="btn btn-primary" onclick="showAddProductModal()">
                <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                </svg>
                Add Product
            </button>
        </div>
        
        <div class="card">
            <div class="card-header">
                <input type="text" class="search-input" placeholder="Search products..." style="max-width: 400px;" onkeyup="filterTable(this.value, 'productsTable')">
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table id="productsTable">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Product Name</th>
                                <th>Category</th>
                                <th>Stock</th>
                                <th>Cost Price</th>
                                <th>Selling Price</th>
                                <th>Margin</th>
                                <th>Stock Value</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${products.map(p => {
        const costPrice = parseFloat(p.cost_price || 0);
        const sellingPrice = parseFloat(p.unit_price);
        const margin = sellingPrice > 0 ? ((sellingPrice - costPrice) / sellingPrice * 100).toFixed(1) : 0;
        const stockValue = (p.current_stock * sellingPrice).toFixed(2);

        return `
                                    <tr>
                                        <td><strong>${p.product_code}</strong></td>
                                        <td>${p.product_name}</td>
                                        <td>${p.category_name || '-'}</td>
                                        <td><strong>${p.current_stock}</strong> ${p.unit}</td>
                                        <td style="color: var(--danger)">${costPrice.toFixed(2)} DZD</td>
                                        <td style="color: var(--success); font-weight: 600;">${sellingPrice.toFixed(2)} DZD</td>
                                        <td><span class="status-badge ${margin > 30 ? 'success' : margin > 15 ? 'warning' : 'danger'}">${margin}%</span></td>
                                        <td>${stockValue} DZD</td>
                                        <td><span class="status-badge ${getStockStatusClass(p.stock_status)}">${p.stock_status.replace('_', ' ')}</span></td>
                                        <td>
                                            <div class="flex gap-1">
                                                <button class="btn btn-ghost btn-sm" onclick="showEditProductModal(${p.id})">Edit</button>
                                                <button class="btn btn-ghost btn-sm" onclick="adjustStock(${p.id})">Adjust</button>
                                                <button class="btn btn-ghost btn-sm" onclick="Router.navigate('stock-movements?product_id=${p.id}')" title="View History">
                                                    <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" fill="currentColor"/>
                                                    </svg>
                                                </button>
                                                <button class="btn btn-ghost btn-sm" style="color: var(--danger)" onclick="deleteProduct(${p.id})">Delete</button>
                                            </div>
                                        </td>
                                    </tr>
                                `;
    }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== CLIENTS PAGE ====================
Router.register('clients', async () => {
    const response = await API.get('clients');
    const clients = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Clients</h1>
                <p class="page-subtitle">Manage customer information and vehicles</p>
            </div>
            <button class="btn btn-primary" onclick="showAddClientModal()">
                <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                </svg>
                Add Client
            </button>
        </div>
        
        <div class="card">
            <div class="card-header">
                <input type="text" class="search-input" placeholder="Search clients..." style="max-width: 400px;" onkeyup="filterTable(this.value, 'clientsTable')">
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table id="clientsTable">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Client Name</th>
                                <th>Phone</th>
                                <th>Vehicle</th>
                                <th>VIN</th>
                                <th>Warranty</th>
                                <th>Balance</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${clients.map(c => `
                                <tr>
                                    <td><strong>${c.client_code}</strong></td>
                                    <td>${c.first_name} ${c.last_name}</td>
                                    <td>${c.phone}</td>
                                    <td>${c.vehicle_model || '-'}</td>
                                    <td>${c.vehicle_vin || '-'}</td>
                                    <td><span class="status-badge ${getWarrantyStatusClass(c.warranty_status)}">${c.warranty_status}</span></td>
                                    <td>${parseFloat(c.outstanding_balance || 0).toFixed(2)} DZD</td>
                                    <td>
                                        <div class="flex gap-1">
                                            <button class="btn btn-ghost btn-sm" onclick="viewClient(${c.id})">View</button>
                                            <button class="btn btn-ghost btn-sm" onclick="showEditClientModal(${c.id})">Edit</button>
                                            <button class="btn btn-ghost btn-sm" style="color: var(--danger)" onclick="deleteClient(${c.id})">Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== QUOTES PAGE ====================
Router.register('quotes', async () => {
    const response = await API.get('quotes');
    const quotes = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Quotes / Proposals</h1>
                <p class="page-subtitle">Manage commercial proposals</p>
            </div>
            <button class="btn btn-primary" onclick="Router.navigate('create-quote')">
                <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                </svg>
                New Quote
            </button>
        </div>
        
        <div class="card">
            <div class="card-body">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Quote #</th>
                                <th>Client</th>
                                <th>Date</th>
                                <th>Valid Until</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${quotes.map(q => `
                                <tr>
                                    <td><strong>${q.quote_number}</strong></td>
                                    <td>${q.client_name}</td>
                                    <td>${q.quote_date}</td>
                                    <td>${q.valid_until}</td>
                                    <td>${parseFloat(q.total_amount).toLocaleString()} DZD</td>
                                    <td><span class="status-badge ${q.status}">${q.status}</span></td>
                                    <td>
                                        <div class="flex gap-1">
                                            <button class="btn btn-ghost btn-sm" onclick="Router.navigate('view-quote?id=${q.id}')">View</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="7" style="text-align: center; color: var(--gray-500);">No quotes found</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== CREATE QUOTE PAGE ====================
Router.register('create-quote', {
    async render() {
        return `
            <div class="page-header flex-between">
                <div>
                    <h1 class="page-title">Create New Quote</h1>
                    <p class="page-subtitle">Generate a professional proposal</p>
                </div>
                <button class="btn btn-secondary" onclick="Router.navigate('quotes')">Cancel</button>
            </div>

            <div class="invoice-builder-grid">
                <!-- Left Column: Form -->
                <div class="card">
                    <div class="card-body">
                        <form id="createQuoteForm">
                            <div class="grid grid-2 gap-4 mb-4">
                                <div class="form-group">
                                    <label class="form-label">Client *</label>
                                    <div class="flex gap-1">
                                        <select name="client_id" id="clientSelect" class="form-select" required onchange="updateClientInfo(this.value)">
                                            <option value="">Select Client</option>
                                        </select>
                                        <button type="button" class="btn btn-secondary" onclick="showAddClientModal()">+</button>
                                    </div>
                                    <div id="clientInfoDisplay" class="mt-2 text-sm text-gray-500"></div>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Quote Date *</label>
                                    <input type="date" name="quote_date" class="form-input" value="${new Date().toISOString().split('T')[0]}" required>
                                </div>
                            </div>

                            <div class="invoice-items-section mb-4">
                                <div class="flex justify-between items-center mb-3">
                                    <h3 class="font-bold text-gray-700">Items</h3>
                                    <div class="flex gap-1">
                                        <button type="button" class="btn btn-sm btn-secondary" onclick="addItemRow('product')">+ Product</button>
                                        <button type="button" class="btn btn-sm btn-secondary" onclick="addItemRow('service')">+ Service</button>
                                    </div>
                                </div>
                                <div id="invoiceItemsContainer">
                                    <!-- Items will be added here -->
                                </div>
                            </div>

                            <div class="form-group mb-4">
                                <label class="form-label">Notes</label>
                                <textarea name="notes" class="form-textarea" rows="3" placeholder="Additional notes..."></textarea>
                            </div>

                            <button type="submit" class="btn btn-primary w-full">Generate Quote</button>
                        </form>
                    </div>
                </div>

                <!-- Right Column: Summary -->
                <div class="invoice-summary-section">
                    <h3 class="card-title mb-4">Summary</h3>
                    <div class="summary-row">
                        <span>Subtotal</span>
                        <span id="summarySubtotal">0.00 DZD</span>
                    </div>
                    <div class="summary-row">
                        <span>VAT (19%)</span>
                        <span id="summaryTax">0.00 DZD</span>
                    </div>
                    <div class="summary-row total">
                        <span>Total</span>
                        <span id="summaryTotal">0.00 DZD</span>
                    </div>
                </div>
            </div>
        `;
    },

    async init() {
        await loadClients();
        // Initialize with one empty row if needed, or leave empty

        document.getElementById('createQuoteForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                client_id: formData.get('client_id'),
                quote_date: formData.get('quote_date'),
                notes: formData.get('notes'),
                items: []
            };

            // Collect items
            document.querySelectorAll('.item-row').forEach(row => {
                const type = row.dataset.type;
                const select = row.querySelector('.item-select');
                const qty = row.querySelector('.item-qty');
                const price = row.querySelector('.item-price');

                if (select.value) {
                    data.items.push({
                        type: type,
                        id: select.value,
                        name: select.options[select.selectedIndex].text.split(' - ')[0],
                        quantity: parseFloat(qty.value),
                        price: parseFloat(price.value)
                    });
                }
            });

            if (data.items.length === 0) {
                Toast.show('Please add at least one item', 'error');
                return;
            }

            const res = await API.post('quotes', data);
            if (res.success) {
                Toast.show('Quote created successfully', 'success');
                Router.navigate('quotes');
            } else {
                Toast.show(res.error || 'Error creating quote', 'error');
            }
        });
    }
});

// ==================== INVOICES PAGE ====================
Router.register('invoices', async () => {
    const response = await API.get('invoices');
    const invoices = response.data || [];

    // Calculate statistics
    const stats = {
        total: invoices.length,
        draft: invoices.filter(i => i.status === 'draft').length,
        validated: invoices.filter(i => i.status === 'validated').length,
        paid: invoices.filter(i => i.status === 'paid').length,
        totalAmount: invoices.reduce((sum, i) => sum + parseFloat(i.total_amount || 0), 0),
        paidAmount: invoices.reduce((sum, i) => sum + parseFloat(i.paid_amount || 0), 0)
    };

    return `
        <div class="page-header">
            <div class="flex-between" style="margin-bottom: 1.5rem;">
                <div>
                    <h1 class="page-title">Customer Invoices</h1>
                    <p class="page-subtitle">List of customer invoices</p>
                </div>
                <button class="btn btn-primary" onclick="Router.navigate('create-invoice')">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 18px; height: 18px;">
                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                    </svg>
                    New Invoice
                </button>
            </div>
            
            <!-- Statistics Bar -->
            <div class="dolibarr-stats-bar">
                <div class="stat-item">
                    <span class="stat-label">Total</span>
                    <span class="stat-value">${stats.total}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Draft</span>
                    <span class="stat-value stat-draft">${stats.draft}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Validated</span>
                    <span class="stat-value stat-validated">${stats.validated}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Paid</span>
                    <span class="stat-value stat-paid">${stats.paid}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Total Amount</span>
                    <span class="stat-value">${stats.totalAmount.toLocaleString()} DZD</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Paid Amount</span>
                    <span class="stat-value stat-success">${stats.paidAmount.toLocaleString()} DZD</span>
                </div>
            </div>
        </div>
        
        <div class="card dolibarr-card">
            <div class="card-header" style="background: var(--gray-50); padding: 1rem 1.5rem;">
                <div class="flex-between">
                    <input type="text" class="search-input" placeholder="Search by invoice number, client name..." style="max-width: 350px;" onkeyup="filterTable(this.value, 'invoicesTable')">
                    <div class="flex gap-1">
                        <select class="form-select" style="width: auto; padding: 0.5rem 0.75rem;" onchange="filterInvoicesByStatus(this.value)">
                            <option value="">All statuses</option>
                            <option value="draft">Draft</option>
                            <option value="validated">Validated</option>
                            <option value="partially_paid">Partially Paid</option>
                            <option value="paid">Paid</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="card-body" style="padding: 0;">
                <div class="dolibarr-table-container">
                    <table class="dolibarr-table" id="invoicesTable">
                        <thead>
                            <tr>
                                <th style="width: 50px;"></th>
                                <th style="width: 140px;">Ref</th>
                                <th>Customer</th>
                                <th style="width: 120px;">Date</th>
                                <th style="width: 130px; text-align: right;">Total HT</th>
                                <th style="width: 130px; text-align: right;">Total TTC</th>
                                <th style="width: 130px; text-align: right;">Paid</th>
                                <th style="width: 130px; text-align: right;">Remaining</th>
                                <th style="width: 120px; text-align: center;">Status</th>
                                <th style="width: 100px; text-align: center;">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${invoices.length === 0 ? `
                                <tr>
                                    <td colspan="10" style="text-align: center; padding: 3rem; color: var(--gray-400);">
                                        <svg viewBox="0 0 24 24" fill="none" style="width: 48px; height: 48px; margin: 0 auto 1rem; opacity: 0.3;">
                                            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" fill="currentColor"/>
                                        </svg>
                                        <p>No invoices found</p>
                                    </td>
                                </tr>
                            ` : invoices.map(inv => {
        const totalHT = parseFloat(inv.subtotal || 0);
        const totalTTC = parseFloat(inv.total_amount || 0);
        const paid = parseFloat(inv.paid_amount || 0);
        const remaining = parseFloat(inv.balance_due || 0);

        return `
                                <tr class="invoice-row" data-status="${inv.status}">
                                    <td style="text-align: center;">
                                        <input type="checkbox" class="invoice-checkbox" value="${inv.id}">
                                    </td>
                                    <td>
                                        <a href="#" onclick="viewInvoice(${inv.id}); return false;" class="invoice-ref">
                                            ${inv.invoice_number}
                                        </a>
                                    </td>
                                    <td>
                                        <div class="client-info">
                                            <strong>${inv.client_name}</strong>
                                        </div>
                                    </td>
                                    <td>${inv.invoice_date}</td>
                                    <td style="text-align: right; font-weight: 500;">${totalHT.toLocaleString()} DZD</td>
                                    <td style="text-align: right; font-weight: 600; color: var(--gray-900);">${totalTTC.toLocaleString()} DZD</td>
                                    <td style="text-align: right; color: var(--success);">${paid.toLocaleString()} DZD</td>
                                    <td style="text-align: right; ${remaining > 0 ? 'color: var(--danger); font-weight: 600;' : ''}">${remaining.toLocaleString()} DZD</td>
                                    <td style="text-align: center;">
                                        <span class="dolibarr-status-badge status-${inv.status}">
                                            ${inv.status === 'draft' ? 'Draft' :
                inv.status === 'validated' ? 'Validated (unpaid)' :
                    inv.status === 'partially_paid' ? 'Partially paid' :
                        inv.status === 'paid' ? 'Paid' : inv.status}
                                        </span>
                                    </td>
                                    <td style="text-align: center;">
                                        <div class="dolibarr-actions">
                                            <button class="action-btn" onclick="viewInvoice(${inv.id})" title="View">
                                                <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" fill="currentColor"/>
                                                </svg>
                                            </button>
                                            ${inv.status === 'draft' ? `
                                            <button class="action-btn action-validate" onclick="validateInvoice(${inv.id})" title="Validate">
                                                <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor"/>
                                                </svg>
                                            </button>
                                            ` : ''}
                                            ${inv.status !== 'draft' && remaining > 0 ? `
                                            <button class="action-btn action-payment" onclick="recordPayment(${inv.id})" title="Record Payment">
                                                <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                    <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" fill="currentColor"/>
                                                </svg>
                                            </button>
                                            ` : ''}
                                            <button class="action-btn action-delete" onclick="deleteInvoice(${inv.id})" title="Delete">
                                                <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/>
                                                </svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `}).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== CREATE INVOICE PAGE ====================
Router.register('create-invoice', {
    async render() {
        return `
            <div class="page-header">
                <div class="flex-between">
                    <div>
                        <h1 class="page-title">New Invoice</h1>
                        <p class="page-subtitle">Create a new customer invoice</p>
                    </div>
                    <button class="btn btn-secondary" onclick="Router.navigate('invoices')">
                        <svg viewBox="0 0 24 24" fill="none" style="width: 18px; height: 18px;">
                            <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/>
                        </svg>
                        Back to list
                    </button>
                </div>
            </div>

            <form id="createInvoiceForm" class="dolibarr-form">
                <div class="card dolibarr-card mb-2">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h3 class="card-title">Main Information</h3>
                    </div>
                    <div class="card-body">
                        <div class="grid grid-2 gap-4">
                            <div class="form-group">
                                <label class="form-label">Customer *</label>
                                <div class="flex gap-1">
                                    <select id="clientSelect" name="client_id" class="form-select" required style="flex: 1;">
                                        <option value="">Select a customer...</option>
                                    </select>
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="showAddClientModal()" title="Add new client">+</button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Date *</label>
                                <input type="date" name="invoice_date" class="form-input" value="${new Date().toISOString().split('T')[0]}" required>
                            </div>
                        </div>
                        <div class="grid grid-2 gap-4 mt-2">
                            <div class="form-group">
                                <label class="form-label">Payment Terms</label>
                                <select name="payment_terms" class="form-select">
                                    <option value="immediate">Immediate</option>
                                    <option value="30_days">30 Days</option>
                                    <option value="60_days">60 Days</option>
                                    <option value="received">Received</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Payment Method</label>
                                <select name="payment_method" class="form-select">
                                    <option value="cash">Cash</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                    <option value="check">Check</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="card dolibarr-card mb-2">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h3 class="card-title">Add Lines</h3>
                    </div>
                    <div class="card-body">
                        <div class="flex gap-1 items-end mb-4" style="background: #f8f9fa; padding: 1rem; border-radius: 6px; border: 1px solid var(--gray-200);">
                            <div style="flex: 2;">
                                <label class="form-label">Product or Service</label>
                                <select id="itemSelect" class="form-select">
                                    <option value="">Search for a product or service...</option>
                                </select>
                            </div>
                            <div style="flex: 1;">
                                <button type="button" class="btn btn-primary w-full" id="addItemBtn">
                                    Add Line
                                </button>
                            </div>
                            <div style="flex: 1;">
                                <button type="button" class="btn btn-secondary w-full" onclick="window.showCustomItemModal()">
                                    Free Text
                                </button>
                            </div>
                        </div>

                        <div class="dolibarr-table-container">
                            <table class="dolibarr-table" id="invoiceLinesTable">
                                <thead>
                                    <tr>
                                        <th>Description</th>
                                        <th style="width: 120px; text-align: right;">Unit Price (HT)</th>
                                        <th style="width: 80px; text-align: center;">Qty</th>
                                        <th style="width: 80px; text-align: center;">TVA</th>
                                        <th style="width: 120px; text-align: right;">Total (HT)</th>
                                        <th style="width: 50px;"></th>
                                    </tr>
                                </thead>
                                <tbody id="invoiceItemsList">
                                    <!-- Lines will be added here -->
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div class="flex-between items-start gap-4">
                    <div class="card dolibarr-card" style="flex: 1;">
                        <div class="card-body">
                            <label class="form-label">Public Note</label>
                            <textarea name="notes" class="form-textarea" rows="3" placeholder="Notes visible on invoice..."></textarea>
                        </div>
                    </div>
                    
                    <div class="card dolibarr-card" style="width: 350px;">
                        <div class="card-body">
                            <div class="summary-row">
                                <span>Total HT</span>
                                <span id="invSubtotal">0.00 DZD</span>
                            </div>
                            <div class="summary-row">
                                <div class="flex items-center gap-1">
                                    <input type="checkbox" id="useTvaCheckbox" checked>
                                    <span>Total TVA (19%)</span>
                                </div>
                                <span id="invTax">0.00 DZD</span>
                            </div>
                            <div class="summary-row total" style="border-top: 2px solid var(--gray-300); padding-top: 1rem; margin-top: 1rem;">
                                <span>Total TTC</span>
                                <span id="invTotal">0.00 DZD</span>
                            </div>
                            
                            <button type="submit" class="btn btn-primary w-full mt-2" style="padding: 1rem; font-size: 1rem;">
                                Create Draft
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        `;
    },

    async init() {
        const [clientsRes, productsRes, servicesRes] = await Promise.all([
            API.get('clients'),
            API.get('products'),
            API.get('services')
        ]);

        const clients = clientsRes.data || [];
        const products = productsRes.data || [];
        const services = servicesRes.data || [];

        const itemSelect = document.getElementById('itemSelect');
        itemSelect.innerHTML = `
            <option value="">Search for a product or service...</option>
            <optgroup label="Products">
                ${products.map(p => `<option value="${p.id}" data-type="product" data-price="${p.unit_price}">${p.product_code} - ${p.product_name} (${p.current_stock} in stock)</option>`).join('')}
            </optgroup>
            <optgroup label="Services">
                ${services.map(s => `<option value="${s.id}" data-type="service" data-price="${s.labor_cost}">${s.service_code} - ${s.service_name}</option>`).join('')}
            </optgroup>
        `;

        const clientSelect = document.getElementById('clientSelect');
        clientSelect.innerHTML = `
            <option value="">Select a customer...</option>
            ${clients.map(c => `<option value="${c.id}">${c.first_name} ${c.last_name} (${c.phone})</option>`).join('')}
        `;

        let items = [];
        let useTva = true;
        const taxRate = 19;

        const renderItems = () => {
            const container = document.getElementById('invoiceItemsList');
            if (!container) return;

            if (items.length === 0) {
                container.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align: center; padding: 2rem; color: var(--gray-400);">
                            No lines added yet.
                        </td>
                    </tr>
                `;
            } else {
                container.innerHTML = items.map((item, index) => `
                    <tr>
                        <td>
                            <strong>${item.name}</strong>
                            <div style="font-size: 0.75rem; color: var(--gray-500);">${item.type.toUpperCase()}</div>
                        </td>
                        <td style="text-align: right;">
                            <input type="number" class="form-input" style="width: 100px; text-align: right; padding: 0.25rem;" 
                                   value="${item.price}" step="0.01" 
                                   onchange="window.updateInvoiceItemPrice(${index}, this.value)">
                        </td>
                        <td style="text-align: center;">
                            <input type="number" class="form-input" style="width: 60px; text-align: center; padding: 0.25rem;" 
                                   value="${item.quantity}" min="1" 
                                   onchange="window.updateInvoiceItemQty(${index}, this.value)">
                        </td>
                        <td style="text-align: center; color: var(--gray-500);">${useTva ? taxRate + '%' : '0%'}</td>
                        <td style="text-align: right; font-weight: 600;">${(item.price * item.quantity).toLocaleString()} DZD</td>
                        <td style="text-align: center;">
                            <button type="button" class="action-btn action-delete" onclick="window.removeInvoiceItemPage(${index})">
                                <svg viewBox="0 0 24 24" fill="none" style="width: 14px; height: 14px;">
                                    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/>
                                </svg>
                            </button>
                        </td>
                    </tr>
                `).join('');
            }
            updateTotals();
        };

        const updateTotals = () => {
            const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            const tax = useTva ? subtotal * (taxRate / 100) : 0;
            const total = subtotal + tax;

            document.getElementById('invSubtotal').textContent = `${subtotal.toLocaleString()} DZD`;
            document.getElementById('invTax').textContent = `${tax.toLocaleString()} DZD`;
            document.getElementById('invTotal').textContent = `${total.toLocaleString()} DZD`;
        };

        window.updateInvoiceItemQty = (index, qty) => {
            items[index].quantity = parseInt(qty) || 1;
            renderItems();
        };

        window.updateInvoiceItemPrice = (index, price) => {
            items[index].price = parseFloat(price) || 0;
            renderItems();
        };

        window.removeInvoiceItemPage = (index) => {
            items.splice(index, 1);
            renderItems();
        };

        window.showCustomItemModal = () => {
            Modal.open('Add Custom Line', `
                <form id="customItemForm" class="form">
                    <div class="form-group">
                        <label class="form-label">Description *</label>
                        <input type="text" id="customItemName" class="form-input" required placeholder="e.g., Special labor, Extra parts...">
                    </div>
                    <div class="grid grid-2 gap-4">
                        <div class="form-group">
                            <label class="form-label">Unit Price (HT) *</label>
                            <input type="number" id="customItemPrice" class="form-input" step="0.01" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Quantity *</label>
                            <input type="number" id="customItemQty" class="form-input" value="1" min="1" required>
                        </div>
                    </div>
                    <div class="flex gap-1 mt-2">
                        <button type="submit" class="btn btn-primary">Add Line</button>
                        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
                    </div>
                </form>
            `);

            document.getElementById('customItemForm').addEventListener('submit', (e) => {
                e.preventDefault();
                items.push({
                    type: 'custom',
                    id: null,
                    name: document.getElementById('customItemName').value,
                    price: parseFloat(document.getElementById('customItemPrice').value),
                    quantity: parseInt(document.getElementById('customItemQty').value)
                });
                renderItems();
                Modal.close();
            });
        };

        document.getElementById('addItemBtn').onclick = () => {
            const option = itemSelect.selectedOptions[0];
            if (!option || !option.value) return;

            const type = option.dataset.type;
            const id = option.value;
            let item;

            if (type === 'product') {
                const p = products.find(x => x.id == id);
                item = { type: 'product', id: p.id, name: p.product_name, price: parseFloat(p.unit_price), quantity: 1 };
            } else {
                const s = services.find(x => x.id == id);
                item = { type: 'service', id: s.id, name: s.service_name, price: parseFloat(s.labor_cost), quantity: 1 };
            }

            items.push(item);
            renderItems();
            itemSelect.value = '';
        };

        document.getElementById('useTvaCheckbox').onchange = (e) => {
            useTva = e.target.checked;
            renderItems();
        };

        document.getElementById('createInvoiceForm').onsubmit = async (e) => {
            e.preventDefault();
            if (items.length === 0) {
                Toast.show('Please add at least one line', 'warning');
                return;
            }

            const formData = new FormData(e.target);
            const data = {
                client_id: formData.get('client_id'),
                invoice_date: formData.get('invoice_date'),
                payment_terms: formData.get('payment_terms'),
                payment_method: formData.get('payment_method'),
                notes: formData.get('notes'),
                items: items,
                use_tva: useTva
            };

            const result = await API.post('invoices', data);
            if (result.success) {
                Toast.show('Invoice created successfully!', 'success');
                Router.navigate('invoices');
            } else {
                Toast.show(result.error, 'error');
            }
        };

        renderItems();
    }
});

// Helper functions for Dolibarr UI
window.filterInvoicesByStatus = (status) => {
    const rows = document.querySelectorAll('.invoice-row');
    rows.forEach(row => {
        if (!status || row.dataset.status === status) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
};

window.recordPayment = (id) => {
    // Find invoice data from the table or fetch it
    const row = document.querySelector(`.invoice-row:has(input[value="${id}"])`);
    if (row) {
        // We can extract the balance from the table or just fetch it to be sure
        API.get(`invoices/${id}`).then(res => {
            if (res.success) {
                showRecordPaymentModal(id, res.data.balance_due);
            }
        });
    }
};


// ==================== PAYMENTS PAGE ====================
Router.register('payments', async () => {
    const response = await API.get('payments');
    const payments = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Payments</h1>
                <p class="page-subtitle">Track customer payments and transactions</p>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header">
                <input type="text" class="search-input" placeholder="Search payments..." style="max-width: 400px;" onkeyup="filterTable(this.value, 'paymentsTable')">
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table id="paymentsTable">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Invoice</th>
                                <th>Client</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Reference</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${payments.map(p => `
                                <tr>
                                    <td>${p.payment_date}</td>
                                    <td><strong>${p.invoice_number}</strong></td>
                                    <td>${p.client_name}</td>
                                    <td>${parseFloat(p.amount).toFixed(2)} DZD</td>
                                    <td><span class="status-badge info">${p.payment_method}</span></td>
                                    <td>${p.reference_number || '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== FINANCIAL / BANK PAGE ====================
Router.register('bank', async () => {
    const response = await API.get('bank');
    const transactions = response.data || [];

    // Calculate summary
    const income = transactions.filter(t => t.transaction_type === 'income').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const expense = transactions.filter(t => t.transaction_type === 'expense').reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const balance = income - expense;

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Financial Management</h1>
                <p class="page-subtitle">Track income, expenses, and bank balance</p>
            </div>
            <div class="flex gap-1">
                <button class="btn btn-success" onclick="showAddTransactionModal('income')">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                    </svg>
                    Record Income
                </button>
                <button class="btn btn-danger" onclick="showAddTransactionModal('expense')">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                    </svg>
                    Record Expense
                </button>
            </div>
        </div>

        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Total Income</h3>
                        <div class="kpi-value" style="color: var(--success)">${income.toLocaleString()} DZD</div>
                    </div>
                </div>
            </div>
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Total Expenses</h3>
                        <div class="kpi-value" style="color: var(--danger)">${expense.toLocaleString()} DZD</div>
                    </div>
                </div>
            </div>
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-info">
                        <h3>Current Balance</h3>
                        <div class="kpi-value" style="color: var(--primary)">${balance.toLocaleString()} DZD</div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h2 class="card-title">Transaction History</h2>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Type</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transactions.map(t => `
                                <tr>
                                    <td>${t.transaction_date}</td>
                                    <td>
                                        <span class="status-badge ${t.transaction_type === 'income' ? 'success' : 'danger'}">
                                            ${t.transaction_type.toUpperCase()}
                                        </span>
                                    </td>
                                    <td>${t.category}</td>
                                    <td>${t.description}</td>
                                    <td style="font-weight: 600; color: ${t.transaction_type === 'income' ? 'var(--success)' : 'var(--danger)'}">
                                        ${t.transaction_type === 'income' ? '+' : '-'}${parseFloat(t.amount).toLocaleString()} DZD
                                    </td>
                                    <td>${t.payment_method || '-'}</td>
                                    <td>
                                        ${!t.payment_transaction_id ? `
                                            <button class="btn btn-ghost btn-sm" style="color: var(--danger)" onclick="deleteTransaction(${t.id})">Delete</button>
                                        ` : '<span style="font-size: 0.8rem; color: var(--gray-400)">Linked to Invoice</span>'}
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="7" style="text-align: center; color: var(--gray-500);">No transactions found</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});

// ==================== REPORTS PAGE ====================
Router.register('reports', async () => {
    // Default dates (current month)
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Reports & Analytics</h1>
                <p class="page-subtitle">Business intelligence and performance metrics</p>
            </div>
        </div>

        <div class="card mb-2">
            <div class="card-body">
                <div class="flex gap-1 items-end">
                    <div class="form-group mb-0" style="flex: 1;">
                        <label class="form-label">From</label>
                        <input type="date" id="reportFrom" class="form-input" value="${firstDay}">
                    </div>
                    <div class="form-group mb-0" style="flex: 1;">
                        <label class="form-label">To</label>
                        <input type="date" id="reportTo" class="form-input" value="${lastDay}">
                    </div>
                    <button class="btn btn-primary" onclick="loadReports()">Update Reports</button>
                </div>
            </div>
        </div>

        <div class="grid grid-2 gap-4">
            <!-- Sales Report -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Top Products</h3>
                </div>
                <div class="card-body" id="topProductsReport">
                    <div class="loading">Loading...</div>
                </div>
            </div>

            <!-- Services Report -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Top Services</h3>
                </div>
                <div class="card-body" id="topServicesReport">
                    <div class="loading">Loading...</div>
                </div>
            </div>
        </div>

        <div class="card mt-2">
            <div class="card-header">
                <h3 class="card-title">Revenue Overview</h3>
            </div>
            <div class="card-body" id="revenueReport">
                <div class="loading">Loading...</div>
            </div>
        </div>
    `;
});

window.loadReports = async () => {
    const from = document.getElementById('reportFrom').value;
    const to = document.getElementById('reportTo').value;

    const res = await API.get(`reports/0/sales?from=${from}&to=${to}`);
    if (res.success) {
        const data = res.data;

        // Top Products
        document.getElementById('topProductsReport').innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th style="text-align: right;">Qty</th>
                            <th style="text-align: right;">Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.top_products.map(p => `
                            <tr>
                                <td>${p.product_name}</td>
                                <td style="text-align: right;">${p.quantity}</td>
                                <td style="text-align: right; font-weight: 600;">${parseFloat(p.revenue).toLocaleString()} DZD</td>
                            </tr>
                        `).join('') || '<tr><td colspan="3" class="text-center">No data</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;

        // Top Services
        document.getElementById('topServicesReport').innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Service</th>
                            <th style="text-align: right;">Count</th>
                            <th style="text-align: right;">Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.top_services.map(s => `
                            <tr>
                                <td>${s.service_name}</td>
                                <td style="text-align: right;">${s.count}</td>
                                <td style="text-align: right; font-weight: 600;">${parseFloat(s.revenue).toLocaleString()} DZD</td>
                            </tr>
                        `).join('') || '<tr><td colspan="3" class="text-center">No data</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;

        // Revenue Chart
        document.getElementById('revenueReport').innerHTML = `
            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th style="text-align: right;">Daily Revenue</th>
                            <th>Trend</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.revenue_chart.map(d => `
                            <tr>
                                <td>${d.date}</td>
                                <td style="text-align: right; font-weight: 600;">${parseFloat(d.total).toLocaleString()} DZD</td>
                                <td>
                                    <div style="width: 100px; height: 10px; background: #eee; border-radius: 5px; overflow: hidden;">
                                        <div style="width: ${Math.min(100, (d.total / 100000) * 100)}%; height: 100%; background: var(--success);"></div>
                                    </div>
                                </td>
                            </tr>
                        `).join('') || '<tr><td colspan="3" class="text-center">No revenue data</td></tr>'}
                    </tbody>
                </table>
            </div>
        `;
    }
};

// Hook into init to load reports
const reportsPage = Router.pages['reports'];
Router.register('reports', async () => {
    const html = await reportsPage();
    setTimeout(loadReports, 100); // Auto load after render
    return html;
});

// ==================== SERVICES PAGE ====================
Router.register('services', async () => {
    const response = await API.get('services');
    const services = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Services</h1>
                <p class="page-subtitle">Manage service catalog and labor costs</p>
            </div>
            <button class="btn btn-primary" onclick="showAddServiceModal()">
                <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" fill="currentColor"/>
                </svg>
                Add Service
            </button>
        </div>
        
        <div class="card">
            <div class="card-header">
                <input type="text" class="search-input" placeholder="Search services..." style="max-width: 400px;" onkeyup="filterTable(this.value, 'servicesTable')">
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table id="servicesTable">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Service Name</th>
                                <th>Category</th>
                                <th>Labor Cost</th>
                                <th>Duration</th>
                                <th>Warranty Coverage</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${services.map(s => `
                                <tr>
                                    <td><strong>${s.service_code}</strong></td>
                                    <td>${s.service_name}</td>
                                    <td>${s.category_name || '-'}</td>
                                    <td>${parseFloat(s.labor_cost).toFixed(2)} DZD</td>
                                    <td>${s.estimated_duration} min</td>
                                    <td>${s.warranty_covered ? '<span class="status-badge success">Yes</span>' : '<span class="status-badge">No</span>'}</td>
                                    <td>
                                        <div class="flex gap-1">
                                            <button class="btn btn-ghost btn-sm" onclick="showServiceStats(${s.id}, '${s.service_name}')" title="View Revenue">
                                                <svg viewBox="0 0 24 24" fill="none" style="width: 16px; height: 16px;">
                                                    <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z" fill="currentColor"/>
                                                </svg>
                                            </button>
                                            <button class="btn btn-ghost btn-sm" style="color: var(--danger)" onclick="deleteService(${s.id})">Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});
Router.register('stock-movements', async () => {
    // Get filters from URL or defaults
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type') || '';
    const from = params.get('from') || '';
    const to = params.get('to') || '';
    const productId = params.get('product_id') || '';

    // Construct query string
    let query = productId ? `products/${productId}/stock-movements?` : 'products/0/stock-movements?';
    if (type) query += `&type=${type}`;
    if (from) query += `&from=${from}`;
    if (to) query += `&to=${to}`;

    const response = await API.get(query);
    const movements = response.data || [];

    return `
        <div class="page-header flex-between">
            <div>
                <h1 class="page-title">Stock Movements</h1>
                <p class="page-subtitle">Track inventory history and adjustments</p>
            </div>
            <div class="flex gap-1">
                <button class="btn btn-secondary" onclick="Router.navigate('products')">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                        <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/>
                    </svg>
                    Back to Products
                </button>
            </div>
        </div>
        
        <div class="card mb-2">
            <div class="card-body">
                <form class="flex gap-1 items-end" onsubmit="event.preventDefault(); applyStockFilters(this);">
                    <div class="form-group mb-0" style="flex: 1;">
                        <label class="form-label">Movement Type</label>
                        <select name="type" class="form-select">
                            <option value="">All Types</option>
                            <option value="in" ${type === 'in' ? 'selected' : ''}>In (Addition)</option>
                            <option value="out" ${type === 'out' ? 'selected' : ''}>Out (Deduction)</option>
                            <option value="adjustment" ${type === 'adjustment' ? 'selected' : ''}>Adjustment</option>
                        </select>
                    </div>
                    <div class="form-group mb-0" style="flex: 1;">
                        <label class="form-label">From Date</label>
                        <input type="date" name="from" class="form-input" value="${from}">
                    </div>
                    <div class="form-group mb-0" style="flex: 1;">
                        <label class="form-label">To Date</label>
                        <input type="date" name="to" class="form-input" value="${to}">
                    </div>
                    <button type="submit" class="btn btn-primary">Filter</button>
                    <button type="button" class="btn btn-secondary" onclick="Router.navigate('stock-movements')">Reset</button>
                </form>
            </div>
        </div>
        
        <div class="card">
            <div class="card-body">
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Product</th>
                                <th>Type</th>
                                <th>Quantity</th>
                                <th>Stock After</th>
                                <th>Reference</th>
                                <th>User</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${movements.map(m => `
                                <tr>
                                    <td>${m.created_at}</td>
                                    <td>
                                        <div style="font-weight: 600;">${m.product_name}</div>
                                        <div style="font-size: 0.8rem; color: var(--gray-500);">${m.product_code}</div>
                                    </td>
                                    <td>
                                        <span class="status-badge ${m.movement_type === 'in' ? 'success' : (m.movement_type === 'out' ? 'danger' : 'warning')}">
                                            ${m.movement_type.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style="font-weight: 600; color: ${m.movement_type === 'in' ? 'var(--success)' : 'var(--danger)'}">
                                        ${m.movement_type === 'in' ? '+' : '-'}${m.quantity}
                                    </td>
                                    <td>${m.new_stock}</td>
                                    <td>
                                        <div>${m.reference_type}</div>
                                        <div style="font-size: 0.8rem; color: var(--gray-500);">${m.notes || '-'}</div>
                                    </td>
                                    <td>${m.created_by_name || 'System'}</td>
                                </tr>
                            `).join('') || '<tr><td colspan="7" style="text-align: center; color: var(--gray-500);">No movements found</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
});



// Helper Functions
function getStatusClass(status) {
    return `status-${status}`;
}

function getStockStatusClass(status) {
    const map = {
        'in_stock': 'success',
        'low_stock': 'warning',
        'out_of_stock': 'danger'
    };
    return map[status] || 'info';
}

function getWarrantyStatusClass(status) {
    const map = {
        'active': 'success',
        'expired': 'danger',
        'none': 'info'
    };
    return map[status] || 'info';
}

// Modal Functions
function showAddProductModal() {
    Modal.open('Add New Product', `
        <form id="addProductForm" class="form">
            <div class="form-group">
                <label class="form-label">Product Code *</label>
                <input type="text" name="product_code" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Product Name *</label>
                <input type="text" name="product_name" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Unit Price *</label>
                <input type="number" name="unit_price" class="form-input" step="0.01" required>
            </div>
            <div class="form-group">
                <label class="form-label">Current Stock</label>
                <input type="number" name="current_stock" class="form-input" value="0">
            </div>
            <div class="form-group">
                <label class="form-label">Warranty Eligible</label>
                <select name="warranty_eligible" class="form-select">
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                </select>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Add Product</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addProductForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('products', data);
        if (result.success) {
            Toast.show('Product added successfully', 'success');
            Modal.close();
            Router.navigate('products');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

function showAddClientModal() {
    Modal.open('Add New Client', `
        <form id="addClientForm" class="form">
            <div class="form-group">
                <label class="form-label">First Name *</label>
                <input type="text" name="first_name" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Last Name *</label>
                <input type="text" name="last_name" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Phone *</label>
                <input type="tel" name="phone" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" name="email" class="form-input">
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle Model</label>
                <input type="text" name="vehicle_model" class="form-input" placeholder="e.g., JAC T8">
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle VIN</label>
                <input type="text" name="vehicle_vin" class="form-input">
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Add Client</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addClientForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('clients', data);
        if (result.success) {
            Toast.show('Client added successfully', 'success');
            Modal.close();
            Router.navigate('clients');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

// ==================== VIEW INVOICE PAGE ====================
Router.register('view-invoice', {
    async render() {
        return `
            <div class="page-header">
                <div class="flex-between">
                    <div>
                        <h1 class="page-title" id="viewInvoiceTitle">Invoice</h1>
                        <p class="page-subtitle" id="viewInvoiceSubtitle">Loading...</p>
                    </div>
                    <div class="flex gap-1">
                        <button class="btn btn-secondary" onclick="Router.navigate('invoices')">
                            <svg viewBox="0 0 24 24" fill="none" style="width: 18px; height: 18px;">
                                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill="currentColor"/>
                            </svg>
                            Back to list
                        </button>
                        <div id="invoiceActions" class="flex gap-1"></div>
                    </div>
                </div>
            </div>

            <div id="invoiceContent">
                <div class="card dolibarr-card mb-2">
                    <div class="card-body">
                        <div class="loading">Loading invoice details...</div>
                    </div>
                </div>
            </div>
        `;
    },

    async init() {
        const id = AppState.currentInvoiceId;
        if (!id) {
            Router.navigate('invoices');
            return;
        }

        const res = await API.get(`invoices/${id}`);
        if (!res.success) {
            Toast.show('Error loading invoice details', 'error');
            Router.navigate('invoices');
            return;
        }

        const inv = res.data;
        document.getElementById('viewInvoiceTitle').textContent = `Invoice ${inv.invoice_number}`;
        document.getElementById('viewInvoiceSubtitle').textContent = `Customer: ${inv.client_name}`;

        const actionsContainer = document.getElementById('invoiceActions');
        actionsContainer.innerHTML = `
            ${inv.status === 'draft' ? `
                <button class="btn btn-success" onclick="validateInvoice(${inv.id})">
                    Validate
                </button>
            ` : ''}
            ${inv.status !== 'draft' && inv.status !== 'cancelled' && inv.balance_due > 0 ? `
                <button class="btn btn-primary" onclick="window.recordPayment(${inv.id})">
                    Record Payment
                </button>
            ` : ''}
            <button class="btn btn-secondary" onclick="window.print()">
                Print
            </button>
            ${inv.status === 'draft' ? `
                <button class="btn btn-ghost" style="color: var(--danger);" onclick="deleteInvoice(${inv.id})">
                    Delete
                </button>
            ` : ''}
        `;

        const contentContainer = document.getElementById('invoiceContent');
        contentContainer.innerHTML = `
            <div class="grid grid-2 gap-4 mb-2">
                <div class="card dolibarr-card">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h3 class="card-title">Customer Details</h3>
                    </div>
                    <div class="card-body">
                        <table class="dolibarr-prop-table">
                            <tr>
                                <td>Customer</td>
                                <td><strong>${inv.client_name}</strong></td>
                            </tr>
                            <tr>
                                <td>Phone</td>
                                <td>${inv.client_phone || '-'}</td>
                            </tr>
                            <tr>
                                <td>Email</td>
                                <td>${inv.client_email || '-'}</td>
                            </tr>
                            <tr>
                                <td>Vehicle</td>
                                <td>${inv.vehicle_model || '-'} (${inv.vehicle_vin || '-'})</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <div class="card dolibarr-card">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h3 class="card-title">Invoice Properties</h3>
                    </div>
                    <div class="card-body">
                        <table class="dolibarr-prop-table">
                            <tr>
                                <td>Ref.</td>
                                <td><strong>${inv.invoice_number}</strong></td>
                            </tr>
                            <tr>
                                <td>Date</td>
                                <td>${inv.invoice_date}</td>
                            </tr>
                            <tr>
                                <td>Status</td>
                                <td>
                                    <span class="dolibarr-status-badge status-${inv.status}">
                                        ${inv.status.toUpperCase()}
                                    </span>
                                </td>
                            </tr>
                            <tr>
                                <td>Payment Terms</td>
                                <td>${inv.payment_terms || 'Immediate'}</td>
                            </tr>
                        </table>
                    </div>
                </div>
            </div>

            <div class="card dolibarr-card mb-2">
                <div class="card-header" style="background: var(--gray-50);">
                    <h3 class="card-title">Lines</h3>
                </div>
                <div class="card-body p-0">
                    <table class="dolibarr-table">
                        <thead>
                            <tr>
                                <th>Description</th>
                                <th style="text-align: right;">Unit Price (HT)</th>
                                <th style="text-align: center;">Qty</th>
                                <th style="text-align: center;">TVA</th>
                                <th style="text-align: right;">Total (HT)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${inv.items.map(item => `
                                <tr>
                                    <td>
                                        <strong>${item.item_name}</strong>
                                        <div style="font-size: 0.75rem; color: var(--gray-500);">${item.item_type.toUpperCase()}</div>
                                    </td>
                                    <td style="text-align: right;">${parseFloat(item.unit_price).toLocaleString()} DZD</td>
                                    <td style="text-align: center;">${item.quantity}</td>
                                    <td style="text-align: center;">19%</td>
                                    <td style="text-align: right; font-weight: 600;">${(item.quantity * item.unit_price).toLocaleString()} DZD</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="flex justify-end">
                <div class="card dolibarr-card" style="width: 350px;">
                    <div class="card-body">
                        <div class="summary-row">
                            <span>Total HT</span>
                            <span>${parseFloat(inv.subtotal || 0).toLocaleString()} DZD</span>
                        </div>
                        <div class="summary-row">
                            <span>Total TVA (19%)</span>
                            <span>${(parseFloat(inv.total_amount || 0) - parseFloat(inv.subtotal || 0)).toLocaleString()} DZD</span>
                        </div>
                        <div class="summary-row total" style="border-top: 2px solid var(--gray-300); padding-top: 1rem; margin-top: 1rem;">
                            <span>Total TTC</span>
                            <span>${parseFloat(inv.total_amount || 0).toLocaleString()} DZD</span>
                        </div>
                        <div class="summary-row mt-2" style="color: var(--success);">
                            <span>Paid</span>
                            <span>${parseFloat(inv.paid_amount || 0).toLocaleString()} DZD</span>
                        </div>
                        <div class="summary-row" style="font-weight: 700; color: ${inv.balance_due > 0 ? 'var(--danger)' : 'var(--success)'};">
                            <span>Balance Due</span>
                            <span>${parseFloat(inv.balance_due || 0).toLocaleString()} DZD</span>
                        </div>
                    </div>
                </div>
            </div>

            ${inv.payments && inv.payments.length > 0 ? `
                <div class="card dolibarr-card mt-2">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h3 class="card-title">Payments Received</h3>
                    </div>
                    <div class="card-body p-0">
                        <table class="dolibarr-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Method</th>
                                    <th>Ref.</th>
                                    <th style="text-align: right;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${inv.payments.map(p => `
                                    <tr>
                                        <td>${p.payment_date}</td>
                                        <td>${p.payment_method}</td>
                                        <td>${p.reference_number || '-'}</td>
                                        <td style="text-align: right; font-weight: 600;">${parseFloat(p.amount).toLocaleString()} DZD</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : ''}
        \`;
    }
});

async function viewInvoice(id) {
    AppState.currentInvoiceId = id;
    Router.navigate('view-invoice');
}

async function cancelInvoice(id) {
    if (!confirm('Are you sure you want to cancel this invoice?')) return;
    const res = await API.post(`invoices / ${ id }/cancel`, {});
if (res.success) {
    Toast.show('Invoice cancelled successfully', 'success');
    Router.navigate('invoices');
} else {
    Toast.show(res.error || 'Error cancelling invoice', 'error');
}
}

function showRecordPaymentModal(invoiceId, balanceDue) {
    Modal.open('Record Payment', `
        <form id="recordPaymentForm" class="form" role="form">
            <input type="hidden" name="invoice_id" value="${invoiceId}">
            
            <div style="background: var(--primary-50); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem; border: 1px solid var(--primary-100);">
                <p style="color: var(--primary-700); font-weight: 600; display: flex; align-items: center; gap: 0.5rem;">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" fill="currentColor"/>
                    </svg>
                    Outstanding Balance: ${parseFloat(balanceDue).toLocaleString()} DZD
                </p>
            </div>

            <div class="form-group">
                <label class="form-label" for="paymentAmount">Amount to Pay *</label>
                <div style="position: relative;">
                    <input type="number" id="paymentAmount" name="amount" class="form-input" 
                           value="${parseFloat(balanceDue).toFixed(2)}" step="0.01" max="${balanceDue}" required
                           aria-describedby="amountHelp">
                    <span style="position: absolute; right: 1rem; top: 50%; transform: translateY(-50%); color: var(--gray-400); font-weight: 600;">DZD</span>
                </div>
                <span id="amountHelp" class="help-text">Enter the amount received from the customer.</span>
            </div>

            <div class="grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                    <label class="form-label" for="paymentDate">Payment Date *</label>
                    <input type="date" id="paymentDate" name="payment_date" class="form-input" 
                           value="${new Date().toISOString().split('T')[0]}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="paymentMethod">Payment Method *</label>
                    <select id="paymentMethod" name="payment_method" class="form-select" required>
                        <option value="cash">Cash</option>
                        <option value="card">Credit/Debit Card</option>
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="check">Check / Cheque</option>
                    </select>
                </div>
            </div>

            <div class="form-group">
                <label class="form-label" for="refNumber">Reference Number (Optional)</label>
                <input type="text" id="refNumber" name="reference_number" class="form-input" 
                       placeholder="e.g., Check #, Transaction ID" aria-describedby="refHelp">
                <span id="refHelp" class="help-text">Any tracking number for this transaction.</span>
            </div>

            <div class="form-group">
                <label class="form-label" for="paymentNotes">Notes</label>
                <textarea id="paymentNotes" name="notes" class="form-textarea" placeholder="Add any additional details..."></textarea>
            </div>

            <div class="flex gap-1 mt-2" style="border-top: 1px solid var(--gray-100); padding-top: 1.5rem;">
                <button type="submit" class="btn btn-primary" style="flex: 1; padding: 0.8rem;">
                    <svg viewBox="0 0 24 24" fill="none" style="width: 20px; height: 20px;">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor"/>
                    </svg>
                    Confirm Payment
                </button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('recordPaymentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('payments', data);
        if (result.success) {
            Toast.show('Payment recorded successfully', 'success');
            Modal.close();
            Router.navigate('invoices');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

function showAddServiceModal() {
    Modal.open('Add New Service', `
        <form id="addServiceForm" class="form">
            <div class="form-group">
                <label class="form-label">Service Code *</label>
                <input type="text" name="service_code" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Service Name *</label>
                <input type="text" name="service_name" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Labor Cost *</label>
                <input type="number" name="labor_cost" class="form-input" step="0.01" required>
            </div>
            <div class="form-group">
                <label class="form-label">Estimated Duration (minutes)</label>
                <input type="number" name="estimated_duration" class="form-input" value="60">
            </div>
            <div class="form-group">
                <label class="form-label">Warranty Covered</label>
                <select name="warranty_covered" class="form-select">
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                </select>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Add Service</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addServiceForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('services', data);
        if (result.success) {
            Toast.show('Service added successfully', 'success');
            Modal.close();
            Router.navigate('services');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

function showAddProductModal() {
    Modal.open('Add New Product', `
        <form id="addProductForm" class="form">
            <div class="form-group">
                <label class="form-label">Product Code *</label>
                <input type="text" name="product_code" class="form-input" required placeholder="e.g., ENG-001">
            </div>
            <div class="form-group">
                <label class="form-label">Product Name *</label>
                <input type="text" name="product_name" class="form-input" required placeholder="e.g., Engine Oil Filter">
            </div>
            <div class="grid grid-2 gap-4">
                <div class="form-group">
                    <label class="form-label">Cost Price (Buying Price) *</label>
                    <input type="number" name="cost_price" class="form-input" step="0.01" required placeholder="0.00">
                    <span class="help-text">Your purchase cost</span>
                </div>
                <div class="form-group">
                    <label class="form-label">Unit Price (Selling Price) *</label>
                    <input type="number" name="unit_price" class="form-input" step="0.01" required placeholder="0.00">
                    <span class="help-text">Price to customer</span>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Initial Stock</label>
                <input type="number" name="current_stock" class="form-input" value="0" min="0">
            </div>
            <div class="form-group">
                <label class="form-label">Low Stock Threshold</label>
                <input type="number" name="min_stock_threshold" class="form-input" value="10" min="0">
            </div>
            <div class="form-group">
                <label class="form-label">Description</label>
                <textarea name="description" class="form-textarea" rows="3" placeholder="Product details..."></textarea>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Add Product</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addProductForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('products', data);
        if (result.success) {
            Toast.show('Product added successfully', 'success');
            Modal.close();
            Router.navigate('products');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

function showAddClientModal() {
    Modal.open('Add New Client', `
        <form id="addClientForm" class="form">
            <div class="grid grid-2 gap-4">
                <div class="form-group">
                    <label class="form-label">First Name *</label>
                    <input type="text" name="first_name" class="form-input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Last Name *</label>
                    <input type="text" name="last_name" class="form-input" required>
                </div>
            </div>
            <div class="grid grid-2 gap-4">
                <div class="form-group">
                    <label class="form-label">Phone *</label>
                    <input type="tel" name="phone" class="form-input" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" name="email" class="form-input">
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle Model</label>
                <input type="text" name="vehicle_model" class="form-input" placeholder="e.g., JAC J7">
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle VIN</label>
                <input type="text" name="vehicle_vin" class="form-input" placeholder="Vehicle Identification Number">
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Add Client</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addClientForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post('clients', data);
        if (result.success) {
            Toast.show('Client added successfully', 'success');
            Modal.close();
            Router.navigate('clients');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

async function showEditProductModal(id) {
    const response = await API.get(`products/${id}`);
    if (!response.success) {
        Toast.show('Error loading product', 'error');
        return;
    }
    const p = response.data;

    Modal.open('Edit Product', `
        <form id="editProductForm" class="form">
            <div class="form-group">
                <label class="form-label">Product Code *</label>
                <input type="text" name="product_code" class="form-input" value="${p.product_code}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Product Name *</label>
                <input type="text" name="product_name" class="form-input" value="${p.product_name}" required>
            </div>
            <div class="grid grid-2 gap-4">
                <div class="form-group">
                    <label class="form-label">Cost Price (Buying Price) *</label>
                    <input type="number" name="cost_price" class="form-input" step="0.01" value="${p.cost_price || 0}" required>
                    <span class="help-text">Your purchase cost</span>
                </div>
                <div class="form-group">
                    <label class="form-label">Unit Price (Selling Price) *</label>
                    <input type="number" name="unit_price" class="form-input" step="0.01" value="${p.unit_price}" required>
                    <span class="help-text">Price to customer</span>
                </div>
            </div>
            <div class="form-group">
                <label class="form-label">Warranty Eligible</label>
                <select name="warranty_eligible" class="form-select">
                    <option value="0" ${p.warranty_eligible == 0 ? 'selected' : ''}>No</option>
                    <option value="1" ${p.warranty_eligible == 1 ? 'selected' : ''}>Yes</option>
                </select>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Save Changes</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('editProductForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.put(`products/${id}`, data);
        if (result.success) {
            Toast.show('Product updated successfully', 'success');
            Modal.close();
            Router.navigate('products');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

async function showEditClientModal(id) {
    const response = await API.get(`clients/${id}`);
    if (!response.success) {
        Toast.show('Error loading client', 'error');
        return;
    }
    const c = response.data;

    Modal.open('Edit Client', `
        <form id="editClientForm" class="form">
            <div class="form-group">
                <label class="form-label">First Name *</label>
                <input type="text" name="first_name" class="form-input" value="${c.first_name}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Last Name *</label>
                <input type="text" name="last_name" class="form-input" value="${c.last_name}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Phone *</label>
                <input type="tel" name="phone" class="form-input" value="${c.phone}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" name="email" class="form-input" value="${c.email || ''}">
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle Model</label>
                <input type="text" name="vehicle_model" class="form-input" value="${c.vehicle_model || ''}">
            </div>
            <div class="form-group">
                <label class="form-label">Vehicle VIN</label>
                <input type="text" name="vehicle_vin" class="form-input" value="${c.vehicle_vin || ''}">
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Save Changes</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('editClientForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.put(`clients/${id}`, data);
        if (result.success) {
            Toast.show('Client updated successfully', 'success');
            Modal.close();
            Router.navigate('clients');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

async function adjustStock(productId) {
    Modal.open('Adjust Stock', `
        <form id="adjustStockForm" class="form">
            <div class="form-group">
                <label class="form-label">Adjustment Quantity</label>
                <input type="number" name="adjustment" class="form-input" required placeholder="Use negative for reduction">
            </div>
            <div class="form-group">
                <label class="form-label">Notes</label>
                <textarea name="notes" class="form-textarea" placeholder="Reason for adjustment"></textarea>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Adjust Stock</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('adjustStockForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const result = await API.post(`products/${productId}/adjust-stock`, data);
        if (result.success) {
            Toast.show('Stock adjusted successfully', 'success');
            Modal.close();
            Router.navigate('products');
        } else {
            Toast.show(result.error, 'error');
        }
    });
}

async function validateInvoice(invoiceId) {
    if (!confirm('Are you sure you want to validate this invoice? Stock will be deducted.')) return;

    const result = await API.post(`invoices/${invoiceId}/validate`, {});
    if (result.success) {
        Toast.show('Invoice validated successfully', 'success');
        Router.navigate('invoices');
    } else {
        Toast.show(result.error, 'error');
    }
}

function viewClient(id) {
    Toast.show('View Client feature coming soon', 'info');
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) return;
    const res = await API.delete(`products/${id}`);
    if (res.success) {
        Toast.show('Product deleted successfully', 'success');
        Router.navigate('products');
    } else {
        Toast.show(res.error || 'Error deleting product', 'error');
    }
}

async function deleteClient(id) {
    if (!confirm('Are you sure you want to delete this client? This will also delete their history.')) return;
    const res = await API.delete(`clients/${id}`);
    if (res.success) {
        Toast.show('Client deleted successfully', 'success');
        Router.navigate('clients');
    } else {
        Toast.show(res.error || 'Error deleting client', 'error');
    }
}

async function deleteInvoice(id) {
    if (!confirm('Are you sure you want to delete this invoice? This may affect stock and accounting.')) return;
    const res = await API.delete(`invoices/${id}`);
    if (res.success) {
        Toast.show('Invoice deleted successfully', 'success');
        Router.navigate('invoices');
    } else {
        Toast.show(res.error || 'Error deleting invoice', 'error');
    }
}

async function deleteService(id) {
    if (!confirm('Are you sure you want to delete this service?')) return;
    const res = await API.delete(`services/${id}`);
    if (res.success) {
        Toast.show('Service deleted successfully', 'success');
        Router.navigate('services');
    } else {
        Toast.show(res.error || 'Error deleting service', 'error');
    }
}

async function deleteTransaction(id) {
    if (!confirm('Are you sure you want to delete this transaction?')) return;
    const res = await API.delete(`bank/${id}`);
    if (res.success) {
        Toast.show('Transaction deleted successfully', 'success');
        Router.navigate('bank');
    } else {
        Toast.show(res.error || 'Error deleting transaction', 'error');
    }
}

async function showAddTransactionModal(type) {
    Modal.open(`Record ${type.charAt(0).toUpperCase() + type.slice(1)}`, `
        <form id="addTransactionForm" class="form">
            <input type="hidden" name="transaction_type" value="${type}">
            <div class="form-group">
                <label class="form-label">Date</label>
                <input type="date" name="transaction_date" class="form-input" value="${new Date().toISOString().split('T')[0]}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Category</label>
                <select name="category" class="form-select" required>
                    ${type === 'income' ? `
                        <option value="Sales">Sales</option>
                        <option value="Service">Service</option>
                        <option value="Other Income">Other Income</option>
                    ` : `
                        <option value="Rent">Rent</option>
                        <option value="Utilities">Utilities</option>
                        <option value="Salaries">Salaries</option>
                        <option value="Inventory">Inventory Purchase</option>
                        <option value="Other Expense">Other Expense</option>
                    `}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Amount (DZD)</label>
                <input type="number" name="amount" class="form-input" step="0.01" required>
            </div>
            <div class="form-group">
                <label class="form-label">Description</label>
                <input type="text" name="description" class="form-input" required>
            </div>
            <div class="form-group">
                <label class="form-label">Payment Method</label>
                <select name="payment_method" class="form-select">
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="check">Check</option>
                </select>
            </div>
            <div class="flex gap-1 mt-2">
                <button type="submit" class="btn btn-primary">Save Transaction</button>
                <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
            </div>
        </form>
    `);

    document.getElementById('addTransactionForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        const res = await API.post('bank', data);
        if (res.success) {
            Toast.show('Transaction recorded successfully', 'success');
            Modal.close();
            Router.navigate('bank');
        } else {
            Toast.show(res.error || 'Error saving transaction', 'error');
        }
    });
}

// Helper for stock filters
window.applyStockFilters = (form) => {
    const formData = new FormData(form);
    const params = new URLSearchParams();

    for (const [key, value] of formData.entries()) {
        if (value) params.append(key, value);
    }

    // Update URL without reloading
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({}, '', newUrl);

    // Reload page content
    Router.navigate('stock-movements');
};

// Service Stats Modal
window.showServiceStats = async (id, name) => {
    // Default to current month
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    Modal.open(`Revenue Stats: ${name}`, `
        <div class="flex gap-1 items-end mb-4">
            <div class="form-group mb-0" style="flex: 1;">
                <label class="form-label">From</label>
                <input type="date" id="statsFrom" class="form-input" value="${firstDay}">
            </div>
            <div class="form-group mb-0" style="flex: 1;">
                <label class="form-label">To</label>
                <input type="date" id="statsTo" class="form-input" value="${lastDay}">
            </div>
            <button class="btn btn-primary" onclick="loadServiceStats(${id})">Update</button>
        </div>
        <div id="serviceStatsContent">
            <div class="loading">Loading stats...</div>
        </div>
    `);

    window.loadServiceStats = async (serviceId) => {
        const from = document.getElementById('statsFrom').value;
        const to = document.getElementById('statsTo').value;
        const container = document.getElementById('serviceStatsContent');

        container.innerHTML = '<div class="loading">Loading stats...</div>';

        try {
            const res = await API.get(`services/${serviceId}/stats?from=${from}&to=${to}`);
            if (res.success) {
                const data = res.data;
                container.innerHTML = `
                    <div class="kpi-grid mb-4" style="grid-template-columns: 1fr 1fr;">
                        <div class="kpi-card" style="padding: 1rem;">
                            <div class="kpi-info">
                                <h3 style="font-size: 0.9rem; color: var(--gray-500);">Total Revenue</h3>
                                <div class="kpi-value" style="font-size: 1.5rem; color: var(--success);">${parseFloat(data.total_revenue).toLocaleString()} DZD</div>
                            </div>
                        </div>
                        <div class="kpi-card" style="padding: 1rem;">
                            <div class="kpi-info">
                                <h3 style="font-size: 0.9rem; color: var(--gray-500);">Times Performed</h3>
                                <div class="kpi-value" style="font-size: 1.5rem; color: var(--primary);">${data.usage_count}</div>
                            </div>
                        </div>
                    </div>
                    
                    <h4 class="form-label mb-2">Transaction History</h4>
                    <div class="table-container" style="max-height: 300px; overflow-y: auto;">
                        <table>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Invoice</th>
                                    <th>Client</th>
                                    <th style="text-align: right;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${data.transactions.map(t => `
                                    <tr>
                                        <td>${t.date}</td>
                                        <td>#${t.invoice_number}</td>
                                        <td>${t.client_name}</td>
                                        <td style="text-align: right; font-weight: 600;">${parseFloat(t.amount).toLocaleString()} DZD</td>
                                    </tr>
                                `).join('') || '<tr><td colspan="4" style="text-align: center;">No transactions in this period</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                `;
            } else {
                container.innerHTML = `<div class="error">${res.error || 'Failed to load stats'}</div>`;
            }
        } catch (e) {
            container.innerHTML = `<div class="error">Error loading stats</div>`;
        }
    };

    // Initial load
    loadServiceStats(id);
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    Modal.init();

    // Setup navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            Router.navigate(page);
        });
    });

    // Mobile menu toggle
    document.getElementById('menuToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('active');
    });

    // Load dashboard
    Router.navigate('dashboard');
});
