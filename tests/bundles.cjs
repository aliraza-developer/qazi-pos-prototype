const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');

const ROOT=path.resolve(__dirname,'..');
const OUT=path.join(ROOT,'test-results');
fs.mkdirSync(OUT,{recursive:true});

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROME||'/opt/google/chrome/chrome',args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 const page=await context.newPage();
 await page.addInitScript(()=>sessionStorage.setItem('qazi-demo-session','1'));
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));

 const data=()=>page.evaluate(()=>{const raw=localStorage.getItem('qazi-pos-prototype-v1');return raw?JSON.parse(raw):state});
 const act=a=>page.locator(`[data-action="${a}"]`).last().click();
 const close=()=>page.locator('#modal [data-close]').last().click();
 const nav=async n=>{
  const direct=page.locator(`#nav [data-page="${n}"]`);
  if(await direct.isVisible())await direct.click();
  else{await page.locator('#mobile-menu-button').click();await page.locator(`[data-menu-page="${n}"]`).click();}
 };
 const account=async id=>{
  if(await page.locator('#role-button').isVisible())await page.locator('#role-button').click();
  else{await page.locator('#mobile-menu-button').click();await act('menu-account');}
  await page.locator(`[data-switch-account="${id}"]`).click();
 };
 const chooseProduct=async(id,tier,qty=1)=>{
  await page.locator(`[data-add="${id}"]`).click();
  await page.locator(`#item-price-form [value="${tier}"]`).check();
  await page.locator('#item-price-form [name="qty"]').fill(String(qty));
  await page.locator('[form="item-price-form"]').click();
 };
 const chooseBundle=async(id,tier,qty=1)=>{
  await page.locator(`[data-add-bundle="${id}"]`).click();
  await page.locator(`#item-price-form [value="${tier}"]`).check();
  await page.locator('#item-price-form [name="qty"]').fill(String(qty));
  await page.locator('[form="item-price-form"]').click();
 };

 try{
  await page.goto(process.env.POS_URL||'http://127.0.0.1:8776');
  await page.locator('.product-card').first().waitFor();

  // 1. Default synthetic bundles, virtual stock invariants, and Salesperson RBAC
  let d=await data();
  assert.equal(d.bundles.length,3);
  assert.equal(d.bundles.every(b=>!('stock' in b)),true,'Bundles must not store independent stock');
  assert.equal(await page.locator('.bundle-card').count(),3);
  assert.equal(await page.locator('.product-card').count(),12);
  await page.locator('[data-category="Bundles"]').click();
  assert.equal(await page.locator('.bundle-card').count(),3);
  assert.equal(await page.locator('.product-card').count(),0);
  await page.locator('[data-category="All items"]').click();
  assert.equal(await page.locator('.product-card').count(),12);
  assert.equal(await page.evaluate(()=>bundleAvailability(findBundle('b1'))),8);
  assert.equal(await page.evaluate(()=>bundleCost(findBundle('b1'))),1034);
  assert.deepEqual(await page.evaluate(()=>bundleIndividualPrices(findBundle('b1'))),{r1:1850,r2:1714,r3:1600});

  // Salesman can inspect bundle contents in POS (without management buttons)
  await page.locator('[data-view-bundle="b1"]').first().click();
  assert.match(await page.locator('#modal-title').innerText(),/Class 8 Complete Study Pack/);
  assert.equal(await page.locator('#modal [data-edit-bundle]').count(),0);
  assert.equal(await page.locator('#modal [data-toggle-bundle]').count(),0);
  assert.equal(await page.locator('#modal [data-add-bundle="b1"]').count(),1);
  await close();

  // Salesman route, action, and mutation restrictions for bundle management
  assert.equal(await page.locator('#nav [data-page="bundles"]').count(),0);
  await page.evaluate(()=>{navigate('bundles');actions['add-bundle']();bundleModal();toggleBundleStatus('b1');});
  assert.equal(await page.evaluate(()=>currentPage),'pos');
  assert.equal(await page.locator('#bundle-form').count(),0);
  assert.equal((await data()).bundles.find(b=>b.id==='b1').active,true);
  console.log('PASS virtual bundle defaults, POS cards, contents view, and Salesman RBAC guards');

  // 2. Inventory Manager bundle management, validations, and formula verification
  await account('manager-1');
  assert.equal(await page.locator('[data-page="pos"]').count(),0);
  assert.equal(await page.locator('#nav [data-page="bundles"]').count(),1);
  await page.evaluate(()=>{addBundle('b1');completeSale(new FormData());});
  assert.equal(await page.locator('#item-price-form').count(),0);

  await nav('bundles');
  assert.equal(await page.locator('h1').innerText(),'Product bundles');
  assert.equal(await page.locator('.metric').count(),4);

  // Create Class 5 School Book Pack and test all validation rules
  await act('add-bundle');
  await page.locator('#bundle-form [name="name"]').fill('Class 5 School Book Pack');
  // Duplicate SKU check against existing product
  await page.locator('#bundle-form [name="sku"]').fill('780.1');
  await page.locator('#bundle-form [name="r1"]').fill('1500');
  await page.locator('#bundle-form [name="r2"]').fill('1400');
  await page.locator('#bundle-form [name="r3"]').fill('1300');
  await page.locator('[form="bundle-form"]').click();
  assert.match(await page.locator('.dialog-error').innerText(),/already used/);

  // Empty components check
  await page.locator('#bundle-form [name="sku"]').fill('BND-505');
  await page.locator('[form="bundle-form"]').click();
  assert.match(await page.locator('.dialog-error').innerText(),/at least one existing product/);

  // Duplicate barcode check against existing bundle
  await page.locator('#bundle-component-search').fill('Mathematics Workbook');
  await page.locator('[data-add-component="p3"]').click();
  assert.equal(await page.locator('[data-add-component="p3"]').count(),0,'Already added component excluded from picker');
  await page.locator('#bundle-form [name="barcode"]').fill('8909000008001');
  await page.locator('[form="bundle-form"]').click();
  assert.match(await page.locator('.dialog-error').innerText(),/barcode is already used/);

  // Complete component selection: Mathematics (p3 x1), English (p1 x1), Science (p5 x1), Notebook (p7 x3)
  await page.locator('#bundle-form [name="barcode"]').fill('8909000005055');
  await page.locator('#bundle-group').selectOption('Books');
  await page.locator('#bundle-subgroup').selectOption('School books');
  await page.locator('#bundle-form [name="description"]').fill('Class 5 pack with core textbooks and 3 notebooks.');
  await page.locator('#bundle-component-search').fill('');
  await page.locator('[data-add-component="p1"]').click();
  await page.locator('[data-add-component="p5"]').click();
  await page.locator('[data-add-component="p7"]').click();
  await page.locator('[data-bundle-comp-qty="p7"]').fill('3');
  await page.locator('[data-bundle-comp-qty="p7"]').dispatchEvent('change');

  // Verify live calculated summary in modal (cost = 240+340+410+3*130 = 1380; indiv R1 = 420+600+720+3*240 = 2460; avail = min(42,34,8,floor(64/3)=21) = 8)
  assert.match(await page.locator('#bundle-summary-box').innerText(),/Rs\. 1,380/);
  assert.match(await page.locator('#bundle-summary-box').innerText(),/Rs\. 2,460/);

  // Invalid price check
  await page.locator('#bundle-form [name="r3"]').fill('0');
  await page.evaluate(()=>saveBundle(document.querySelector('#bundle-form'),new FormData(document.querySelector('#bundle-form'))));
  assert.match(await page.locator('.dialog-error').innerText(),/valid positive/);

  // Nested bundle injection guard
  await page.locator('#bundle-form [name="r1"]').fill('2250');
  await page.locator('#bundle-form [name="r2"]').fill('2100');
  await page.locator('#bundle-form [name="r3"]').fill('1980');
  await page.evaluate(()=>{bundleDraft.push({productId:'b1',qty:1});saveBundle(document.querySelector('#bundle-form'),new FormData(document.querySelector('#bundle-form')));});
  assert.match(await page.locator('.dialog-error').innerText(),/not nested bundles/);
  await page.evaluate(()=>{bundleDraft=bundleDraft.filter(c=>c.productId!=='b1');});

  await page.locator('[form="bundle-form"]').click();
  d=await data();
  const created=d.bundles.find(b=>b.sku==='BND-505');
  assert.ok(created);
  assert.equal(created.components.length,4);

  // Verify exact spec availability formula: Math(20/1), English(15/1), Notebook(30/3) => 10
  const formulaCheck=await page.evaluate(()=>{
   const orig={p3:findProduct('p3').stock,p1:findProduct('p1').stock,p7:findProduct('p7').stock};
   findProduct('p3').stock=20;findProduct('p1').stock=15;findProduct('p7').stock=30;
   const avail=bundleAvailability({components:[{productId:'p3',qty:1},{productId:'p1',qty:1},{productId:'p7',qty:3}]});
   findProduct('p3').stock=orig.p3;findProduct('p1').stock=orig.p1;findProduct('p7').stock=orig.p7;
   return avail;
  });
  assert.equal(formulaCheck,10);

  // Export bundles CSV
  const dlPromise=page.waitForEvent('download');
  await act('export-bundles');
  assert.equal((await dlPromise).suggestedFilename(),'qazi-bundles.csv');

  // Prevent deactivating a product used in active bundles
  await page.locator('[data-inventory-tab="products"]').click();
  await page.locator('[data-edit-product="p5"]').click();
  await page.locator('#product-form [name="active"]').selectOption('false');
  await page.locator('[form="product-form"]').click();
  assert.match(await page.locator('.dialog-error').innerText(),/Cannot deactivate this product while it is used in active bundle/);
  await close();
  console.log('PASS Manager bundle CRUD, SKU/barcode/nested/price validations, availability formula, CSV export, and component deactivation guard');

  // 3. POS selling, barcode/SKU scan, repricing, shared-component aggregate validation, and atomic checkout
  await account('owner-1');
  await nav('pos');
  await act('new-sale');

  // Search bundle by barcode with Enter
  await page.locator('#product-search').fill('8909000005055');
  await page.locator('#product-search').press('Enter');
  await page.locator('#item-price-form [value="r2"]').check();
  await page.locator('#item-price-form [name="qty"]').fill('2');
  await page.locator('[form="item-price-form"]').click();
  d=await data();
  assert.equal(d.cart.length,1);
  assert.equal(d.cart[0].kind,'bundle');
  assert.equal(d.cart[0].price,2100);

  // Shared component aggregate validation:
  // Cart already has 2 x BND-505 => uses 2*p5 (of 8), 6*p7 (of 64).
  // Add b1 (also uses p5 x1, p7 x2): max remaining b1 packs should be 6 (8 - 2 = 6)!
  await page.locator('[data-add-bundle="b1"]').click();
  assert.equal(await page.locator('#item-price-form [name="qty"]').getAttribute('max'),'6');
  await page.locator('#item-price-form [value="r1"]').check();
  await page.locator('#item-price-form [name="qty"]').fill('7');
  await page.evaluate(()=>applyItemPrice(new FormData(document.querySelector('#item-price-form')),'b1','','bundle'));
  assert.match(await page.locator('.dialog-error').innerText(),/Science Explorer requires 9 units across this order, only 8 available/);
  await page.locator('#item-price-form [name="qty"]').fill('3');
  await page.locator('[form="item-price-form"]').click();

  // Also add standalone p5 (2*1 + 3*1 = 5 already in cart out of 8 => max 3 standalone p5 left!)
  await chooseProduct('p5','r1',3);
  // Attempting to increase bundle quantity by +1 in cart must be blocked by aggregate check
  const bLineKey=(await data()).cart.find(l=>l.id===created.id).key;
  await page.locator(`[data-qty="${bLineKey}"][data-delta="1"]`).click();
  assert.equal((await data()).cart.find(l=>l.key===bLineKey).qty,2,'Aggregate order stock check prevents overselling shared component');

  // Simulate sudden stock reduction before checkout to test atomic revalidation (no partial deduction!)
  await act('checkout');
  const beforeSalesLen=(await data()).sales.length;
  const p1Before=(await data()).products.find(p=>p.id==='p1').stock;
  await page.evaluate(()=>{findProduct('p5').stock=4;});
  await page.locator('[form="checkout-form"]').click();
  assert.match(await page.locator('.dialog-error').innerText(),/Science Explorer requires 8 units across this order, only 4 available/);
  assert.equal((await data()).sales.length,beforeSalesLen,'Failed checkout must not create sale');
  assert.equal((await data()).products.find(p=>p.id==='p1').stock,p1Before,'Failed checkout must not partially deduct other components');
  await page.evaluate(()=>{findProduct('p5').stock=8;});
  await close();

  // Hold & resume mixed bundle+product order, apply discount, and complete Khata partial payment sale
  await act('held');
  assert.equal((await data()).cart.length,0);
  await act('held');
  assert.equal((await data()).cart.length,3);

  await act('discount');
  await page.locator('#discount-input').fill('120');
  await page.locator('[form="discount-form"]').click();
  await act('customer');
  await page.locator('[data-customer="c4"]').click();
  await page.locator('[data-payment="credit"]').click();
  await act('checkout');
  await page.locator('#cash-received').fill('5000');
  await page.locator('[form="checkout-form"]').click();

  // Verify receipt displays single priced bundle lines + component details without duplicating total
  const expectedTotal=2*2100 + 3*1720 + 3*720 - 120; // 4200 + 5160 + 2160 - 120 = 11400
  assert.match(await page.locator('#receipt-paper .receipt-total').innerText(),/11,400/);
  assert.equal(await page.locator('#receipt-paper .receipt-line').count(),3);
  assert.match(await page.locator('#receipt-paper').innerText(),/Includes per pack:/);
  await close();

  // Verify exact component stock deductions:
  // p5: 8 - (2*1 + 3*1 + 3) = 0!
  // p1: 34 - (2*1 + 3*1) = 29!
  // p3: 42 - (2*1) = 40!
  // p7: 64 - (2*3 + 3*2) = 52!
  // p11: 180 - (3*2) = 174!
  d=await data();
  assert.equal(d.products.find(p=>p.id==='p5').stock,0);
  assert.equal(d.products.find(p=>p.id==='p1').stock,29);
  assert.equal(d.products.find(p=>p.id==='p3').stock,40);
  assert.equal(d.products.find(p=>p.id==='p7').stock,52);
  assert.equal(d.products.find(p=>p.id==='p11').stock,174);
  const completedSaleId=d.sales.at(-1).id;

  // Because p5 stock is now 0, both b1 and BND-505 must dynamically show 0 availability and disabled Add!
  assert.equal(await page.evaluate(()=>bundleAvailability(findBundle('b1'))),0);
  assert.equal(await page.locator('[data-add-bundle="b1"]').isDisabled(),true);
  console.log('PASS POS barcode add, shared-component cart validation, atomic failure rollback, hold/resume, khata checkout, and dynamic 0-stock recalculation');

  // 4. Purchase replenishment, historical snapshot immutability after bundle edit/deactivation, and Gross Profit check
  await nav('purchases');
  await act('new-purchase');
  await page.locator('[name="reference"]').fill('BND-REPL-01');
  await page.locator('[data-purchase-index="0"][data-purchase-field="id"]').selectOption('p5');
  await page.locator('[data-purchase-index="0"][data-purchase-field="qty"]').fill('10');
  await page.locator('[data-purchase-index="0"][data-purchase-field="cost"]').fill('450');
  await page.locator('[form="purchase-form"]').click();

  // p5 stock is now 10, cost is 450 => b1 availability is now 10 and b1 cost increased by +40 (1074)!
  assert.equal(await page.evaluate(()=>bundleAvailability(findBundle('b1'))),10);
  assert.equal(await page.evaluate(()=>bundleCost(findBundle('b1'))),1074);

  // Edit and deactivate created bundle, then verify historical sale snapshot is completely unchanged!
  await page.evaluate(()=>navigate('bundles'));
  await page.locator(`[data-edit-bundle="${created.id}"]`).click();
  await page.locator('#bundle-form [name="name"]').fill('Renamed Class 5 Pack v2');
  await page.locator('#bundle-form [name="r2"]').fill('2999');
  await page.locator('[form="bundle-form"]').click();
  await page.locator(`[data-toggle-bundle="${created.id}"]`).click();
  assert.equal((await data()).bundles.find(b=>b.id===created.id).active,false);

  // Inactive bundle hidden from POS
  await nav('pos');
  assert.equal(await page.locator(`[data-bundle-card="${created.id}"]`).count(),0);

  // Historical invoice retains original name ("Class 5 School Book Pack"), price (2100), and pre-purchase cost (1380)!
  await nav('sales');
  await page.locator(`[data-receipt="${completedSaleId}"]`).click();
  const receiptText=await page.locator('#receipt-paper').innerText();
  assert.match(receiptText,/Class 5 School Book Pack/);
  assert.doesNotMatch(receiptText,/Renamed Class 5 Pack v2/);
  await close();
  const savedBundleItem=(await data()).sales.find(s=>s.id===completedSaleId).items.find(i=>i.id===created.id);
  assert.equal(savedBundleItem.price,2100);
  assert.equal(savedBundleItem.cost,1380);

  // Verify Reports gross profit has zero double counting
  await nav('reports');
  const expectedGross=await page.evaluate(()=>{
   const start=dayOffset(-6);
   return rs(state.sales.filter(s=>s.date>=start).reduce((sum,s)=>sum+s.total-s.items.reduce((c,i)=>c+(i.cost||0)*i.qty,0),0));
  });
  const grossCard=await page.locator('.metric').nth(2).getAttribute('aria-label');
  assert.ok(grossCard.endsWith(expectedGross),`Expected ${expectedGross} in ${grossCard}`);
  console.log('PASS purchase cost/stock recalculation, bundle deactivation, historical receipt/cost immutability, and non-duplicated gross profit');

  // 5. Simulated offline bundle sale + offline management guard + sync recovery + legacy migration
  await account('owner-1');
  await page.locator('#connection-button').click();
  await act('toggle-offline');
  await close();

  // Offline bundle management is blocked
  await page.evaluate(()=>navigate('bundles'));
  await act('add-bundle');
  assert.equal(await page.locator('#bundle-form').count(),0);

  // Offline bundle sale works in POS via scan dialog
  await nav('pos');
  await act('scan');
  await page.locator('#scan-form [name="barcode"]').fill('BND-901');
  await page.locator('[form="scan-form"]').click();
  await page.locator('#item-price-form [value="r3"]').check();
  await page.locator('[form="item-price-form"]').click();
  await act('checkout');
  await page.locator('[form="checkout-form"]').click();
  await close();
  assert.equal((await data()).sales.at(-1).sync,'pending');
  assert.equal((await data()).products.find(p=>p.id==='p12').stock,14);

  await page.locator('#connection-button').click();
  await act('toggle-offline');
  await close();
  assert.equal((await data()).sales.at(-1).sync,'synced');

  // Legacy data migration check (workspace with no bundles property)
  const migratedOk=await page.evaluate(()=>{
   const legacy=fresh();
   delete legacy.bundles;
   legacy.products.forEach(p=>delete p.active);
   const up=migrate(legacy);
   return Array.isArray(up.bundles)&&up.bundles.length===3&&up.products.every(p=>p.active===true)&&up.sales.length===21;
  });
  assert.equal(migratedOk,true);
  console.log('PASS offline bundle sale & sync, offline management restriction, and legacy localStorage migration');

  // 6. Responsive layouts & metric card integrity from 320px to 1440px
  for(const width of [320,360,390,590,768,1024,1440]){
   await page.setViewportSize({width,height:900});
   await nav('bundles');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Bundles overflow at ${width}`);
   const clipped=await page.locator('.metric').evaluateAll(cards=>cards.flatMap(card=>{
    const c=card.getBoundingClientRect();
    return [...card.querySelectorAll('.metric-value strong,.metric-title,.metric-note')].filter(el=>{const r=el.getBoundingClientRect();return r.left<c.left||r.right>c.right||r.bottom>c.bottom;}).map(el=>el.textContent);
   }));
   assert.deepEqual(clipped,[],`Bundles metric clipping at ${width}`);

   await nav('pos');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`POS with bundles overflow at ${width}`);
  }
  await page.setViewportSize({width:1440,height:1000});
  await nav('bundles');
  await page.locator('#toast').evaluate(el=>el.classList.remove('visible'));
  await page.screenshot({path:path.join(OUT,'bundles-desktop.png'),fullPage:true,animations:'disabled'});
  await nav('pos');
  await page.screenshot({path:path.join(OUT,'pos-bundles-desktop.png'),fullPage:true,animations:'disabled'});

  assert.deepEqual(errors,[]);
  console.log('PASS responsive bundle management & POS layouts across 320–1440px');
  console.log('ALL BUNDLE CHECKS PASSED');
 }finally{
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
