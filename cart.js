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
    this.openDrawer();
    this.showToast(`Berhasil menambahkan ${product.name} ke keranjang!`);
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
      <div id="cartBackdrop" class="fixed inset-0 bg-brand-charcoal/60 backdrop-blur-sm z-50 hidden transition-opacity duration-300"></div>
      
      <div id="cartDrawer" class="fixed inset-y-0 right-0 max-w-md w-full bg-brand-cream z-50 shadow-2xl transform translate-x-full transition-transform duration-300 flex flex-col justify-between">
        
        <!-- Drawer Header -->
        <div class="p-6 border-b border-brand-sand flex items-center justify-between bg-white">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-brand-warmBeige flex items-center justify-center text-brand-terracotta">
              <i data-lucide="shopping-bag" class="w-5 h-5"></i>
            </div>
            <div>
              <h3 class="font-serif text-lg font-bold text-brand-charcoal">Keranjang Belanja</h3>
              <p id="drawerItemCount" class="text-xs text-brand-charcoalLight">0 barang</p>
            </div>
          </div>
          <button id="closeCartBtn" class="p-2 text-brand-charcoal hover:text-brand-terracotta rounded-full hover:bg-brand-warmBeige transition-colors" aria-label="Tutup Keranjang">
            <i data-lucide="x" class="w-6 h-6"></i>
          </button>
        </div>

        <!-- Drawer Body: Items List -->
        <div id="cartItemsList" class="p-6 overflow-y-auto flex-1 space-y-4">
          <!-- Dynamically populated -->
        </div>

        <!-- Drawer Footer -->
        <div class="p-6 border-t border-brand-sand bg-white space-y-4">
          <div class="flex items-center justify-between">
            <span class="text-sm font-semibold text-brand-charcoalMuted">Total Tagihan</span>
            <span id="drawerTotalPrice" class="font-serif text-xl font-bold text-brand-charcoal">Rp 0</span>
          </div>
          <div class="space-y-2">
            <button id="proceedCheckoutBtn" class="w-full py-4 rounded-xl text-xs font-bold uppercase tracking-wider bg-brand-terracotta text-white hover:bg-brand-terracottaDark transition-colors shadow-card flex items-center justify-center gap-2">
              <i data-lucide="credit-card" class="w-4 h-4"></i>
              <span>Lanjut ke Pembayaran & QRIS</span>
            </button>
            <button id="continueShoppingBtn" class="w-full py-2.5 rounded-xl text-xs font-semibold text-brand-charcoalMuted hover:text-brand-terracotta transition-colors">
              Lanjut Belanja Tas Lainnya
            </button>
          </div>
        </div>

      </div>

      <!-- CHECKOUT MODAL -->
      <div id="checkoutModal" class="fixed inset-0 z-50 bg-brand-charcoal/70 backdrop-blur-md hidden flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <div class="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative shadow-2xl border border-brand-sand">
          
          <button id="closeCheckoutBtn" class="absolute top-6 right-6 p-2 rounded-full text-brand-charcoal hover:bg-brand-warmBeige transition-colors" aria-label="Tutup Checkout">
            <i data-lucide="x" class="w-6 h-6"></i>
          </button>

          <div class="mb-6">
            <span class="text-[11px] font-bold uppercase tracking-widest text-brand-terracotta block">Formulir Pesanan Cepat</span>
            <h3 class="font-serif text-2xl font-bold text-brand-charcoal">Selesaikan Pembelian</h3>
            <p class="text-xs text-brand-charcoalMuted mt-1">Lengkapi data penerima di bawah ini untuk proses pengiriman.</p>
          </div>

          <!-- Order Summary Mini Box -->
          <div class="p-4 rounded-2xl bg-brand-warmBeige/60 border border-brand-sand mb-6">
            <div class="flex items-center justify-between text-xs font-semibold text-brand-charcoalMuted mb-2">
              <span>Ringkasan Barang (<span id="checkoutSummaryCount">0</span>)</span>
              <span id="checkoutSummaryTotal" class="font-serif font-bold text-brand-charcoal text-base">Rp 0</span>
            </div>
            <div id="checkoutSummaryItems" class="text-xs text-brand-charcoalLight space-y-1">
              <!-- Item list preview -->
            </div>
          </div>

          <!-- Checkout Form -->
          <form id="checkoutForm" class="space-y-4" onsubmit="window.nevoraCart.handleCheckoutSubmit(event)">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-brand-charcoal mb-1">
                Nama Penerima *
              </label>
              <input type="text" id="custName" required placeholder="Nama lengkap Anda" 
                     class="w-full px-4 py-3 rounded-xl border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-sm">
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-brand-charcoal mb-1">
                  Nomor WhatsApp *
                </label>
                <input type="tel" id="custPhone" required placeholder="08xxxxxxxxxx" 
                       class="w-full px-4 py-3 rounded-xl border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-sm">
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-brand-charcoal mb-1">
                  Kota / Kabupaten *
                </label>
                <input type="text" id="custCity" required placeholder="Contoh: Jakarta Selatan" 
                       class="w-full px-4 py-3 rounded-xl border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-sm">
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-brand-charcoal mb-1">
                Alamat Lengkap Pengiriman *
              </label>
              <textarea id="custAddress" rows="2" required placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan, dan kode pos" 
                        class="w-full px-4 py-3 rounded-xl border border-brand-sand bg-brand-creamSoft focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-terracotta/40 text-sm"></textarea>
            </div>

            <!-- Payment Method Selection -->
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-brand-charcoal mb-2">
                Pilih Metode Pembayaran
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label class="payment-method-card cursor-pointer p-4 rounded-xl border-2 border-brand-terracotta bg-brand-terracottaLight/30 flex items-center gap-3">
                  <input type="radio" name="paymentMethod" value="QRIS" checked class="text-brand-terracotta focus:ring-brand-terracotta">
                  <div>
                    <span class="block text-xs font-bold text-brand-charcoal">QRIS Instant Pay</span>
                    <span class="block text-[10px] text-brand-charcoalLight">BCA, Mandiri, GoPay, OVO, Dana</span>
                  </div>
                </label>

                <label class="payment-method-card cursor-pointer p-4 rounded-xl border border-brand-sand bg-white hover:border-brand-sand/80 flex items-center gap-3">
                  <input type="radio" name="paymentMethod" value="TRANSFER_MANUAL" class="text-brand-terracotta focus:ring-brand-terracotta">
                  <div>
                    <span class="block text-xs font-bold text-brand-charcoal">Transfer Bank Manual</span>
                    <span class="block text-[10px] text-brand-charcoalLight">BCA / Mandiri Virtual Account</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="pt-4">
              <button type="submit" class="w-full py-4 rounded-xl text-xs font-bold uppercase tracking-wider bg-brand-terracotta text-white hover:bg-brand-terracottaDark transition-colors shadow-card flex items-center justify-center gap-2">
                <i data-lucide="qr-code" class="w-4 h-4"></i>
                <span>Tampilkan QRIS & Selesaikan Pesanan</span>
              </button>
            </div>
          </form>

        </div>
      </div>

      <!-- QRIS PAYMENT MODAL -->
      <div id="qrisModal" class="fixed inset-0 z-50 bg-brand-charcoal/80 backdrop-blur-md hidden flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        <div class="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 relative shadow-2xl border border-brand-sand text-center space-y-6">
          
          <button id="closeQrisBtn" class="absolute top-5 right-5 p-2 rounded-full text-brand-charcoal hover:bg-brand-warmBeige transition-colors" aria-label="Tutup QRIS">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>

          <!-- QRIS Header -->
          <div>
            <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold tracking-wider uppercase border border-emerald-200">
              QRIS Nasional Terverifikasi
            </span>
            <h3 class="font-serif text-2xl font-bold text-brand-charcoal mt-2">Scan & Bayar</h3>
            <p class="text-xs text-brand-charcoalMuted">Dukung semua aplikasi m-Banking dan e-Wallet di Indonesia</p>
          </div>

          <!-- Total Amount Highlight -->
          <div class="p-4 rounded-2xl bg-brand-cream border border-brand-sand">
            <p class="text-xs text-brand-charcoalLight">Total Tagihan:</p>
            <p id="qrisTotalAmount" class="font-serif text-3xl font-extrabold text-brand-terracotta">Rp 0</p>
            <p id="qrisOrderId" class="text-[11px] text-brand-charcoalMuted mt-1">ID Pesanan: #NV-202611</p>
          </div>

          <!-- QR Image Container -->
          <div class="p-6 bg-white rounded-2xl border-2 border-dashed border-brand-sand inline-block mx-auto shadow-inner relative group">
            <!-- Simulated Crisp SVG QR Code for NEVORA -->
            <img id="qrisImage" src="https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=00020101021226590014ID.LINKAJA.WWW01189360091100215705350208102157050303UMI51440014ID.CO.QRIS.WWW0215ID10200215705350303UMI5204599953033605802ID5914NEVORA%20JOURNAL6007BANDUNG61054011562070703A0163045E1E" 
                 alt="QRIS Nevora" 
                 class="w-56 h-56 mx-auto rounded-lg">
            
            <div class="mt-3 flex items-center justify-center gap-2 text-[10px] font-semibold text-brand-charcoalLight">
              <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-600"></i>
              <span>NMID: ID1020021570535 · A.N NEVORA</span>
            </div>
          </div>

          <!-- Supported Apps Logos -->
          <div class="text-center">
            <p class="text-[10px] uppercase font-bold tracking-widest text-brand-charcoalLight mb-2">Didukung oleh:</p>
            <div class="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-brand-charcoalMuted">
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">BCA Mobile</span>
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">Livin' Mandiri</span>
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">GoPay</span>
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">OVO</span>
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">Dana</span>
              <span class="px-2.5 py-1 rounded bg-brand-warmBeige text-[11px]">ShopeePay</span>
            </div>
          </div>

          <!-- Confirmation Action -->
          <div class="space-y-3 pt-2">
            <button id="qrisConfirmWaBtn" class="w-full py-4 rounded-xl text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-elevated flex items-center justify-center gap-2">
              <i data-lucide="check-circle" class="w-4 h-4"></i>
              <span>Sudah Bayar? Konfirmasi via WhatsApp</span>
            </button>
            <p class="text-[11px] text-brand-charcoalLight">
              Klik tombol di atas untuk mengirimkan bukti transfer secara langsung ke WhatsApp Admin.
            </p>
          </div>

        </div>
      </div>

      <!-- TOAST NOTIFICATION -->
      <div id="nevoraToast" class="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 bg-brand-charcoal text-white px-5 py-3 rounded-full text-xs font-semibold shadow-2xl flex items-center gap-2 pointer-events-none opacity-0 transition-opacity duration-300">
        <i data-lucide="check" class="w-4 h-4 text-emerald-400"></i>
        <span id="toastMessage">Barang berhasil ditambahkan</span>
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

    document.getElementById('closeCheckoutBtn').addEventListener('click', () => {
      document.getElementById('checkoutModal').classList.add('hidden');
    });

    document.getElementById('closeQrisBtn').addEventListener('click', () => {
      document.getElementById('qrisModal').classList.add('hidden');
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
      const qrData = `00020101021226590014ID.LINKAJA.WWW01189360091100215705350208102157050303UMI51440014ID.CO.QRIS.WWW0215ID10200215705350303UMI520459995303360540${total}5802ID5914NEVORA%20JOURNAL6007BANDUNG61054011562070703${orderId}6304`;
      document.getElementById('qrisImage').src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(qrData)}`;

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
        <div class="p-4 rounded-2xl bg-white border border-brand-sand flex items-center gap-4 shadow-soft">
          <img src="${item.image}" alt="${item.name}" class="w-16 h-16 rounded-xl object-cover border border-brand-sand/50">
          <div class="flex-1 min-w-0">
            <h4 class="font-serif text-sm font-bold text-brand-charcoal truncate">${item.name}</h4>
            <p class="text-[11px] text-brand-terracotta font-medium">Varian: ${item.color}</p>
            <p class="font-serif text-xs font-bold text-brand-charcoal mt-1">${this.formatIDR(item.price)}</p>
          </div>
          <div class="flex flex-col items-end gap-2">
            <button onclick="window.nevoraCart.removeItem('${item.id}', '${item.color}')" class="text-brand-charcoalLight hover:text-red-500 transition-colors p-1" title="Hapus">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
            <div class="flex items-center border border-brand-sand rounded-lg bg-brand-warmBeige/40">
              <button onclick="window.nevoraCart.updateQty('${item.id}', '${item.color}', -1)" class="px-2 py-0.5 text-xs text-brand-charcoal hover:bg-brand-sand/50 rounded-l transition-colors">-</button>
              <span class="px-2 text-xs font-bold text-brand-charcoal">${item.qty}</span>
              <button onclick="window.nevoraCart.updateQty('${item.id}', '${item.color}', 1)" class="px-2 py-0.5 text-xs text-brand-charcoal hover:bg-brand-sand/50 rounded-r transition-colors">+</button>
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
    toast.classList.remove('opacity-0');
    setTimeout(() => {
      toast.classList.add('opacity-0');
    }, 2800);
  }
}

// Global initialization
document.addEventListener('DOMContentLoaded', () => {
  window.nevoraCart = new NevoraCart();
});
