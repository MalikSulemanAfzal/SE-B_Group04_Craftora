
/* Craftora Guard: strip undefined/empty product entries */


/* ==========================================================================
   Craftora - Member 4 Page Controller
   Handles checkout validation, pricing updates, demo order placement,
   stock deduction, and redirect to order-confirmation.html.
   Activated via <body data-page="checkout">.
   ========================================================================== */

(function (root) {
  "use strict";

  const Data = root.CraftoraData;
  const Storage = root.CraftoraStorage;
  const Utils = root.CraftoraUtils;
  const Components = root.CraftoraComponents;

  const PAYMENT_LABELS = {
    cod: "Cash on Delivery (Demo)",
    bank_transfer: "Bank Transfer / IBFT (Demo)",
    mobile_wallet: "Mobile Wallet (Demo)"
  };

  const DELIVERY_LABELS = {
    standard: "Standard",
    express: "Express"
  };

  const PROFILE_FIELDS = [
    "fullName",
    "email",
    "phone",
    "address",
    "city",
    "province",
    "postalCode"
  ];

  function populateProfileForm(formEl, profile) {
    if (!formEl) return;
    const safeProfile = profile && typeof profile === "object" ? profile : {};
    PROFILE_FIELDS.forEach((field) => {
      const input = formEl.elements[field];
      if (input) {
        input.value = safeProfile[field] ? String(safeProfile[field]) : "";
      }
    });
  }

  function readProfileForm(formEl) {
    const data = {};
    PROFILE_FIELDS.forEach((field) => {
      const input = formEl.elements[field];
      data[field] = input ? input.value.trim() : "";
    });
    return data;
  }

  function clearFieldError(formEl, field) {
    if (!formEl || !field) return;
    const input = formEl.elements[field];
    if (input) {
      if (input.classList) {
        input.classList.remove("is-invalid");
        input.removeAttribute("aria-invalid");
      } else if (typeof input.length === "number") {
        Array.from(input).forEach((radio) => radio.removeAttribute("aria-invalid"));
      }
    }
    const fieldset = formEl.querySelector(`[data-choice-fieldset="${field}"]`);
    if (fieldset) fieldset.classList.remove("has-error");

    const errorEl = formEl.querySelector(`[data-error-for="${field}"]`);
    if (errorEl) errorEl.textContent = "";
  }

  function clearFormErrors(formEl, alertEl) {
    if (alertEl) {
      alertEl.hidden = true;
      alertEl.textContent = "";
      alertEl.classList.remove("alert-success", "alert-error");
    }

    formEl.querySelectorAll(".form-control.is-invalid").forEach((el) => {
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    });
    formEl.querySelectorAll(".choice-fieldset.has-error").forEach((el) => {
      el.classList.remove("has-error");
    });
    formEl.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
      el.removeAttribute("aria-invalid");
    });
    formEl.querySelectorAll(".form-error").forEach((el) => {
      el.textContent = "";
    });
  }

  function applyFormErrors(formEl, alertEl, errors, summaryMessage) {
    let firstInvalidTarget = null;

    Object.entries(errors).forEach(([field, message]) => {
      const input = formEl.elements[field];
      const errorEl = formEl.querySelector(`[data-error-for="${field}"]`);
      const fieldset = formEl.querySelector(`[data-choice-fieldset="${field}"]`);

      if (input && input.classList) {
        input.classList.add("is-invalid");
        input.setAttribute("aria-invalid", "true");
        if (!firstInvalidTarget) firstInvalidTarget = input;
      } else if (input && typeof input.length === "number" && input[0]) {
        // Handle RadioNodeList groups (deliveryMethod, paymentMethod)
        Array.from(input).forEach((radio) => radio.setAttribute("aria-invalid", "true"));
        if (fieldset) fieldset.classList.add("has-error");
        if (!firstInvalidTarget) firstInvalidTarget = input[0];
      }

      if (errorEl) {
        errorEl.textContent = message;
      }
    });

    if (alertEl) {
      alertEl.classList.remove("alert-success");
      alertEl.classList.add("alert-error");
      alertEl.textContent = summaryMessage;
      alertEl.hidden = false;
    }

    if (firstInvalidTarget && typeof firstInvalidTarget.focus === "function") {
      firstInvalidTarget.focus();
    }
  }

  function validateMember4FormFields(formData, options = {}) {
    const baseResult = Utils.validateCheckoutForm(formData);
    const errors = { ...baseResult.errors };

    if (!errors.fullName && String(formData.fullName || "").trim().length < 3) {
      errors.fullName = "Please enter your full name (at least 3 characters).";
    }

    if (errors.phone) {
      errors.phone = String(formData.phone || "").trim()
        ? "Enter a valid Pakistani mobile number starting with 03 or +923 (e.g. 0300-1234567)."
        : "Pakistani mobile number is required.";
    }

    if (!errors.address && String(formData.address || "").trim().length < 8) {
      errors.address = "Please enter a complete delivery street address (at least 8 characters).";
    }

    const cityValue = String(formData.city || "").trim();
    if (!errors.city && (cityValue.length < 2 || /^\d+$/.test(cityValue))) {
      errors.city = "Please enter a valid Pakistani city name.";
    }

    if (options.requireDeliveryMethod && !DELIVERY_LABELS[options.deliveryMethod]) {
      errors.deliveryMethod = "Please choose a delivery method (Standard or Express).";
    }

    if (options.requirePaymentMethod && !PAYMENT_LABELS[options.paymentMethod]) {
      errors.paymentMethod = "Please select a demo payment method.";
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  }

  function bindFieldErrorClearOnInput(formEl, validationOptions = {}) {
    const handleClear = (event) => {
      const target = event.target;
      if (!target || !target.name) return;
      clearFieldError(formEl, target.name);
    };

    formEl.addEventListener("input", handleClear);
    formEl.addEventListener("change", handleClear);

    // Polite blur-time validation for contact/address fields
    formEl.addEventListener(
      "blur",
      (event) => {
        const target = event.target;
        if (!target || !target.name || !PROFILE_FIELDS.includes(target.name)) return;
        const formData = readProfileForm(formEl);
        const result = validateMember4FormFields(formData, validationOptions);
        if (result.errors[target.name]) {
          applyFormErrors(formEl, null, { [target.name]: result.errors[target.name] }, "");
        }
      },
      true
    );
  }

  function formatCurrencyPKR(amount) {
    if (Utils && typeof Utils.formatPKR === "function") {
      return Utils.formatPKR(amount);
    }
    const value = Math.round(Number(amount) || 0);
    return `Rs. ${value.toLocaleString("en-PK")}`;
  }

  // Fallback image matches components.js style for consistent presentation
  function getItemThumbFallback(category) {
    const label = Utils.escapeHTML(category || "Craft");
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100">
        <rect width="120" height="100" fill="#EEE9DF"/>
        <circle cx="60" cy="42" r="18" fill="#24483F" opacity="0.16"/>
        <text x="60" y="78" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#24483F">${label}</text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function initCheckoutPage() {
    const state = {
      appliedPromoCode: ""
    };

    const emptyStateEl = document.querySelector("#checkout-empty-state");
    const contentEl = document.querySelector("#checkout-content");
    const formEl = document.querySelector("#checkout-form");
    const itemsListEl = document.querySelector("#checkout-items");
    const stockAlertEl = document.querySelector("#checkout-stock-alert");
    const formAlertEl = document.querySelector("#checkout-form-alert");
    const placeOrderBtn = document.querySelector("#place-order-btn");

    const promoInputEl = document.querySelector("#promo-code");
    const applyPromoBtn = document.querySelector("#apply-promo-btn");
    const removePromoBtn = document.querySelector("#remove-promo-btn");
    const promoFeedbackEl = document.querySelector("#promo-feedback");

    if (!emptyStateEl || !contentEl || !formEl) return;

    /* --- 1. Profile Pre-fill & Choice Card UI Sync --- */

    function prefillCustomerProfile() {
      populateProfileForm(formEl, Storage.getCustomerProfile());
    }

    function syncChoiceCardHighlight(groupName) {
      const cards = formEl.querySelectorAll(`.choice-card[data-choice-group="${groupName}"]`);
      cards.forEach((card) => {
        const radio = card.querySelector('input[type="radio"]');
        card.classList.toggle("is-selected", Boolean(radio && radio.checked));
      });
    }

    function getSelectedRadioValue(name, fallback) {
      const checked = formEl.querySelector(`input[name="${name}"]:checked`);
      return checked ? checked.value : fallback;
    }

    /* --- 2. Cart & Stock Validation --- */

    function validateCartStock(cart) {
      const issues = [];
      const resolvedItems = [];

      for (const entry of cart) {
        const pid = entry && (entry.productId || entry.id || entry.product_id);
        if (!pid || String(pid) === "undefined") continue;
        const product = Data.getProductById(pid);
        const qty = Number(entry.quantity ?? entry.qty ?? 1);

        if (!product) {
          if (entry && entry.productId !== undefined && entry.productId !== null && String(entry.productId).trim() !== "" && String(entry.productId).toLowerCase() !== "undefined") { issues.push(`Product "${entry.productId}" is no longer available in the catalog.`); }
          continue;
        }

        if (!Number.isInteger(qty) || qty < 1) {
          issues.push(`Invalid quantity for "${product.title}". Quantity must be at least 1.`);
        } else if (product.stock <= 0) {
          issues.push(`"${product.title}" is currently out of stock.`);
        } else if (qty > product.stock) {
          issues.push(
            `Only ${product.stock} unit(s) of "${product.title}" left in stock (requested ${qty}).`
          );
        }

        resolvedItems.push({ product, quantity: qty });
      }

      return {
        valid: issues.length === 0 && resolvedItems.length > 0,
        issues,
        resolvedItems
      };
    }

    /* --- 3. Render Order Summary & Totals --- */

    function updateDeliveryCardLabels(subtotal) {
      const standardFeeLabel = document.querySelector("#standard-fee-label");
      if (!standardFeeLabel) return;

      const standardFee = Utils.calculateShipping(subtotal, "standard");
      if (standardFee === 0 && subtotal > 0) {
        standardFeeLabel.textContent = "FREE";
        standardFeeLabel.classList.add("is-free");
      } else {
        standardFeeLabel.textContent = formatCurrencyPKR(standardFee);
        standardFeeLabel.classList.remove("is-free");
      }
    }

    function updateShippingProgress(subtotal) {
      const progressTextEl = document.querySelector("#shipping-progress-text");
      const progressFillEl = document.querySelector("#shipping-progress-fill");
      if (!progressTextEl || !progressFillEl) return;

      const threshold = Utils.PRICING_RULES.FREE_SHIPPING_THRESHOLD;
      const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      progressFillEl.style.width = `${pct}%`;

      if (subtotal >= threshold) {
        progressTextEl.textContent = `You unlocked FREE Standard Delivery (${formatCurrencyPKR(threshold)}+ order)!`;
      } else {
        const remaining = threshold - subtotal;
        progressTextEl.textContent = `Add ${formatCurrencyPKR(remaining)} more for FREE Standard Delivery.`;
      }
    }

    function renderCartSummary() {
      Storage.applyStockOverrides();
      const cart = Storage.getCart();

      if (!cart.length) {
        emptyStateEl.hidden = false;
        contentEl.hidden = true;
        return;
      }

      emptyStateEl.hidden = true;
      contentEl.hidden = false;

      const deliveryMethod = getSelectedRadioValue("deliveryMethod", "standard");
      const summary = Utils.calculateOrderSummary(cart, {
        shippingMethod: deliveryMethod,
        promoCode: state.appliedPromoCode
      });

      const stockCheck = validateCartStock(cart);

      // Render itemized cart lines
      const base = Utils.getBasePath();
      itemsListEl.innerHTML = stockCheck.resolvedItems
        .map(({ product, quantity }) => {
          const safeQty = Math.max(0, Math.floor(Number(quantity) || 0));
          const lineTotal = product.price * safeQty;
          const fallbackURI = getItemThumbFallback(product.category);
          let warningHTML = "";

          if (!Number.isInteger(quantity) || quantity < 1) {
            warningHTML = `<p class="summary-item-warning">Invalid quantity</p>`;
          } else if (product.stock <= 0) {
            warningHTML = `<p class="summary-item-warning">Out of stock</p>`;
          } else if (quantity > product.stock) {
            warningHTML = `<p class="summary-item-warning">Only ${product.stock} left in stock</p>`;
          }

          return `
            <li class="summary-item">
              <img
                src="${Utils.escapeHTML(base + product.image)}"
                alt="${Utils.escapeHTML(product.title)}"
                class="summary-item-thumb"
                data-fallback="${Utils.escapeHTML(fallbackURI)}"
                onerror="this.onerror=null;this.src=this.dataset.fallback;"
              >
              <div class="summary-item-info">
                <p class="summary-item-title">${Utils.escapeHTML(product.title)}</p>
                <p class="summary-item-meta">
                  ${Utils.escapeHTML(formatCurrencyPKR(product.price))} &times; ${Utils.escapeHTML(safeQty)}
                </p>
                ${warningHTML}
              </div>
              <span class="summary-item-total">${Utils.escapeHTML(formatCurrencyPKR(lineTotal))}</span>
            </li>
          `;
        })
        .join("");

      // Show or clear stock validation alert
      if (!stockCheck.valid) {
        stockAlertEl.innerHTML = stockCheck.issues.map(Utils.escapeHTML).join("<br>");
        stockAlertEl.hidden = false;
      } else {
        stockAlertEl.textContent = "";
        stockAlertEl.hidden = true;
      }

      // Update totals & delivery labels
      updateDeliveryCardLabels(summary.subtotal);
      updateShippingProgress(summary.subtotal);

      setElementText("#summary-item-count", summary.itemCount);
      setElementText("#summary-subtotal", formatCurrencyPKR(summary.subtotal));

      const discountRow = document.querySelector("#summary-discount-row");
      if (discountRow) {
        if (summary.discount > 0 && summary.promo.valid) {
          discountRow.hidden = false;
          setElementText("#summary-promo-label", summary.promo.code);
          setElementText("#summary-discount", `- ${formatCurrencyPKR(summary.discount)}`);
        } else {
          discountRow.hidden = true;
        }
      }

      setElementText("#summary-method-label", DELIVERY_LABELS[deliveryMethod] || "Standard");
      setElementText(
        "#summary-shipping",
        summary.shipping === 0 ? "Free" : formatCurrencyPKR(summary.shipping)
      );
      setElementText("#summary-total", formatCurrencyPKR(summary.total));

      // Direct fallback calculation from rendered resolvedItems so totals never stay Rs. 0
      if (Array.isArray(stockCheck.resolvedItems) && stockCheck.resolvedItems.length > 0) {
        const calcQty = stockCheck.resolvedItems.reduce((acc, r) => acc + Math.max(0, Math.floor(Number(r.quantity) || 0)), 0);
        const calcSubtotal = stockCheck.resolvedItems.reduce((acc, r) => {
          const price = Number(r.product && r.product.price) || 0;
          const q = Math.max(0, Math.floor(Number(r.quantity) || 0));
          return acc + price * q;
        }, 0);
        const promoVal = String(state.appliedPromoCode || "").trim().toUpperCase();
        const calcDiscount = promoVal === "CRAFT10" ? Math.min(1500, Math.round(calcSubtotal * 0.1)) : 0;
        const calcShipping = deliveryMethod === "express" ? 450 : (calcSubtotal >= 10000 ? 0 : 250);
        const calcTotal = Math.max(0, calcSubtotal - calcDiscount) + calcShipping;

        setElementText("#summary-item-count", calcQty);
        setElementText("#summary-subtotal", formatCurrencyPKR(calcSubtotal));
        if (calcDiscount > 0) {
          if (discountRow) discountRow.hidden = false;
          setElementText("#summary-discount", `- ${formatCurrencyPKR(calcDiscount)}`);
        }
        setElementText("#summary-shipping", calcShipping === 0 ? "Free" : formatCurrencyPKR(calcShipping));
        setElementText("#summary-total", formatCurrencyPKR(calcTotal));
      }

      // Direct fallback calculation from rendered resolvedItems so totals never stay Rs. 0
      if (Array.isArray(stockCheck.resolvedItems) && stockCheck.resolvedItems.length > 0) {
        const calcQty = stockCheck.resolvedItems.reduce((acc, r) => acc + Math.max(0, Math.floor(Number(r.quantity) || 0)), 0);
        const calcSubtotal = stockCheck.resolvedItems.reduce((acc, r) => {
          const price = Number(r.product && r.product.price) || 0;
          const q = Math.max(0, Math.floor(Number(r.quantity) || 0));
          return acc + price * q;
        }, 0);
        const promoVal = String(state.appliedPromoCode || "").trim().toUpperCase();
        const calcDiscount = promoVal === "CRAFT10" ? Math.min(1500, Math.round(calcSubtotal * 0.1)) : 0;
        const calcShipping = deliveryMethod === "express" ? 450 : (calcSubtotal >= 10000 ? 0 : 250);
        const calcTotal = Math.max(0, calcSubtotal - calcDiscount) + calcShipping;

        setElementText("#summary-item-count", calcQty);
        setElementText("#summary-subtotal", formatCurrencyPKR(calcSubtotal));
        if (calcDiscount > 0) {
          if (discountRow) discountRow.hidden = false;
          setElementText("#summary-discount", `- ${formatCurrencyPKR(calcDiscount)}`);
        }
        setElementText("#summary-shipping", calcShipping === 0 ? "Free" : formatCurrencyPKR(calcShipping));
        setElementText("#summary-total", formatCurrencyPKR(calcTotal));
      }

      if (placeOrderBtn) {
        placeOrderBtn.disabled = !stockCheck.valid;
      }
    }

    /* --- 4. Promo Code Handlers --- */

    function handlePromoApply() {
      const cart = Storage.getCart();
      const deliveryMethod = getSelectedRadioValue("deliveryMethod", "standard");
      const currentSummary = Utils.calculateOrderSummary(cart, {
        shippingMethod: deliveryMethod
      });

      const codeInput = promoInputEl ? promoInputEl.value : "";
      const result = Utils.validatePromoCode(codeInput, currentSummary.subtotal);

      promoFeedbackEl.classList.remove("is-success", "is-error");

      if (result.valid) {
        state.appliedPromoCode = result.code;
        promoInputEl.value = result.code;
        promoFeedbackEl.textContent = result.message;
        promoFeedbackEl.classList.add("is-success");
        removePromoBtn.hidden = false;
        if (Components) Components.showToast(`Promo code ${result.code} applied.`);
      } else {
        state.appliedPromoCode = "";
        promoFeedbackEl.textContent = result.message;
        promoFeedbackEl.classList.add("is-error");
        removePromoBtn.hidden = true;
      }

      renderCartSummary();
    }

    function handlePromoRemove() {
      state.appliedPromoCode = "";
      if (promoInputEl) promoInputEl.value = "";
      promoFeedbackEl.textContent = "Promo code removed.";
      promoFeedbackEl.classList.remove("is-success", "is-error");
      removePromoBtn.hidden = true;
      renderCartSummary();
    }

    /* --- 5. Form Field Validation UI Helpers --- */

    function clearFieldErrors() {
      clearFormErrors(formEl, formAlertEl);
    }

    function showFieldErrors(errors) {
      applyFormErrors(
        formEl,
        formAlertEl,
        errors,
        "Please review and correct the highlighted fields before placing your demo order."
      );
    }

    /* --- 6. Submit Demo Order --- */

    function handleCheckoutSubmit(event) {
      event.preventDefault();
      clearFieldErrors();

      const cart = Storage.getCart();
      if (!cart.length) {
        renderCartSummary();
        return;
      }

      // 1) Validate form fields, delivery method, and demo payment selection
      const formData = readProfileForm(formEl);
      const deliveryMethod = getSelectedRadioValue("deliveryMethod", "");
      const paymentMethod = getSelectedRadioValue("paymentMethod", "");

      const validation = validateMember4FormFields(formData, {
        requireDeliveryMethod: true,
        deliveryMethod,
        requirePaymentMethod: true,
        paymentMethod
      });

      if (!validation.valid) {
        showFieldErrors(validation.errors);
        return;
      }

      // 2) Re-validate cart quantities and live stock
      const stockCheck = validateCartStock(cart);
      if (!stockCheck.valid) {
        renderCartSummary();
        formAlertEl.textContent = "Please resolve the stock or quantity issues in your order summary.";
        formAlertEl.hidden = false;
        return;
      }

      // 3) Compute final pricing snapshot
      const summary = Utils.calculateOrderSummary(cart, {
        shippingMethod: deliveryMethod,
        promoCode: state.appliedPromoCode
      });

      const orderItems = stockCheck.resolvedItems.map(({ product, quantity }) => ({
        productId: product.id,
        title: product.title,
        category: product.category,
        region: product.region,
        artisanId: product.artisanId,
        unitPrice: product.price,
        quantity,
        lineTotal: product.price * quantity,
        image: product.image
      }));

      // 4) Persist customer profile if opted in
      if (formEl.elements.saveProfile && formEl.elements.saveProfile.checked) {
        Storage.saveCustomerProfile(formData);
      }

      // 5) Save demo order in localStorage (generates unique ID and ISO date)
      const createdOrder = Storage.createOrder({
        customer: formData,
        deliveryMethod,
        deliveryMethodLabel: DELIVERY_LABELS[deliveryMethod],
        paymentMethod,
        paymentMethodLabel: PAYMENT_LABELS[paymentMethod],
        promoCode: summary.promo.valid ? summary.promo.code : "",
        items: orderItems,
        pricing: {
          itemCount: summary.itemCount,
          subtotal: summary.subtotal,
          discount: summary.discount,
          shipping: summary.shipping,
          total: summary.total
        }
      });

      // 6) Deduct stock & clear cart
      Storage.deductStock(orderItems);
      Storage.clearCart();

      // 7) Redirect to order confirmation page
      root.location.href = `order-confirmation.html?orderId=${encodeURIComponent(createdOrder.id)}`;
    }

    /* --- 7. Event Listeners & Initial Render --- */

    formEl.addEventListener("change", (event) => {
      if (event.target.name === "deliveryMethod") {
        syncChoiceCardHighlight("deliveryMethod");
        renderCartSummary();
      } else if (event.target.name === "paymentMethod") {
        syncChoiceCardHighlight("paymentMethod");
      }
    });

    // Clear individual field error as user types
    bindFieldErrorClearOnInput(formEl);

    if (applyPromoBtn) {
      applyPromoBtn.addEventListener("click", handlePromoApply);
    }

    if (removePromoBtn) {
      removePromoBtn.addEventListener("click", handlePromoRemove);
    }

    if (promoInputEl) {
      promoInputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          handlePromoApply();
        }
      });
    }

    formEl.addEventListener("submit", handleCheckoutSubmit);

    // Sync checkout view if cart changes elsewhere
    root.addEventListener("craftora:storage-change", (event) => {
      if (event.detail && event.detail.section === "cart") {
        renderCartSummary();
      }
    });

    prefillCustomerProfile();
    syncChoiceCardHighlight("deliveryMethod");
    syncChoiceCardHighlight("paymentMethod");
    renderCartSummary();
  }

  /* --- Order Confirmation Page Controller --- */

  function formatOrderDateTime(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Just now";
    return date.toLocaleString("en-PK", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function resolveConfirmationOrder() {
    if (!Storage) return null;
    const params = new URLSearchParams(root.location ? root.location.search : "");
    const requestedId = params.get("orderId");

    if (requestedId) {
      const match = Storage.getOrderById(requestedId);
      return match && typeof match === "object" ? match : null;
    }

    const lastOrderId = Storage.getLastOrderId();
    if (lastOrderId) {
      const byLastId = Storage.getOrderById(lastOrderId);
      if (byLastId && typeof byLastId === "object") return byLastId;
    }

    const orders = Storage.getOrders();
    if (Array.isArray(orders) && orders.length && orders[0] && typeof orders[0] === "object") {
      return orders[0];
    }
    return null;
  }

  function initOrderConfirmationPage() {
    const emptyStateEl = document.querySelector("#confirmation-empty-state");
    const contentEl = document.querySelector("#confirmation-content");
    if (!emptyStateEl || !contentEl) return;

    const order = resolveConfirmationOrder();
    if (!order) {
      emptyStateEl.hidden = false;
      contentEl.hidden = true;

      const emptyMsgEl = document.querySelector("#confirmation-empty-message");
      const returnCheckoutBtn = document.querySelector("#conf-return-checkout-btn");
      const cartCount = Storage ? Number(Storage.getCartCount()) || 0 : 0;

      if (cartCount > 0) {
        if (emptyMsgEl) {
          emptyMsgEl.textContent =
            "You haven't placed a demo order yet, and you have items waiting in your cart. Complete checkout to generate your demo receipt.";
        }
        if (returnCheckoutBtn) returnCheckoutBtn.hidden = false;
      } else if (returnCheckoutBtn) {
        returnCheckoutBtn.hidden = true;
      }
      return;
    }

    emptyStateEl.hidden = true;
    contentEl.hidden = false;

    const base = Utils.getBasePath();
    const customer = order.customer && typeof order.customer === "object" ? order.customer : {};
    const pricing = order.pricing && typeof order.pricing === "object" ? order.pricing : {};
    const items = Array.isArray(order.items)
      ? order.items.filter((item) => item && typeof item === "object")
      : [];

    // Order metadata & reference
    setElementText("#conf-order-id", order.id || "Demo Reference Unavailable");
    setElementText(
      "#conf-order-date",
      order.createdAt ? formatOrderDateTime(order.createdAt) : "Date unavailable"
    );
    setElementText("#conf-order-status", order.status || "Confirmed (Demo)");

    // Purchased items list (with artisan, category, region, unit price, qty, and line total)
    const itemsEl = document.querySelector("#conf-items");
    if (itemsEl) {
      if (!items.length) {
        itemsEl.innerHTML = `
          <li class="dashboard-empty-box">
            No itemized products were recorded for this demo order.
          </li>
        `;
      } else {
        itemsEl.innerHTML = items
          .map((item) => {
            const product = Data ? Data.getProductById(item.productId) : null;
            const artisanId = item.artisanId || (product ? product.artisanId : "");
            const artisan = Data && artisanId ? Data.getArtisanById(artisanId) : null;
            const category = item.category || (product ? product.category : "Craft");
            const region = item.region || (product ? product.region : "");
            const imgPath = item.image || (product ? product.image : "");
            const fallbackURI = getItemThumbFallback(category);
            const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
            const unitPrice = Number(item.unitPrice) || (product ? product.price : 0);
            const lineTotal = Number(item.lineTotal) || unitPrice * qty;

            const metaDetails = [
              `${formatCurrencyPKR(unitPrice)} × ${qty}`,
              category,
              region,
              artisan ? `By ${artisan.name}` : ""
            ]
              .filter(Boolean)
              .join(" • ");

            return `
              <li class="summary-item">
                <img
                  src="${Utils.escapeHTML(base + imgPath)}"
                  alt="${Utils.escapeHTML(item.title || "Handcrafted item")}"
                  class="summary-item-thumb"
                  data-fallback="${Utils.escapeHTML(fallbackURI)}"
                  onerror="this.onerror=null;this.src=this.dataset.fallback;"
                >
                <div class="summary-item-info">
                  <p class="summary-item-title">${Utils.escapeHTML(item.title || (product ? product.title : "Handcrafted Item"))}</p>
                  <p class="summary-item-meta">${Utils.escapeHTML(metaDetails)}</p>
                </div>
                <span class="summary-item-total">${Utils.escapeHTML(formatCurrencyPKR(lineTotal))}</span>
              </li>
            `;
          })
          .join("");
      }
    }

    // Pricing breakdown
    const computedSubtotal = items.reduce((sum, item) => {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      const unitPrice = Number(item.unitPrice) || 0;
      return sum + (Number(item.lineTotal) || unitPrice * qty);
    }, 0);
    const itemCount =
      Number(pricing.itemCount) ||
      items.reduce((sum, item) => sum + Math.max(1, Math.floor(Number(item.quantity) || 1)), 0);
    const subtotal = pricing.subtotal !== undefined ? Number(pricing.subtotal) || 0 : computedSubtotal;
    const discount = Number(pricing.discount) || 0;
    const shipping = Number(pricing.shipping) || 0;
    const total =
      pricing.total !== undefined
        ? Number(pricing.total) || 0
        : Math.max(0, subtotal - discount) + shipping;
    const deliveryLabel =
      order.deliveryMethodLabel || DELIVERY_LABELS[order.deliveryMethod] || "Standard";

    setElementText("#conf-item-count", itemCount);
    setElementText("#conf-subtotal", formatCurrencyPKR(subtotal));

    const discountRow = document.querySelector("#conf-discount-row");
    if (discountRow) {
      if (discount > 0) {
        discountRow.hidden = false;
        setElementText("#conf-promo-code", order.promoCode || "CRAFT10");
        setElementText("#conf-discount", `- ${formatCurrencyPKR(discount)}`);
      } else {
        discountRow.hidden = true;
      }
    }

    setElementText("#conf-delivery-label", deliveryLabel);
    setElementText("#conf-shipping", shipping === 0 ? "Free" : formatCurrencyPKR(shipping));
    setElementText("#conf-total", formatCurrencyPKR(total));

    // Customer contact & delivery address details
    const fullAddress = [
      customer.address,
      customer.city,
      customer.province,
      customer.postalCode
    ]
      .filter(Boolean)
      .join(", ");

    const customerDetailsEl = document.querySelector("#conf-customer-details");
    if (customerDetailsEl) {
      customerDetailsEl.innerHTML = `
        <div class="detail-row">
          <dt>Full Name</dt>
          <dd>${Utils.escapeHTML(customer.fullName || "—")}</dd>
        </div>
        <div class="detail-row">
          <dt>Email</dt>
          <dd>${Utils.escapeHTML(customer.email || "—")}</dd>
        </div>
        <div class="detail-row">
          <dt>Mobile</dt>
          <dd>${Utils.escapeHTML(customer.phone || "—")}</dd>
        </div>
        <div class="detail-row">
          <dt>Delivery Address</dt>
          <dd>${Utils.escapeHTML(fullAddress || "—")}</dd>
        </div>
        <div class="detail-row">
          <dt>Delivery Method</dt>
          <dd>${Utils.escapeHTML(deliveryLabel)} Delivery</dd>
        </div>
      `;
    }

    // Demo payment method label
    const paymentLabel =
      order.paymentMethodLabel || PAYMENT_LABELS[order.paymentMethod] || "Demo Payment";
    setElementText("#conf-payment-method", paymentLabel);
    setElementText("#conf-payment-total", formatCurrencyPKR(total));
  }

  /* --- Customer Dashboard Page Controller --- */

  function getInitials(name) {
    const cleaned = String(name || "").trim();
    if (!cleaned) return "CR";
    return cleaned
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  }

  function setElementText(selector, value) {
    const el = document.querySelector(selector);
    if (el) el.textContent = String(value ?? "");
  }

  function initCustomerDashboardPage() {
    const profileForm = document.querySelector("#profile-form");
    const profileFeedbackEl = document.querySelector("#profile-feedback");

    function renderProfileSummary() {
      const rawProfile = Storage ? Storage.getCustomerProfile() : {};
      const profile = rawProfile && typeof rawProfile === "object" ? rawProfile : {};
      const welcomeEl = document.querySelector("#dashboard-welcome");
      const avatarEl = document.querySelector("#profile-avatar");
      const nameEl = document.querySelector("#summary-full-name");
      const locationEl = document.querySelector("#summary-location");
      const listEl = document.querySelector("#profile-summary-list");

      const fullName = String(profile.fullName || "").trim();
      const hasName = Boolean(fullName);
      if (welcomeEl) {
        welcomeEl.textContent = hasName
          ? `Welcome back, ${fullName}! Review your saved details and local demo orders.`
          : "Welcome to your Craftora dashboard. Save your profile below for faster demo checkout.";
      }

      if (avatarEl) avatarEl.textContent = getInitials(fullName);
      if (nameEl) nameEl.textContent = hasName ? fullName : "Guest Customer";

      const cityProvince = [profile.city, profile.province]
        .map((part) => String(part || "").trim())
        .filter(Boolean)
        .join(", ");
      if (locationEl) {
        locationEl.textContent = cityProvince || "No saved city or province yet";
      }

      if (listEl) {
        listEl.innerHTML = `
          <div class="detail-row">
            <dt>Email</dt>
            <dd>${Utils.escapeHTML(profile.email || "Not set")}</dd>
          </div>
          <div class="detail-row">
            <dt>Mobile</dt>
            <dd>${Utils.escapeHTML(profile.phone || "Not set")}</dd>
          </div>
          <div class="detail-row">
            <dt>Street Address</dt>
            <dd>${Utils.escapeHTML(profile.address || "Not set")}</dd>
          </div>
          <div class="detail-row">
            <dt>Postal Code</dt>
            <dd>${Utils.escapeHTML(profile.postalCode || "Not set")}</dd>
          </div>
        `;
      }
    }

    function renderStatsAndOrders() {
      const rawOrders = Storage ? Storage.getOrders() : [];
      const orders = Array.isArray(rawOrders)
        ? rawOrders.filter((order) => order && typeof order === "object")
        : [];
      const rawWishlist = Storage ? Storage.getWishlist() : [];
      const wishlist = Array.isArray(rawWishlist) ? rawWishlist : [];
      const cartCount = Storage ? Number(Storage.getCartCount()) || 0 : 0;

      const totalOrders = orders.length;
      const totalSpend = orders.reduce((sum, order) => {
        const orderTotal = order.pricing ? Number(order.pricing.total) || 0 : 0;
        return sum + orderTotal;
      }, 0);

      setElementText("#stat-total-orders", totalOrders);
      setElementText("#stat-total-spend", formatCurrencyPKR(totalSpend));
      setElementText("#stat-wishlist-count", wishlist.length);
      setElementText("#stat-cart-count", cartCount);

      setElementText("#shortcut-cart-count", cartCount);
      setElementText("#shortcut-wishlist-count", wishlist.length);
      setElementText("#shortcut-orders-count", totalOrders);

      // Latest order card
      const latestContainer = document.querySelector("#latest-order-container");
      if (latestContainer) {
        if (!orders.length) {
          latestContainer.innerHTML = `
            <div class="dashboard-empty-box">
              <p>No demo orders placed yet. Explore Pakistani handicrafts to place your first demo order.</p>
              <a href="marketplace.html" class="btn btn-primary btn-sm">Continue Shopping</a>
            </div>
          `;
        } else {
          const latest = orders[0];
          const latestId = latest.id ? String(latest.id) : "";
          const items = Array.isArray(latest.items) ? latest.items : [];
          const itemCount =
            (latest.pricing && Number(latest.pricing.itemCount)) ||
            items.reduce((sum, item) => sum + (item ? Number(item.quantity) || 0 : 0), 0);
          const total = latest.pricing ? Number(latest.pricing.total) || 0 : 0;
          const dateText = latest.createdAt
            ? formatOrderDateTime(latest.createdAt)
            : "Date unavailable";
          const receiptHref = latestId
            ? `order-confirmation.html?orderId=${encodeURIComponent(latestId)}`
            : "order-confirmation.html";

          latestContainer.innerHTML = `
            <div class="latest-order-box">
              <div class="latest-order-top">
                <strong>${Utils.escapeHTML(latestId || "Demo Order")}</strong>
                <span class="badge badge-success">${Utils.escapeHTML(latest.status || "Confirmed (Demo)")}</span>
              </div>
              <dl class="detail-list">
                <div class="detail-row">
                  <dt>Date</dt>
                  <dd>${Utils.escapeHTML(dateText)}</dd>
                </div>
                <div class="detail-row">
                  <dt>Items</dt>
                  <dd>${Utils.escapeHTML(itemCount)} item(s)</dd>
                </div>
                <div class="detail-row">
                  <dt>Demo Total</dt>
                  <dd>${Utils.escapeHTML(formatCurrencyPKR(total))}</dd>
                </div>
              </dl>
              <div>
                <a href="${receiptHref}" class="btn btn-outline btn-sm">
                  View Demo Receipt
                </a>
              </div>
            </div>
          `;
        }
      }

      // Recent orders list (up to 5 most recent)
      const recentContainer = document.querySelector("#recent-orders-container");
      if (recentContainer) {
        if (!orders.length) {
          recentContainer.innerHTML = `
            <div class="dashboard-empty-box">
              <p>Your recent demo order history will appear here once an order is placed.</p>
            </div>
          `;
        } else {
          const recentListHTML = orders
            .slice(0, 5)
            .map((order) => {
              const orderId = order.id ? String(order.id) : "";
              const total = order.pricing ? Number(order.pricing.total) || 0 : 0;
              const count = Array.isArray(order.items) ? order.items.length : 0;
              const formattedDate = Utils.formatDate(order.createdAt) || "Date unavailable";
              const receiptHref = orderId
                ? `order-confirmation.html?orderId=${encodeURIComponent(orderId)}`
                : "order-confirmation.html";
              return `
                <li class="recent-order-item">
                  <div>
                    <strong>${Utils.escapeHTML(orderId || "Demo Order")}</strong>
                    <p class="recent-order-meta">
                      ${Utils.escapeHTML(formattedDate)} &bull; ${Utils.escapeHTML(count)} product line(s)
                    </p>
                  </div>
                  <div class="recent-order-right">
                    <strong>${Utils.escapeHTML(formatCurrencyPKR(total))}</strong>
                    <a href="${receiptHref}" class="btn btn-outline btn-sm">
                      Receipt
                    </a>
                  </div>
                </li>
              `;
            })
            .join("");

          recentContainer.innerHTML = `<ul class="recent-orders-list">${recentListHTML}</ul>`;
        }
      }
    }

    function handleProfileSave(event) {
      event.preventDefault();
      if (!profileForm) return;
      clearFormErrors(profileForm, profileFeedbackEl);

      const formData = readProfileForm(profileForm);
      const validation = validateMember4FormFields(formData);

      if (!validation.valid) {
        applyFormErrors(
          profileForm,
          profileFeedbackEl,
          validation.errors,
          "Please fix the highlighted profile fields before saving."
        );
        return;
      }

      Storage.saveCustomerProfile(formData);
      renderProfileSummary();

      if (profileFeedbackEl) {
        profileFeedbackEl.classList.remove("alert-error");
        profileFeedbackEl.classList.add("alert-success");
        profileFeedbackEl.textContent = "Profile saved locally! Checkout will pre-fill these details.";
        profileFeedbackEl.hidden = false;
      }

      if (Components) {
        Components.showToast("Customer profile saved.");
      }
    }

    if (profileForm) {
      populateProfileForm(profileForm, Storage ? Storage.getCustomerProfile() : {});
      bindFieldErrorClearOnInput(profileForm);
      profileForm.addEventListener("submit", handleProfileSave);
    }

    function refreshDashboard(event) {
      renderStatsAndOrders();
      renderProfileSummary();
      if (profileForm && event && event.detail && event.detail.section === "profile") {
        populateProfileForm(profileForm, Storage ? Storage.getCustomerProfile() : {});
      }
    }

    root.addEventListener("craftora:storage-change", refreshDashboard);
    root.addEventListener("storage", () => {
      renderStatsAndOrders();
      renderProfileSummary();
      if (profileForm) {
        populateProfileForm(profileForm, Storage ? Storage.getCustomerProfile() : {});
      }
    });

    renderProfileSummary();
    renderStatsAndOrders();
  }

  /* --- Page Router (data-page attribute) --- */
  function initMember4Pages() {
    const page = document.body ? document.body.dataset.page : "";
    if (page === "checkout") {
      initCheckoutPage();
    } else if (page === "order-confirmation") {
      initOrderConfirmationPage();
    } else if (page === "customer-dashboard") {
      initCustomerDashboardPage();
    }
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initMember4Pages);
  }

  root.CraftoraMember4 = {
    initCheckoutPage,
    initOrderConfirmationPage,
    initCustomerDashboardPage
  };
})(typeof window !== "undefined" ? window : globalThis);

/* Sync Standard Delivery radio card rate with PKR threshold (Free >= 10,000 else Rs. 250) */
(() => {
  const syncStandardLabel = () => {
    const label = document.getElementById("standard-delivery-rate-label");
    if (!label) return;
    let subtotal = 0;
    try {
      const raw = localStorage.getItem("craftora_cart");
      const items = raw ? JSON.parse(raw) : [];
      if (Array.isArray(items)) {
        subtotal = items.reduce((sum, it) => {
          const price = Number(it.price || it.unitPrice || 0);
          const qty = Number(it.quantity || it.qty || 1);
          return sum + price * qty;
        }, 0);
      }
    } catch (_) {}
    label.textContent = subtotal >= 10000 ? "Rs. 0 (Free)" : "Rs. 250";
  };
  document.addEventListener("DOMContentLoaded", syncStandardLabel);
  window.addEventListener("storage", syncStandardLabel);
  setTimeout(syncStandardLabel, 150);
})();
