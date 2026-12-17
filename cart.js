/**
 * NEVORA — Cart & QRIS Checkout Engine
 * File: cart.js
 * Fitur: LocalStorage State, Slide-over Cart Drawer, Checkout Form, & QRIS Payment Modal
 */

const NEVORA_PRODUCTS = {
  'luna-sling': {
    id: 'luna-sling',
    name: 'Nevora Luna Sling Bag',
    category: 'Sling Bag',
    price: 175000,
    priceFormatted: 'Rp 175.000',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80',
    colors: ['Nude Almond', 'Classic Black', 'Terracotta']
  },
  'terra-tote': {
    id: 'terra-tote',
    name: 'Nevora Terra Totebag',
    category: 'Totebag',
    price: 195000,
    priceFormatted: 'Rp 195.000',
    image: 'images/terra-tote.jpg',
    colors: ['Natural Beige', 'Earth Brown', 'Midnight Black']
  },
  'atlas-backpack': {
    id: 'atlas-backpack',
    name: 'Nevora Atlas Backpack',
    category: 'Backpack',
    price: 285000,
    priceFormatted: 'Rp 285.000',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    colors: ['Midnight Slate', 'Olive Forest', 'Dark Coffee']
  },
  'vanya-shoulder': {
    id: 'vanya-shoulder',
    name: 'Nevora Vanya Shoulder Bag',
    category: 'Shoulder Bag',
    price: 210000,
    priceFormatted: 'Rp 210.000',
    image: 'https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=800&q=80',
    colors: ['Terracotta Rust', 'Pearl White', 'Onyx Black']
  },
  'sienna-wallet': {
    id: 'sienna-wallet',
    name: 'Nevora Sienna Wallet',
    category: 'Wallet',
    price: 125000,
    priceFormatted: 'Rp 125.000',
    image: 'images/sienna-wallet.jpg',
    colors: ['Warm Caramel', 'Classic Black', 'Blush Rose']
  },
  'clara-handbag': {
    id: 'clara-handbag',
    name: 'Nevora Clara Handbag',
    category: 'Handbag',
    price: 235000,
    priceFormatted: 'Rp 235.000',
    image: 'images/clara-handbag.jpg',
    colors: ['Ivory Cream', 'Mocha Taupe', 'Espresso']
  }
};

class NevoraCart {
  constructor() {
    this.cart = this.loadCart();
    this.adminWhatsApp = '6285641565175';
    this.initUI();
    this.applyProductOverrides();
    this.render();
  }

  applyProductOverrides() {
    try {
      const custom = JSON.parse(localStorage.getItem('nevora_custom_products') || '{}');
      Object.keys(custom).forEach(id => {
        const p = custom[id];
        // 1. Update image elements with data-product-img="id"
        const imgEls = document.querySelectorAll(`[data-product-img="${id}"]`);
        imgEls.forEach(img => { 
          if (p.image) img.src = p.image; 
        });

        // 2. Update price elements with data-product-price="id"
        const priceEls = document.querySelectorAll(`[data-product-price="${id}"]`);
        priceEls.forEach(el => { 
          el.innerText = 'Rp ' + Number(p.price).toLocaleString('id-ID'); 
        });

        // 3. Update title elements with data-product-title="id"
        const titleEls = document.querySelectorAll(`[data-product-title="${id}"]`);
        titleEls.forEach(el => { 
          el.innerText = p.name; 
        });

        // 4. Update description
        const descEls = document.querySelectorAll(`[data-product-desc="${id}"]`);
        descEls.forEach(el => {
          if (p.desc) el.innerText = p.desc;
        });
      });
    } catch (e) {
      console.error('Error applying product overrides', e);
    }
  }

  loadCart() {
    try {
      const data = localStorage.getItem('nevora_cart');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  saveCart() {
    try {
      localStorage.setItem('nevora_cart', JSON.stringify(this.cart));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  }

  getProduct(productId) {
    if (NEVORA_PRODUCTS[productId]) return NEVORA_PRODUCTS[productId];
    try {
      const custom = JSON.parse(localStorage.getItem('nevora_custom_products') || '{}');
      if (custom[productId]) return custom[productId];
    } catch (e) {}
    return null;
  }

  addItem(productId, color = null, qty = 1) {
    const product = this.getProduct(productId);
    if (!product) return;

    const selectedColor = color || product.colors[0];
    const existingIndex = this.cart.findIndex(
      item => item.id === productId && item.color === selectedColor
    );

    if (existingIndex > -1) {
      this.cart[existingIndex].qty += qty;
    } else {
      this.cart.push({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        image: product.image,
        color: selectedColor,
        qty: qty
      });
    }

    this.saveCart();
    this.render();
    this.pulseCartBadge();
    this.showToast(`${product.name} (${selectedColor}) sudah masuk ke keranjang!`);
  }

  pulseCartBadge() {
    document.querySelectorAll('.cart-badge-count').forEach(el => {
      el.classList.add('scale-125', 'transition-transform', 'duration-200');
      setTimeout(() => el.classList.remove('scale-125'), 250);
    });
  }

  updateQty(productId, color, delta) {
    const index = this.cart.findIndex(
      item => item.id === productId && item.color === color
    );
    if (index > -1) {
      this.cart[index].qty += delta;
      if (this.cart[index].qty <= 0) {
        this.cart.splice(index, 1);
      }
      this.saveCart();
      this.render();
    }
  }

  removeItem(productId, color) {
    this.cart = this.cart.filter(
      item => !(item.id === productId && item.color === color)
    );
    this.saveCart();
    this.render();
  }

  clearCart() {
    this.cart = [];
    this.saveCart();
    this.render();
  }

  getTotalPrice() {
    return this.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  getTotalCount() {
    return this.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  formatIDR(num) {
    return 'Rp ' + Number(num).toLocaleString('id-ID');
  }

  /* ===================== UI INJECTION ===================== */
  initUI() {
    // Inject Cart Drawer, Modal Checkout & QRIS Modal into DOM if not exists
    if (document.getElementById('nevoraCartRoot')) return;

    const root = document.createElement('div');
    root.id = 'nevoraCartRoot';
    root.innerHTML = `
      <!-- CART SLIDE-OVER DRAWER -->
      <div id="cartBackdrop" class="fixed inset-0 bg-brand-charcoal/55 backdrop-blur-sm z-50 hidden transition-opacity duration-300"></div>
      
      <div id="cartDrawer" class="fixed inset-y-0 right-0 max-w-sm w-full bg-brand-cream z-50 shadow-2xl transform translate-x-full transition-transform duration-300 flex flex-col justify-between">
        
        <!-- Drawer Header -->
        <div class="px-5 py-4 border-b border-brand-sand flex items-center justify-between bg-white">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full bg-brand-warmBeige flex items-center justify-center text-brand-terracotta">
              <i data-lucide="shopping-bag" class="w-4 h-4"></i>
            </div>
            <div>
              <h3 class="font-serif text-base font-bold text-brand-charcoal leading-tight">Keranjang</h3>
              <p id="drawerItemCount" class="text-[11px] text-brand-charcoalLight">0 barang</p>
            </div>
          </div>
          <button id="closeCartBtn" class="p-1.5 text-brand-charcoal hover:text-brand-terracotta rounded-full hover:bg-brand-warmBeige transition-colors" aria-label="Tutup Keranjang">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <!-- Drawer Body: Items List -->
        <div id="cartItemsList" class="p-4 overflow-y-auto flex-1 space-y-2.5">
          <!-- Dynamically populated -->
        </div>

        <!-- Drawer Footer -->
        <div class="px-5 py-4 border-t border-brand-sand bg-white space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold text-brand-charcoalMuted">Total Tagihan</span>
            <span id="drawerTotalPrice" class="font-serif text-lg font-bold text-brand-charcoal">Rp 0</span>
          </div>
          <div class="space-y-1.5">
            <button id="proceedCheckoutBtn" class="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-brand-terracotta text-white hover:bg-brand-terracottaDark transition-colors shadow-sm flex items-center justify-center gap-2">
              <i data-lucide="credit-card" class="w-4 h-4"></i>
              <span>Checkout & Bayar</span>
            </button>
            <button id="continueShoppingBtn" class="w-full py-1.5 rounded-lg text-[11px] font-semibold text-brand-charcoalLight hover:text-brand-terracotta transition-colors">
              Lanjut Belanja
            </button>
          </div>
        </div>

      </div>

      <!-- CHECKOUT MODAL (Compact & Minimalist) -->
      <div id="checkoutModal" class="fixed inset-0 z-50 bg-brand-charcoal/65 backdrop-blur-sm hidden flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-white rounded-2xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 relative shadow-2xl border border-brand-sand/80">
          
          <button id="closeCheckoutBtn" class="absolute top-4 right-4 p-1.5 rounded-full text-brand-charcoalLight hover:text-brand-charcoal hover:bg-brand-warmBeige transition-colors" aria-label="Tutup Checkout">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>

          <div class="mb-4 pr-8">
            <span class="text-[10px] font-bold uppercase tracking-widest text-brand-terracotta block">Konfirmasi Pesanan</span>
            <h3 class="font-serif text-xl font-bold text-brand-charcoal leading-snug">Data Pengiriman & Bayar</h3>
          </div>

          <!-- Order Summary Mini Box -->
          <div class="px-3.5 py-2.5 rounded-xl bg-brand-cream border border-brand-sand/80 mb-4">
            <div class="flex items-center justify-between text-xs font-semibold text-brand-charcoal">
              <span>Total (<span id="checkoutSummaryCount">0</span>)</span>
              <span id="checkoutSummaryTotal" class="font-serif font-bold text-brand-terracotta text-sm">Rp 0</span>
            </div>
            <div id="checkoutSummaryItems" class="text-[11px] text-brand-charcoalMuted space-y-0.5 mt-1.5 pt-1.5 border-t border-brand-sand/50 max-h-20 overflow-y-auto">
              <!-- Item list preview -->
            </div>
          </div>

          <!-- Checkout Form -->
          <form id="checkoutForm" class="space-y-3" onsubmit="window.nevoraCart.handleCheckoutSubmit(event)">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoalMuted mb-1">
                  Nama Penerima *
                </label>
                <input type="text" id="custName" required placeholder="Nama lengkap" 
                       class="w-full px-3 py-2 rounded-lg border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-xs">
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoalMuted mb-1">
                  No. WhatsApp *
                </label>
                <input type="tel" id="custPhone" required placeholder="08xxxxxxxxxx" 
                       class="w-full px-3 py-2 rounded-lg border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-xs">
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="sm:col-span-1">
                <label class="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoalMuted mb-1">
                  Kota *
                </label>
                <input type="text" id="custCity" required placeholder="Jakarta" 
                       class="w-full px-3 py-2 rounded-lg border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-xs">
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoalMuted mb-1">
                  Alamat Lengkap *
                </label>
                <input type="text" id="custAddress" required placeholder="Jalan, No. Rumah, Kecamatan, Kode Pos" 
                       class="w-full px-3 py-2 rounded-lg border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-xs">
              </div>
            </div>

            <!-- Payment Method Selection -->
            <div class="pt-0.5">
              <label class="block text-[10px] font-bold uppercase tracking-wider text-brand-charcoalMuted mb-1.5">
                Metode Pembayaran
              </label>
              <div class="grid grid-cols-2 gap-2.5">
                <label id="pmLabelQris" class="payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border-2 border-brand-terracotta bg-brand-terracottaLight/25 flex items-center gap-2 transition-all">
                  <input type="radio" name="paymentMethod" value="QRIS" checked class="accent-brand-terracotta w-3.5 h-3.5 shrink-0">
                  <div class="min-w-0">
                    <span class="block text-xs font-bold text-brand-charcoal leading-tight">QRIS Instan</span>
                    <span class="block text-[10px] text-brand-charcoalLight truncate">e-Wallet & Bank</span>
                  </div>
                </label>

                <label id="pmLabelTransfer" class="payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border border-brand-sand bg-white hover:border-brand-charcoalLight/50 flex items-center gap-2 transition-all">
                  <input type="radio" name="paymentMethod" value="TRANSFER_MANUAL" class="accent-brand-terracotta w-3.5 h-3.5 shrink-0">
                  <div class="min-w-0">
                    <span class="block text-xs font-bold text-brand-charcoal leading-tight">Transfer Bank</span>
                    <span class="block text-[10px] text-brand-charcoalLight truncate">BCA / Mandiri</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="pt-2">
              <button type="submit" id="checkoutSubmitBtn" class="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-brand-terracotta text-white hover:bg-brand-terracottaDark transition-colors shadow-sm flex items-center justify-center gap-2">
                <i data-lucide="qr-code" class="w-4 h-4"></i>
                <span id="checkoutSubmitLabel">Lanjut Bayar QRIS</span>
              </button>
            </div>
          </form>

        </div>
      </div>

      <!-- QRIS PAYMENT MODAL (Compact & Minimalist) -->
      <div id="qrisModal" class="fixed inset-0 z-50 bg-brand-charcoal/70 backdrop-blur-sm hidden flex items-center justify-center p-4 overflow-y-auto">
        <div class="bg-white rounded-2xl max-w-sm w-full p-5 relative shadow-2xl border border-brand-sand/80 text-center space-y-4">
          
          <button id="closeQrisBtn" class="absolute top-3.5 right-3.5 p-1.5 rounded-full text-brand-charcoalLight hover:text-brand-charcoal hover:bg-brand-warmBeige transition-colors" aria-label="Tutup QRIS">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>

          <!-- QRIS Header -->
          <div class="space-y-1">
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold tracking-wider uppercase border border-emerald-200">
              <i data-lucide="shield-check" class="w-3 h-3"></i>
              <span>QRIS Terverifikasi</span>
            </span>
            <h3 class="font-serif text-xl font-bold text-brand-charcoal">Scan & Bayar</h3>
          </div>

          <!-- Compact Amount Bar -->
          <div class="px-4 py-2.5 rounded-xl bg-brand-cream border border-brand-sand/80 flex items-center justify-between">
            <div class="text-left">
              <p class="text-[10px] font-semibold uppercase tracking-wider text-brand-charcoalLight">Total Tagihan</p>
              <p id="qrisOrderId" class="text-[11px] font-medium text-brand-charcoalMuted">#NV-202611</p>
            </div>
            <p id="qrisTotalAmount" class="font-serif text-xl font-bold text-brand-terracotta">Rp 0</p>
          </div>

          <!-- QR Image Container -->
          <div class="p-3.5 bg-white rounded-xl border border-dashed border-brand-sand inline-block mx-auto">
            <img id="qrisImage" src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=00020101021226590014ID.LINKAJA.WWW01189360091100215705350208102157050303UMI51440014ID.CO.QRIS.WWW0215ID10200215705350303UMI5204599953033605802ID5906NEVORA6007BANDUNG61054011562070703A0163045E1E" 
                 alt="QRIS Nevora" 
                 onerror="this.classList.add('hidden'); document.getElementById('qrisFallbackSvg').classList.remove('hidden');"
                 class="w-40 h-40 mx-auto rounded-lg">
            <div id="qrisFallbackSvg" class="hidden w-40 h-40 mx-auto rounded-lg bg-brand-creamSoft border border-brand-sand flex flex-col items-center justify-center text-brand-charcoal p-3">
              <i data-lucide="qr-code" class="w-16 h-16 text-brand-charcoal mb-1.5"></i>
              <span class="text-[10px] font-bold uppercase tracking-wider">QRIS NEVORA</span>
            </div>
            <div class="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-medium text-brand-charcoalLight">
              <span>NMID: ID1020021570535 · A.N NEVORA</span>
            </div>
          </div>

          <!-- Supported Apps (Compact Single Line) -->
          <p class="text-[10px] text-brand-charcoalLight">
            Mendukung <span class="font-semibold text-brand-charcoalMuted">BCA · Mandiri · GoPay · OVO · Dana · ShopeePay</span>
          </p>

          <!-- Confirmation Action -->
          <div class="space-y-1.5 pt-1">
            <button id="qrisConfirmWaBtn" class="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm flex items-center justify-center gap-2">
              <i data-lucide="check-circle" class="w-4 h-4"></i>
              <span>Konfirmasi Bayar via WhatsApp</span>
            </button>
            <button type="button" id="backToCheckoutBtn" class="w-full py-1.5 text-[11px] font-semibold text-brand-charcoalLight hover:text-brand-terracotta transition-colors">
              Ubah Data / Metode Pembayaran
            </button>
          </div>

        </div>
      </div>

      <!-- TOAST NOTIFICATION (Singkat & Rapi) -->
      <div id="nevoraToast" class="fixed top-24 right-4 sm:right-6 z-50 bg-brand-charcoal text-white px-4 py-3 rounded-2xl text-xs font-semibold shadow-2xl border border-white/10 flex items-center gap-2.5 max-w-xs sm:max-w-sm pointer-events-none opacity-0 -translate-y-2 transition-all duration-300">
        <span class="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
          <i data-lucide="check" class="w-3.5 h-3.5"></i>
        </span>
        <span id="toastMessage" class="leading-snug">Barang sudah masuk ke keranjang</span>
      </div>
    `;

    document.body.appendChild(root);

    // Event Listeners for UI
    document.getElementById('closeCartBtn').addEventListener('click', () => this.closeDrawer());
    document.getElementById('continueShoppingBtn').addEventListener('click', () => this.closeDrawer());
    document.getElementById('cartBackdrop').addEventListener('click', () => this.closeDrawer());

    document.getElementById('proceedCheckoutBtn').addEventListener('click', () => {
      if (this.cart.length === 0) {
        this.showToast('Keranjang belanja Anda masih kosong.');
        return;
      }
      this.closeDrawer();
      this.openCheckoutModal();
    });

    const checkoutModal = document.getElementById('checkoutModal');
    const qrisModal = document.getElementById('qrisModal');

    document.getElementById('closeCheckoutBtn').addEventListener('click', () => {
      checkoutModal.classList.add('hidden');
    });
    checkoutModal.addEventListener('click', (e) => {
      if (e.target === checkoutModal) checkoutModal.classList.add('hidden');
    });

    document.getElementById('closeQrisBtn').addEventListener('click', () => {
      qrisModal.classList.add('hidden');
    });
    qrisModal.addEventListener('click', (e) => {
      if (e.target === qrisModal) qrisModal.classList.add('hidden');
    });

    document.getElementById('backToCheckoutBtn').addEventListener('click', () => {
      qrisModal.classList.add('hidden');
      checkoutModal.classList.remove('hidden');
    });

    // Payment Method Radio Visual Toggle
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
      radio.addEventListener('change', (e) => {
        const isQris = e.target.value === 'QRIS';
        const qrisCard = document.getElementById('pmLabelQris');
        const tfCard = document.getElementById('pmLabelTransfer');
        const submitLabel = document.getElementById('checkoutSubmitLabel');

        if (isQris) {
          qrisCard.className = 'payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border-2 border-brand-terracotta bg-brand-terracottaLight/25 flex items-center gap-2 transition-all';
          tfCard.className = 'payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border border-brand-sand bg-white hover:border-brand-charcoalLight/50 flex items-center gap-2 transition-all';
          if (submitLabel) submitLabel.innerText = 'Lanjut Bayar QRIS';
        } else {
          tfCard.className = 'payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border-2 border-brand-terracotta bg-brand-terracottaLight/25 flex items-center gap-2 transition-all';
          qrisCard.className = 'payment-method-card cursor-pointer px-3 py-2.5 rounded-xl border border-brand-sand bg-white hover:border-brand-charcoalLight/50 flex items-center gap-2 transition-all';
          if (submitLabel) submitLabel.innerText = 'Kirim Pesanan ke WhatsApp';
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeDrawer();
        checkoutModal.classList.add('hidden');
        qrisModal.classList.add('hidden');
      }
    });

    // Re-bind Lucide icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  openDrawer() {
    document.getElementById('cartBackdrop').classList.remove('hidden');
    document.getElementById('cartDrawer').classList.remove('translate-x-full');
  }

  closeDrawer() {
    document.getElementById('cartBackdrop').classList.add('hidden');
    document.getElementById('cartDrawer').classList.add('translate-x-full');
  }

  openCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    const total = this.getTotalPrice();
    const count = this.getTotalCount();

    document.getElementById('checkoutSummaryCount').innerText = `${count} barang`;
    document.getElementById('checkoutSummaryTotal').innerText = this.formatIDR(total);

    const summaryList = document.getElementById('checkoutSummaryItems');
    summaryList.innerHTML = this.cart.map(item => `
      <div class="flex justify-between items-center py-1">
        <span>${item.qty}x ${item.name} (${item.color})</span>
        <span class="font-medium">${this.formatIDR(item.price * item.qty)}</span>
      </div>
    `).join('');

    modal.classList.remove('hidden');
  }

  handleCheckoutSubmit(event) {
    event.preventDefault();
    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const city = document.getElementById('custCity').value.trim();
    const address = document.getElementById('custAddress').value.trim();
    const method = document.querySelector('input[name="paymentMethod"]:checked').value;

    const total = this.getTotalPrice();
    const orderId = 'NV-' + Math.floor(100000 + Math.random() * 900000);

    // Save temporary order context
    this.currentOrder = {
      orderId,
      name,
      phone,
      city,
      address,
      method,
      total,
      items: [...this.cart]
    };

    // Close checkout modal
    document.getElementById('checkoutModal').classList.add('hidden');

    if (method === 'QRIS') {
      // Open QRIS Modal
      const qrisModal = document.getElementById('qrisModal');
      document.getElementById('qrisTotalAmount').innerText = this.formatIDR(total);
      document.getElementById('qrisOrderId').innerText = `ID Pesanan: #${orderId}`;

      // Update dynamic QR Code image URL with specific order amount
      const qrData = `00020101021226590014ID.LINKAJA.WWW01189360091100215705350208102157050303UMI51440014ID.CO.QRIS.WWW0215ID10200215705350303UMI520459995303360540${total}5802ID5906NEVORA6007BANDUNG61054011562070703${orderId}6304`;
      const qrImg = document.getElementById('qrisImage');
      const qrFallback = document.getElementById('qrisFallbackSvg');
      if (qrFallback) qrFallback.classList.add('hidden');
      if (qrImg) {
        qrImg.classList.remove('hidden');
        qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrData)}`;
      }

      // Attach WhatsApp Confirmation Handler
      document.getElementById('qrisConfirmWaBtn').onclick = () => {
        this.sendOrderToWhatsApp(this.currentOrder);
      };

      qrisModal.classList.remove('hidden');
    } else {
      // Transfer Manual -> Direct to WhatsApp
      this.sendOrderToWhatsApp(this.currentOrder);
    }
  }

  sendOrderToWhatsApp(order) {
    let itemsText = order.items.map((it, idx) => 
      `${idx + 1}. *${it.name}* (${it.color}) x ${it.qty} = ${this.formatIDR(it.price * it.qty)}`
    ).join('\n');

    let waMessage = 
      `*PESANAN BARU NEVORA*\n` +
      `─────────────────────────\n` +
      `*ID Pesanan:* #${order.orderId}\n` +
      `*Nama Penerima:* ${order.name}\n` +
      `*No. WhatsApp:* ${order.phone}\n` +
      `*Kota/Kab:* ${order.city}\n` +
      `*Alamat Lengkap:* ${order.address}\n\n` +
      `*RINCIAN BARANG:*\n${itemsText}\n\n` +
      `*TOTAL TAGIHAN:* ${this.formatIDR(order.total)}\n` +
      `*METODE PEMBAYARAN:* ${order.method === 'QRIS' ? 'QRIS (Sudah Scan & Bayar)' : 'Transfer Bank Manual'}\n` +
      `─────────────────────────\n` +
      `Halo Admin Nevora, mohon konfirmasi pesanan saya dan infokan nomor resi jika sudah diproses. Terima kasih!`;

    const waUrl = `https://wa.me/${this.adminWhatsApp}?text=${encodeURIComponent(waMessage)}`;
    
    // Clear cart upon order completion
    this.clearCart();
    document.getElementById('qrisModal').classList.add('hidden');
    window.open(waUrl, '_blank');
  }

  render() {
    const count = this.getTotalCount();
    const total = this.getTotalPrice();

    // Update Floating & Header Badges across the page
    document.querySelectorAll('.cart-badge-count').forEach(el => {
      el.innerText = count;
      if (count > 0) {
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });

    const drawerCount = document.getElementById('drawerItemCount');
    if (drawerCount) drawerCount.innerText = `${count} barang`;

    const drawerTotal = document.getElementById('drawerTotalPrice');
    if (drawerTotal) drawerTotal.innerText = this.formatIDR(total);

    const itemsContainer = document.getElementById('cartItemsList');
    if (!itemsContainer) return;

    if (this.cart.length === 0) {
      itemsContainer.innerHTML = `
        <div class="text-center py-12 space-y-4">
          <div class="w-16 h-16 rounded-full bg-brand-warmBeige flex items-center justify-center mx-auto text-brand-charcoalLight">
            <i data-lucide="shopping-bag" class="w-8 h-8"></i>
          </div>
          <h4 class="font-serif font-bold text-brand-charcoal text-lg">Keranjang Masih Kosong</h4>
          <p class="text-xs text-brand-charcoalMuted max-w-xs mx-auto">
            Jelajahi koleksi tas eksklusif Nevora dan pilih model impian Anda sekarang.
          </p>
        </div>
      `;
    } else {
      itemsContainer.innerHTML = this.cart.map(item => `
        <div class="p-3 rounded-xl bg-white border border-brand-sand/80 flex items-center gap-3 shadow-soft">
          <img src="${item.image}" alt="${item.name}" class="w-14 h-14 rounded-lg object-cover border border-brand-sand/50 shrink-0">
          <div class="flex-1 min-w-0">
            <h4 class="font-serif text-xs font-bold text-brand-charcoal truncate">${item.name}</h4>
            <p class="text-[10px] text-brand-terracotta font-medium truncate">${item.color}</p>
            <p class="font-serif text-xs font-bold text-brand-charcoal mt-0.5">${this.formatIDR(item.price)}</p>
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <button onclick="window.nevoraCart.removeItem('${item.id}', '${item.color}')" class="text-brand-charcoalLight hover:text-red-500 transition-colors p-0.5" title="Hapus">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
            <div class="flex items-center border border-brand-sand rounded-md bg-brand-warmBeige/40">
              <button onclick="window.nevoraCart.updateQty('${item.id}', '${item.color}', -1)" class="px-1.5 py-0.5 text-xs text-brand-charcoal hover:bg-brand-sand/50 rounded-l transition-colors">-</button>
              <span class="px-1.5 text-[11px] font-bold text-brand-charcoal">${item.qty}</span>
              <button onclick="window.nevoraCart.updateQty('${item.id}', '${item.color}', 1)" class="px-1.5 py-0.5 text-xs text-brand-charcoal hover:bg-brand-sand/50 rounded-r transition-colors">+</button>
            </div>
          </div>
        </div>
      `).join('');
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  showToast(msg) {
    const toast = document.getElementById('nevoraToast');
    const toastMsg = document.getElementById('toastMessage');
    if (!toast || !toastMsg) return;

    toastMsg.innerText = msg;
    toast.classList.remove('opacity-0', '-translate-y-2');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      toast.classList.add('opacity-0', '-translate-y-2');
    }, 2800);
  }
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  window.nevoraCart = new NevoraCart();
});
