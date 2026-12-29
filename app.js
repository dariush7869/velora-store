"use strict";
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const catalog=[
 {id:"luma",name:"Luma Lounge Chair",category:"Seating",price:890,image:"chair.webp",alt:"Cream bouclé lounge chair with curved smoked oak frame",material:"Bouclé · Smoked oak",dimensions:"W 76 × D 80 × H 77 cm",description:"A generous curve meets a beautifully exposed oak frame. The Luma chair is designed for quiet corners, long conversations and afternoons that turn into evenings.",variants:[{name:"Natural bouclé",color:"#e3d8c0"},{name:"Warm taupe",color:"#967c62"},{name:"Olive weave",color:"#83866d"}]},
 {id:"cove",name:"Cove Coffee Table",category:"Tables",price:760,image:"table.webp",alt:"Oval smoked walnut coffee table with sculptural pedestal legs",material:"Solid walnut",dimensions:"W 120 × D 68 × H 35 cm",description:"A low, grounded form with an inviting oval silhouette. The natural variation of walnut grain makes each imagined piece distinct, while broad pedestal legs give it a quiet sense of presence.",variants:[{name:"Smoked walnut",color:"#6f4a32"},{name:"Natural oak",color:"#c8a47a"},{name:"Dark stain",color:"#4c3b32"}]},
 {id:"halo",name:"Halo Floor Lamp",category:"Lighting",price:520,image:"lamp.webp",alt:"Aged brass floor lamp with cream linen shade",material:"Aged brass · Linen",dimensions:"W 45 × D 50 × H 158 cm",description:"A slender, arcing brass stem supports a soft linen shade. Halo brings a gentle pool of light to a reading corner, balancing practical illumination with a refined silhouette.",variants:[{name:"Antique brass",color:"#b39a69"},{name:"Dark bronze",color:"#61554b"},{name:"Satin nickel",color:"#b9b8ad"}]},
 {id:"forma",name:"Forma Sofa",category:"Seating",price:1840,image:"sofa.webp",alt:"Low two-seat ivory linen sofa with rounded upholstered arms",material:"Linen · Walnut",dimensions:"W 194 × D 91 × H 76 cm",description:"Deep, relaxed cushions and softly rounded arms create an understated sofa for everyday life. The low profile and subtle timber feet offer a calm foundation for a room.",variants:[{name:"Ivory linen",color:"#e1d4bb"},{name:"Sand linen",color:"#b7a186"},{name:"Clay linen",color:"#a98676"}]}
];
const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const money=n=>usd.format(n);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const product=id=>catalog.find(p=>p.id===id);
const validVariant=(p,v)=>Number.isInteger(v)&&v>=0&&v<p.variants.length;
let cart=[],saved=[];
function load(){
 try{
  const c=JSON.parse(localStorage.getItem("velora-bag-v1")||"[]");
  if(Array.isArray(c))cart=c.filter(x=>x&&product(x.id)&&validVariant(product(x.id),x.variant)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=20);
  const s=JSON.parse(localStorage.getItem("velora-saved-v1")||"[]");
  if(Array.isArray(s))saved=[...new Set(s.filter(x=>product(x)))];
 }catch{cart=[];saved=[];}
}
function persist(){try{localStorage.setItem("velora-bag-v1",JSON.stringify(cart));localStorage.setItem("velora-saved-v1",JSON.stringify(saved));}catch{/* session-only fallback */}}
load();
let category="all",onlySaved=false,openProduct=null,variant=0,qty=1,toastTimer;
const productDialog=$("#product-dialog"),cartDialog=$("#cart-dialog"),checkout=$("#checkout-dialog");
function notify(message){$("#toast").textContent=message;$("#toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("#toast").hidden=true,3200);}
function focusTrigger(element){
 if(element&&document.contains(element))element.focus({preventScroll:true});
}
let previousFocus=null;
function modalOpen(d,trigger){
 previousFocus=trigger||document.activeElement;
 if(!d.open)d.showModal();
}
function modalClose(d,restore=true){if(d.open)d.close();if(restore)focusTrigger(previousFocus);}
function renderCatalog(){
 const query=$("#catalog-search").value.trim().toLowerCase(),sort=$("#sort").value;
 let items=catalog.filter(p=>(category==="all"||p.category===category)&&(!onlySaved||saved.includes(p.id))&&(!query||[p.name,p.category,p.material].some(s=>s.toLowerCase().includes(query))));
 if(sort==="price-low")items.sort((a,b)=>a.price-b.price);
 if(sort==="price-high")items.sort((a,b)=>b.price-a.price);
 if(sort==="name")items.sort((a,b)=>a.name.localeCompare(b.name));
 $("#result-count").textContent=items.length+" "+(items.length===1?"piece":"pieces");
 $("#saved-filter").setAttribute("aria-pressed",String(onlySaved));
 $("#saved-filter").textContent=(onlySaved?"♥":"♡")+" Saved pieces"+(saved.length?" ("+saved.length+")":"");
 $$(".filters button").forEach(b=>{const active=b.dataset.category===category;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
 $("#product-grid").innerHTML=items.length?items.map(p=>{
 const favorite=saved.includes(p.id);
 return '<article class="product-card"><div class="product-image-wrap"><button type="button" class="product-image-btn" data-detail="'+p.id+'" aria-label="View '+safe(p.name)+'"><img src="'+p.image+'" alt="'+safe(p.alt)+'" width="960" height="1200" loading="lazy"></button><button type="button" class="save-piece" data-save="'+p.id+'" aria-pressed="'+favorite+'" aria-label="'+(favorite?"Remove from saved pieces: ":"Save ")+safe(p.name)+'">'+(favorite?"♥":"♡")+'</button><button type="button" class="quick-add" data-detail="'+p.id+'">Discover piece <span aria-hidden="true">↗</span></button></div><div class="product-meta"><h3><button type="button" class="product-title" data-detail="'+p.id+'">'+safe(p.name)+'</button></h3><span class="price">'+money(p.price)+'</span></div><p class="product-material">'+safe(p.material)+'</p><div class="swatches" aria-label="Available finish options: '+safe(p.variants.map(v=>v.name).join(", "))+'">'+p.variants.map(v=>'<span class="swatch" style="background:'+v.color+'" title="'+safe(v.name)+'" aria-hidden="true"></span>').join("")+'</div></article>';
 }).join(""):'<div class="results-empty"><p>No pieces match your selection.</p><button id="reset-filters" type="button">View all pieces</button></div>';
}
function renderProduct(){
 if(!openProduct)return;const p=openProduct;
 $("#product-detail").innerHTML='<div class="detail-layout"><div class="detail-photo"><img src="'+p.image+'" alt="'+safe(p.alt)+'" width="960" height="1200"><span>Shown in '+safe(p.variants[0].name)+'</span></div><div class="detail-copy"><p class="eyebrow">'+safe(p.category.toUpperCase())+'</p><h2 id="detail-name">'+safe(p.name)+'</h2><p class="detail-price">'+money(p.price)+'</p><p class="detail-description">'+safe(p.description)+'</p><span class="detail-label">Material / finish: <span id="selected-variant">'+safe(p.variants[variant].name)+'</span></span><div class="variant-group" role="group" aria-label="Select finish">'+p.variants.map((v,i)=>'<button class="variant" type="button" data-variant="'+i+'" aria-pressed="'+(i===variant)+'"><i aria-hidden="true" style="background:'+v.color+'"></i>'+safe(v.name)+'</button>').join("")+'</div><p class="dimensions">Dimensions: '+safe(p.dimensions)+' · Illustrative options and dimensions</p><div class="detail-actions"><div class="quantity" aria-label="Quantity"><button type="button" data-detail-qty="-1" '+(qty===1?"disabled":"")+' aria-label="Decrease quantity">−</button><span id="detail-qty" aria-live="polite">'+qty+'</span><button type="button" data-detail-qty="1" '+(qty===20?"disabled":"")+' aria-label="Increase quantity">+</button></div><button class="button button-dark" id="add-to-bag" type="button">Add to bag — '+money(p.price*qty)+' <span aria-hidden="true">↗</span></button></div></div></div>';
}
function showProduct(id,trigger){openProduct=product(id);if(!openProduct)return;variant=0;qty=1;renderProduct();modalOpen(productDialog,trigger);}
function updateProductButtons(){
 $$(".variant").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===variant)));
 $("#selected-variant").textContent=openProduct.variants[variant].name;
 $("#detail-qty").textContent=qty;
 $('[data-detail-qty="-1"]').disabled=qty<=1;
 $('[data-detail-qty="1"]').disabled=qty>=20;
 $("#add-to-bag").innerHTML="Add to bag — "+money(openProduct.price*qty)+' <span aria-hidden="true">↗</span>';
}
function totalQty(){return cart.reduce((total,x)=>total+x.qty,0);}
function totalPrice(){return cart.reduce((total,x)=>total+product(x.id).price*x.qty,0);}
function renderBag(){
 const total=totalQty();$("#bag-count").textContent="("+total+")";
 $("#cart-items").innerHTML=cart.length?cart.map((x,i)=>{
 const p=product(x.id),v=p.variants[x.variant];return '<article class="cart-row"><img src="'+p.image+'" alt="'+safe(p.alt)+'" width="82" height="102"><div><h3>'+safe(p.name)+'</h3><p class="cart-variant">'+safe(v.name)+'</p><div class="quantity" aria-label="Quantity for '+safe(p.name)+'"><button type="button" data-cart-index="'+i+'" data-cart-adjust="-1" aria-label="Decrease '+safe(p.name)+' quantity" '+(x.qty===1?"disabled":"")+'>−</button><span>'+x.qty+'</span><button type="button" data-cart-index="'+i+'" data-cart-adjust="1" aria-label="Increase '+safe(p.name)+' quantity" '+(x.qty===20?"disabled":"")+'>+</button></div><button type="button" class="remove" data-remove="'+i+'">Remove</button></div><span class="price">'+money(p.price*x.qty)+'</span></article>';
 }).join(""):'<div class="cart-empty"><p>Your bag is waiting for something beautiful.</p><button type="button" id="continue-browsing" class="button button-outline">Explore collection <span aria-hidden="true">↗</span></button></div>';
 $("#cart-summary").innerHTML=cart.length?'<div class="cart-subtotal"><span>Subtotal</span><strong>'+money(totalPrice())+'</strong></div><p>Illustrative prices only. No payment or delivery is available in this concept store.</p><button class="button button-dark" id="checkout-open" type="button">Preview checkout <span aria-hidden="true">↗</span></button>':'';
}
function addToCart(){if(!openProduct)return;const item=cart.find(x=>x.id===openProduct.id&&x.variant===variant);
 if(item){if(item.qty+qty>20){notify("A maximum of 20 units is available per finish in this demo.");return;}item.qty+=qty;}else cart.push({id:openProduct.id,variant,qty});
 persist();renderBag();modalClose(productDialog,false);modalOpen(cartDialog,$("#cart-open"));notify(openProduct.name+" added to your bag.");
}
function toggleSaved(id){if(saved.includes(id)){saved=saved.filter(x=>x!==id);notify("Removed from saved pieces.");}else{saved.push(id);notify("Saved to your collection.");}persist();renderCatalog();const next=$('[data-save="'+id+'"]');if(next)next.focus({preventScroll:true});else $("#saved-filter").focus({preventScroll:true});}
function resetFilters(){category="all";onlySaved=false;$("#catalog-search").value="";$("#sort").value="featured";renderCatalog();}
document.addEventListener("click",event=>{
 const b=event.target.closest("button");if(!b)return;
 if(b.dataset.category){category=b.dataset.category;renderCatalog();}
 else if(b.dataset.detail)showProduct(b.dataset.detail,b);
 else if(b.dataset.save)toggleSaved(b.dataset.save);
 else if(b.dataset.variant!==undefined){const i=Number(b.dataset.variant);if(openProduct&&validVariant(openProduct,i)){variant=i;updateProductButtons();}}
 else if(b.dataset.detailQty){qty=Math.min(20,Math.max(1,qty+Number(b.dataset.detailQty)));updateProductButtons();}
 else if(b.id==="add-to-bag")addToCart();
 else if(b.dataset.cartAdjust){const i=Number(b.dataset.cartIndex);if(cart[i]){cart[i].qty=Math.min(20,Math.max(1,cart[i].qty+Number(b.dataset.cartAdjust)));persist();renderBag();const target=$('[data-cart-index="'+i+'"][data-cart-adjust="'+b.dataset.cartAdjust+'"]');if(target&&!target.disabled)target.focus({preventScroll:true});else $("#cart-close").focus({preventScroll:true});}}
 else if(b.dataset.remove!==undefined){cart.splice(Number(b.dataset.remove),1);persist();renderBag();$("#cart-close").focus({preventScroll:true});}
 else if(b.id==="reset-filters")resetFilters();
 else if(b.id==="continue-browsing"){modalClose(cartDialog,false);$("#collection").scrollIntoView();$("#catalog-search").focus({preventScroll:true});}
 else if(b.id==="checkout-open"){modalClose(cartDialog,false);$("#checkout-total").textContent=totalQty()+" "+(totalQty()===1?"piece":"pieces")+" · "+money(totalPrice());modalOpen(checkout,$("#cart-open"));}
 else if(b.id==="checkout-confirm"){cart=[];persist();renderBag();modalClose(checkout);notify("Demo order completed. No payment was collected.");}
});
$("#catalog-search").addEventListener("input",renderCatalog);$("#sort").addEventListener("change",renderCatalog);
$("#saved-filter").addEventListener("click",()=>{onlySaved=!onlySaved;renderCatalog();});
$("#search-open").addEventListener("click",()=>{$("#collection").scrollIntoView();$("#catalog-search").focus({preventScroll:true});});
$("#cart-open").addEventListener("click",()=>{renderBag();modalOpen(cartDialog,$("#cart-open"));});
$("#footer-bag").addEventListener("click",()=>{renderBag();modalOpen(cartDialog,$("#footer-bag"));});
$("#product-close").addEventListener("click",()=>modalClose(productDialog));
$("#cart-close").addEventListener("click",()=>modalClose(cartDialog));
$("#checkout-close").addEventListener("click",()=>{modalClose(checkout,false);modalOpen(cartDialog,$("#cart-open"));});
[productDialog,cartDialog,checkout].forEach(d=>{
 d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modalClose(d);}});
 d.addEventListener("cancel",()=>focusTrigger(previousFocus));
});
renderCatalog();renderBag();
