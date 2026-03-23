// --------------------------------------------------------------
  // البيانات الأساسية (تخزين محلي)
  // --------------------------------------------------------------
  let appState = {
    balance: 0,           // رصيد الخزينة
    orders: [],           // { id, name, price }
    expenses: []          // { id, description, amount, date }
  };

  const STORAGE_KEY = "SmartTreasuryAppV2";
  let activeTab = "treasury";   // التبويب الحالي

  // تحميل البيانات
  function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        appState.balance = data.balance ?? 0;
        appState.orders = data.orders ?? [];
        appState.expenses = data.expenses ?? [];
      } catch(e) { console.warn(e); }
    }
    // بيانات افتراضية للطلبات إن كانت فارغة
    if (appState.orders.length === 0) {
      appState.orders = [
        { id: Date.now()+1, name: "منتج ذهبي", price: 299.99 },
        { id: Date.now()+2, name: "خدمة استشارية", price: 450.00 },
        { id: Date.now()+3, name: "طلب سريع", price: 89.50 }
      ];
    }
    saveToLocal();
  }

  function saveToLocal() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      balance: appState.balance,
      orders: appState.orders,
      expenses: appState.expenses
    }));
  }

  // دالة إضافة مصروف
  function addExpenseRecord(amount, description) {
    const newExp = {
      id: Date.now(),
      description: description && description.trim() !== "" ? description.trim() : "خصم بالكود",
      amount: amount,
      date: new Date().toISOString()
    };
    appState.expenses.push(newExp);
    saveToLocal();
  }

  // حساب إجمالي المصروفات
  function getTotalExpenses() {
    return appState.expenses.reduce((sum, e) => sum + e.amount, 0);
  }

  // --------------------------------------------------------------
  // عرض الشاشات (كل شاشة مستقلة)
  // --------------------------------------------------------------
  function renderTreasuryScreen() {
    return `
      <div class="balance-hero">
        <div><i class="fas fa-coins"></i> رصيد الخزينة المحفوظة</div>
        <div class="balance-amount" id="treasuryBalanceDisplay">${appState.balance.toFixed(2)}</div>
        <div>ر.س</div>
      </div>
      <div class="card">
        <h3><i class="fas fa-key"></i> عمليات الكود السري (922010)</h3>
        <div class="code-badge"><i class="fas fa-lock"></i> الكود: 922010 للإضافة والخصم</div>
        <div class="input-group">
          <label>المبلغ (ر.س)</label>
          <input type="number" id="amountValue" placeholder="أدخل المبلغ" step="0.01">
        </div>
        <div class="input-group">
          <label>الكود السري</label>
          <input type="password" id="secretCode" placeholder="******" autocomplete="off">
        </div>
        <div class="flex-row">
          <button class="btn btn-primary" id="addBalanceBtn"><i class="fas fa-plus-circle"></i> إضافة رصيد</button>
          <button class="btn btn-danger" id="deductBalanceBtn"><i class="fas fa-minus-circle"></i> خصم (مصروف)</button>
        </div>
        <div class="input-group" style="margin-top:0.8rem">
          <label>سبب الخصم (اختياري)</label>
          <input type="text" id="expenseNote" placeholder="مثل: مشتريات، فواتير...">
        </div>
      </div>
    `;
  }

  function renderOrdersScreen() {
    // ترتيب الطلبات (افتراضي حسب الاسم)
    let ordersCopy = [...appState.orders];
    ordersCopy.sort((a,b) => a.name.localeCompare(b.name, 'ar'));
    let ordersHtml = ordersCopy.map(order => `
      <div class="order-item">
        <div><i class="fas fa-box"></i> <strong>${escapeHtml(order.name)}</strong></div>
        <div><span style="color:#b45f2b; font-weight:bold;">${order.price.toFixed(2)} ر.س</span>
        <button class="btn btn-sm" style="background:#f0d8c2; margin-right:8px;" data-id="${order.id}" onclick="deleteOrder(${order.id})"><i class="fas fa-trash-alt"></i></button></div>
      </div>
    `).join('');
    if (ordersCopy.length === 0) ordersHtml = "<div style='text-align:center; padding:1rem;'>لا توجد طلبات</div>";
    return `
      <div class="card">
        <h3><i class="fas fa-shopping-cart"></i> الطلبات والأسعار</h3>
        <div class="flex-row" style="margin-bottom:1rem;">
          <button class="btn btn-outline" id="sortOrdersByNameBtn"><i class="fas fa-sort-alpha-down"></i> ترتيب بالاسم</button>
          <button class="btn btn-outline" id="sortOrdersByPriceBtn"><i class="fas fa-sort-numeric-down"></i> ترتيب بالسعر</button>
        </div>
        <div id="ordersListContainer">${ordersHtml}</div>
        <hr>
        <div class="input-group">
          <input type="text" id="orderName" placeholder="اسم الطلب">
        </div>
        <div class="input-group">
          <input type="number" id="orderPrice" placeholder="السعر (ر.س)" step="0.01">
        </div>
        <button class="btn btn-primary" id="addOrderBtn"><i class="fas fa-plus"></i> إضافة طلب جديد</button>
      </div>
    `;
  }

  function renderSettingsScreen() {
    const totalExp = getTotalExpenses().toFixed(2);
    let expensesHtml = "";
    if (appState.expenses.length === 0) {
      expensesHtml = "<div style='text-align:center; padding:1rem;'>لا توجد مصروفات مسجلة</div>";
    } else {
      expensesHtml = [...appState.expenses].reverse().map(exp => {
        const dateObj = new Date(exp.date);
        const dateStr = `${dateObj.toLocaleDateString('ar-EG')} ${dateObj.toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'})}`;
        return `<div class="expense-item"><div><i class="fas fa-receipt"></i> ${escapeHtml(exp.description)}</div><div>${exp.amount.toFixed(2)} ر.س <span style="font-size:0.7rem;">${dateStr}</span></div></div>`;
      }).join('');
    }
    return `
      <div class="card">
        <h3><i class="fas fa-chart-line"></i> الإعدادات - النظرة المالية</h3>
        <div class="flex-row" style="justify-content:space-between;">
          <div><strong>💰 الخزينة الحالية:</strong> <span id="settingsBalance">${appState.balance.toFixed(2)}</span> ر.س</div>
          <div><strong>📉 إجمالي المصروفات:</strong> <span id="settingsTotalExp">${totalExp}</span> ر.س</div>
        </div>
        <hr>
        <h4><i class="fas fa-list-ul"></i> قائمة المصروفات المسجلة</h4>
        <div id="expensesList" style="max-height:250px; overflow-y:auto;">${expensesHtml}</div>
        <div class="total-expense"><i class="fas fa-wallet"></i> صافي الخزينة بعد المصروفات: ${(appState.balance).toFixed(2)} ر.س</div>
      </div>
      <div class="card">
        <h4><i class="fas fa-database"></i> إدارة البيانات</h4>
        <button class="btn btn-outline" id="resetDataBtn" style="background:#f1e1d1;"><i class="fas fa-trash-alt"></i> إعادة تعيين البيانات (تحذير)</button>
      </div>
    `;
  }

  function renderCalculatorScreen() {
    return `
      <div class="card">
        <h3><i class="fas fa-calculator"></i> آلة حاسبة ذكية</h3>
        <div class="calc-screen" id="calcScreen">0</div>
        <div class="calculator-grid" id="calcButtons">
          <!-- سيتم إنشاء الأزرار ديناميكياً عبر JS -->
        </div>
      </div>
    `;
  }

  // تحديث المحتوى بناءً على التبويب
  function renderActiveTab() {
    const screenDiv = document.getElementById("mainScreen");
    if (activeTab === "treasury") {
      screenDiv.innerHTML = renderTreasuryScreen();
      attachTreasuryEvents();
    } else if (activeTab === "orders") {
      screenDiv.innerHTML = renderOrdersScreen();
      attachOrdersEvents();
    } else if (activeTab === "settings") {
      screenDiv.innerHTML = renderSettingsScreen();
      attachSettingsEvents();
    } else if (activeTab === "calculator") {
      screenDiv.innerHTML = renderCalculatorScreen();
      attachCalculatorEvents();
    }
    // تحديث التبويب النشط في الشريط
    document.querySelectorAll('.tab-item').forEach(tab => {
      if (tab.getAttribute('data-tab') === activeTab) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });
  }

  // دوال مساعدة للشاشات
  function attachTreasuryEvents() {
    const addBtn = document.getElementById("addBalanceBtn");
    const deductBtn = document.getElementById("deductBalanceBtn");
    if (addBtn) addBtn.onclick = () => {
      const code = document.getElementById("secretCode")?.value;
      if (code !== "922010") { alert("❌ الكود غير صحيح! يجب إدخال 922010"); return; }
      let amount = parseFloat(document.getElementById("amountValue")?.value);
      if (isNaN(amount) || amount <= 0) { alert("أدخل مبلغاً موجباً"); return; }
      appState.balance += amount;
      saveToLocal();
      updateTreasuryBalanceUI();
      alert(`✅ تمت إضافة ${amount.toFixed(2)} ر.س. الرصيد الجديد: ${appState.balance.toFixed(2)}`);
      document.getElementById("amountValue").value = "";
      document.getElementById("secretCode").value = "";
      document.getElementById("expenseNote").value = "";
      // تحديث شاشة الإعدادات لو مفتوحة لاحقاً ولكننا نحدث البيانات
    };
    if (deductBtn) deductBtn.onclick = () => {
      const code = document.getElementById("secretCode")?.value;
      if (code !== "922010") { alert("❌ الكود غير صحيح!"); return; }
      let amount = parseFloat(document.getElementById("amountValue")?.value);
      if (isNaN(amount) || amount <= 0) { alert("أدخل مبلغاً موجباً للخصم"); return; }
      const note = document.getElementById("expenseNote")?.value || "";
      if (amount > appState.balance && !confirm(`الرصيد الحالي ${appState.balance.toFixed(2)}، هل تريد الخصم ليصبح سالباً؟`)) return;
      appState.balance -= amount;
      addExpenseRecord(amount, note);
      saveToLocal();
      updateTreasuryBalanceUI();
      alert(`💸 تم خصم ${amount.toFixed(2)} ر.س وتسجيله. الرصيد: ${appState.balance.toFixed(2)}`);
      document.getElementById("amountValue").value = "";
      document.getElementById("secretCode").value = "";
      document.getElementById("expenseNote").value = "";
    };
  }

  function updateTreasuryBalanceUI() {
    const balSpan = document.getElementById("treasuryBalanceDisplay");
    if (balSpan) balSpan.innerText = appState.balance.toFixed(2);
    // أيضًا تحديث في الإعدادات لو كانت معروضة لكننا نعتمد على إعادة رسم كامل عند التبديل
  }

  // الطلبات
  let currentOrderSort = { field: "name", asc: true };
  function renderOrdersList() {
    let ordersCopy = [...appState.orders];
    if (currentOrderSort.field === "name") {
      ordersCopy.sort((a,b) => currentOrderSort.asc ? a.name.localeCompare(b.name, 'ar') : b.name.localeCompare(a.name, 'ar'));
    } else if (currentOrderSort.field === "price") {
      ordersCopy.sort((a,b) => currentOrderSort.asc ? a.price - b.price : b.price - a.price);
    }
    const container = document.getElementById("ordersListContainer");
    if (!container) return;
    if (ordersCopy.length === 0) { container.innerHTML = "<div style='text-align:center; padding:1rem;'>لا توجد طلبات</div>"; return; }
    container.innerHTML = ordersCopy.map(order => `
      <div class="order-item">
        <div><i class="fas fa-box"></i> <strong>${escapeHtml(order.name)}</strong></div>
        <div><span style="color:#b45f2b;">${order.price.toFixed(2)} ر.س</span>
        <button class="btn btn-sm" style="background:#f0d8c2; margin-right:8px;" data-id="${order.id}" onclick="deleteOrder(${order.id})"><i class="fas fa-trash-alt"></i></button></div>
      </div>
    `).join('');
  }
  window.deleteOrder = function(id) {
    if (confirm("حذف الطلب؟")) {
      appState.orders = appState.orders.filter(o => o.id !== id);
      saveToLocal();
      if (activeTab === "orders") renderOrdersList();
    }
  };
  function attachOrdersEvents() {
    const addOrderBtn = document.getElementById("addOrderBtn");
    const sortNameBtn = document.getElementById("sortOrdersByNameBtn");
    const sortPriceBtn = document.getElementById("sortOrdersByPriceBtn");
    if (addOrderBtn) addOrderBtn.onclick = () => {
      const name = document.getElementById("orderName")?.value.trim();
      const price = parseFloat(document.getElementById("orderPrice")?.value);
      if (!name) { alert("أدخل اسم الطلب"); return; }
      if (isNaN(price) || price <= 0) { alert("سعر صالح"); return; }
      appState.orders.push({ id: Date.now(), name: name, price: price });
      saveToLocal();
      renderOrdersList();
      document.getElementById("orderName").value = "";
      document.getElementById("orderPrice").value = "";
    };
    if (sortNameBtn) sortNameBtn.onclick = () => {
      if (currentOrderSort.field === "name") currentOrderSort.asc = !currentOrderSort.asc;
      else { currentOrderSort.field = "name"; currentOrderSort.asc = true; }
      renderOrdersList();
    };
    if (sortPriceBtn) sortPriceBtn.onclick = () => {
      if (currentOrderSort.field === "price") currentOrderSort.asc = !currentOrderSort.asc;
      else { currentOrderSort.field = "price"; currentOrderSort.asc = true; }
      renderOrdersList();
    };
    renderOrdersList();
  }

  // الإعدادات
  function attachSettingsEvents() {
    const resetBtn = document.getElementById("resetDataBtn");
    const settingsBalanceSpan = document.getElementById("settingsBalance");
    const settingsTotalExpSpan = document.getElementById("settingsTotalExp");
    if (settingsBalanceSpan) settingsBalanceSpan.innerText = appState.balance.toFixed(2);
    if (settingsTotalExpSpan) settingsTotalExpSpan.innerText = getTotalExpenses().toFixed(2);
    if (resetBtn) resetBtn.onclick = () => {
      if (confirm("⚠️ سيتم مسح جميع البيانات: الخزينة، الطلبات، المصروفات. متأكد؟")) {
        appState.balance = 0;
        appState.orders = [];
        appState.expenses = [];
        saveToLocal();
        if (activeTab === "settings") renderActiveTab(); // إعادة رسم
        alert("تمت إعادة التعيين");
      }
    };
    // تحديث قائمة المصروفات ديناميكياً (إن وجدت)
    const expensesDiv = document.getElementById("expensesList");
    if (expensesDiv) {
      if (appState.expenses.length === 0) expensesDiv.innerHTML = "<div style='padding:1rem;'>لا توجد مصروفات</div>";
      else {
        let html = "";
        [...appState.expenses].reverse().forEach(exp => {
          const d = new Date(exp.date);
          const dateStr = `${d.toLocaleDateString('ar-EG')} ${d.toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'})}`;
          html += `<div class="expense-item"><div><i class="fas fa-receipt"></i> ${escapeHtml(exp.description)}</div><div>${exp.amount.toFixed(2)} ر.س <span style="font-size:0.7rem;">${dateStr}</span></div></div>`;
        });
        expensesDiv.innerHTML = html;
      }
    }
  }

  // الآلة الحاسبة
  function attachCalculatorEvents() {
    const calcScreen = document.getElementById("calcScreen");
    const buttonsGrid = document.getElementById("calcButtons");
    if (!buttonsGrid) return;
    const btns = [
      '7','8','9','/',
      '4','5','6','*',
      '1','2','3','-',
      '0','C','=','+',
      '.'
    ];
    buttonsGrid.innerHTML = "";
    btns.forEach(btn => {
      const div = document.createElement("div");
      div.className = "calc-btn";
      div.innerText = btn;
      div.onclick = () => handleCalc(btn, calcScreen);
      buttonsGrid.appendChild(div);
    });
    let currentExpression = "0";
    function handleCalc(val, screenEl) {
      if (val === 'C') {
        currentExpression = "0";
        screenEl.innerText = "0";
        return;
      }
      if (val === '=') {
        try {
          let expr = currentExpression.replace(/×/g, '*').replace(/÷/g, '/');
          let result = eval(expr);
          currentExpression = result.toString();
          screenEl.innerText = currentExpression;
        } catch(e) {
          screenEl.innerText = "خطأ";
          currentExpression = "0";
        }
        return;
      }
      if (currentExpression === "0" && !isNaN(parseInt(val)) && val !== '.') {
        currentExpression = val;
      } else {
        currentExpression += val;
      }
      screenEl.innerText = currentExpression;
    }
    window.handleCalc = handleCalc;
    calcScreen.innerText = "0";
  }

  function escapeHtml(str) { if(!str) return ''; return str.replace(/[&<>]/g, function(m){if(m==='&') return '&amp;'; if(m==='<') return '&lt;'; if(m==='>') return '&gt;'; return m;}); }

  // تبديل التبويبات
  function switchTab(tabId) {
    activeTab = tabId;
    renderActiveTab();
  }

  // إعداد الشريط السفلي
  function initBottomBar() {
    document.querySelectorAll('.tab-item').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const tabId = tab.getAttribute('data-tab');
        switchTab(tabId);
      });
    });
  }

  // بدء التطبيق
  function init() {
    loadData();
    initBottomBar();
    switchTab("treasury");
  }
  init();