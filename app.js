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
const BAG_KEY="velora-bag-v1", SAVED_KEY="velora-saved-v1", MAX_QTY=20;
function readStorage(key){
 try{return JSON.parse(localStorage.getItem(key)||"[]");}catch{return [];}
}
function normalizeCart(raw){
 const rows=new Map();
 if(!Array.isArray(raw))return [];
 for(const x of raw){
  if(!x||!product(x.id)||!validVariant(product(x.id),x.variant)||!Number.isInteger(x.qty)||x.qty<1)continue;
  const key=x.id+":"+x.variant, existing=rows.get(key);
  rows.set(key,{id:x.id,variant:x.variant,qty:Math.min(MAX_QTY,(existing?.qty||0)+x.qty)});
 }
 return [...rows.values()];
}
function load(){
 cart=normalizeCart(readStorage(BAG_KEY));
 const raw=readStorage(SAVED_KEY);
 saved=Array.isArray(raw)?[...new Set(raw.filter(x=>product(x)))]:[];
}
function persist(){try{localStorage.setItem(BAG_KEY,JSON.stringify(cart));localStorage.setItem(SAVED_KEY,JSON.stringify(saved));}catch{/* session-only fallback */}}
load();
let category="all",onlySaved=false,openProduct=null,variant=0,qty=1,view=0,toastTimer;
let compared=[];
const productDialog=$("#product-dialog"),cartDialog=$("#cart-dialog"),checkout=$("#checkout-dialog"),compareDialog=$("#compare-dialog");
function notify(message){
 const active=document.querySelector("dialog[open]");
 const target=active?.querySelector(".dialog-notice")||$("#toast");
 $$(".dialog-notice, #toast").forEach(el=>{el.hidden=true;el.textContent="";});
 target.textContent=message;target.hidden=false;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{target.hidden=true;target.textContent="";},4000);
}
function focusTrigger(element){
 if(element&&document.contains(element))element.focus({preventScroll:true});
}
let previousFocus=null;
function modalOpen(d,trigger){
 previousFocus=trigger||document.activeElement;
 if(!d.open)d.showModal();
}
function modalClose(d,restore=true){if(d.open)d.close();const notice=d.querySelector(".dialog-notice");if(notice){notice.hidden=true;notice.textContent="";}if(restore)focusTrigger(previousFocus);}
function galleryAsset(p,i){return p.image.replace(".webp","-gallery-"+i+".webp");}
function finishImage(p,i){return i===0?p.image:galleryAsset(p,i-1);}
function galleryFrames(p,v){return [
 {src:finishImage(p,v),label:"Selected finish",alt:p.name+" in "+p.variants[v].name},
 {src:galleryAsset(p,2),label:"Alternate view",alt:p.name+" alternate angle in "+p.variants[0].name},
 {src:galleryAsset(p,3),label:"Material detail",alt:p.name+" close-up in "+p.variants[0].name}
];}
function renderCatalog(){
 const query=$("#catalog-search").value.trim().toLowerCase().split(/\s+/).filter(Boolean),sort=$("#sort").value,budget=$("#budget").value;
 let items=catalog.filter(p=>{
  const searchable=[p.name,p.category,p.material,p.description,...p.variants.map(v=>v.name)].join(" ").toLowerCase();
  return (category==="all"||p.category===category)&&(!onlySaved||saved.includes(p.id))&&query.every(term=>searchable.includes(term))&&
   (budget==="all"||(budget==="under-800"&&p.price<800)||(budget==="800-1200"&&p.price>=800&&p.price<=1200)||(budget==="over-1200"&&p.price>1200));
 });
 $("#clear-filters").hidden=category==="all"&&!onlySaved&&!query.length&&budget==="all"&&sort==="featured";
 if(sort==="price-low")items.sort((a,b)=>a.price-b.price);
 if(sort==="price-high")items.sort((a,b)=>b.price-a.price);
 if(sort==="name")items.sort((a,b)=>a.name.localeCompare(b.name));
 $("#result-count").textContent=items.length+" "+(items.length===1?"piece":"pieces");
 $("#saved-filter").setAttribute("aria-pressed",String(onlySaved));
 $("#saved-filter").textContent=(onlySaved?"♥":"♡")+" Saved pieces"+(saved.length?" ("+saved.length+")":"");
 $$(".filters button").forEach(b=>{const active=b.dataset.category===category;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));});
 $("#product-grid").innerHTML=items.length?items.map(p=>{
 const favorite=saved.includes(p.id),compare=compared.includes(p.id);
 return '<article class="product-card"><div class="product-image-wrap"><button type="button" class="product-image-btn" data-detail="'+p.id+'" aria-label="View '+safe(p.name)+'"><img src="'+p.image+'" alt="'+safe(p.alt)+'" width="960" height="1200" loading="lazy" decoding="async"></button><button type="button" class="save-piece" data-save="'+p.id+'" aria-pressed="'+favorite+'" aria-label="'+(favorite?"Remove from saved pieces: ":"Save ")+safe(p.name)+'">'+(favorite?"♥":"♡")+'</button><button type="button" class="quick-add" data-detail="'+p.id+'">Discover piece <span aria-hidden="true">↗</span></button></div><div class="product-meta"><h3><button type="button" class="product-title" data-detail="'+p.id+'">'+safe(p.name)+'</button></h3><span class="price">'+money(p.price)+'</span></div><p class="product-material">'+safe(p.material)+'</p><div class="swatches" aria-label="Available finish options: '+safe(p.variants.map(v=>v.name).join(", "))+'">'+p.variants.map(v=>'<span class="swatch" style="background:'+v.color+'" title="'+safe(v.name)+'" aria-hidden="true"></span>').join("")+'</div><button type="button" class="compare-toggle" data-compare="'+p.id+'" aria-label="Compare piece: '+safe(p.name)+'" aria-pressed="'+compare+'"><i aria-hidden="true">'+(compare?"✓":"")+'</i> Compare piece</button></article>';
 }).join(""):'<div class="results-empty"><p>No pieces match your selection.</p><button id="reset-filters" type="button">View all pieces</button></div>';
}
function updateCompareControl(){
 $("#compare-open").textContent="Compare ("+compared.length+")";
 $("#compare-open").disabled=compared.length<2;
 $("#compare-open").title=compared.length<2?"Select two or three pieces to compare":"Compare selected pieces";
}
function paintCompareControls(){
 $$(".compare-toggle").forEach(b=>{const active=compared.includes(b.dataset.compare);b.setAttribute("aria-pressed",String(active));b.querySelector("i").textContent=active?"✓":"";});
 updateCompareControl();
}
function toggleCompare(id){
 if(compared.includes(id))compared=compared.filter(x=>x!==id);
 else if(compared.length<3)compared.push(id);
 else {notify("Compare up to three pieces at a time.");return;}
 paintCompareControls();
 const b=$('[data-compare="'+id+'"]');if(b)b.focus({preventScroll:true});
}
function renderComparison(){
 const items=compared.map(product).filter(Boolean);
 $("#compare-content").innerHTML=items.length?'<div class="compare-grid" style="--compare-count:'+items.length+'">'+items.map(p=>'<article class="compare-card"><img src="'+p.image+'" alt="'+safe(p.alt)+'" width="960" height="1200" loading="lazy" decoding="async"><h3>'+safe(p.name)+'</h3><span class="price">'+money(p.price)+'</span><dl><dt>Category</dt><dd>'+safe(p.category)+'</dd><dt>Materials</dt><dd>'+safe(p.material)+'</dd><dt>Dimensions</dt><dd>'+safe(p.dimensions)+'</dd><dt>Finishes</dt><dd>'+safe(p.variants.map(x=>x.name).join(" · "))+'</dd></dl><button class="button button-outline" data-compare-detail="'+p.id+'" type="button">View piece <span aria-hidden="true">↗</span></button><button type="button" class="text-button" data-compare-remove="'+p.id+'" aria-label="Remove '+safe(p.name)+' from comparison">Remove</button></article>').join("")+'</div>':'<p class="studio-note">Choose pieces in the collection to compare them.</p>';
}
function galleryMarkup(p){
 const frames=galleryFrames(p,variant);
 return '<div class="detail-visual"><div class="detail-photo"><img id="gallery-image" src="'+frames[view].src+'" alt="'+safe(frames[view].alt)+'" width="960" height="1200"><span id="gallery-caption">'+safe(frames[view].label+' · '+p.variants[view===0?variant:0].name)+'</span><div class="gallery-controls"><button type="button" data-gallery-step="-1" aria-label="Previous product image">‹</button><button type="button" data-gallery-step="1" aria-label="Next product image">›</button></div></div><div class="gallery-thumbs" role="group" aria-label="Product image gallery">'+frames.map((f,i)=>'<button type="button" class="gallery-thumb" data-gallery="'+i+'" aria-pressed="'+(i===view)+'"><img src="'+f.src+'" alt="" loading="lazy" decoding="async"><span>'+safe(f.label)+'</span></button>').join("")+'</div></div>';
}
function updateGallery(){
 if(!openProduct)return;const f=galleryFrames(openProduct,variant);
 $("#gallery-image").src=f[view].src;$("#gallery-image").alt=f[view].alt;
 $("#gallery-caption").textContent=f[view].label+" · "+openProduct.variants[view===0?variant:0].name;
 $$(".gallery-thumb").forEach((b,i)=>{b.setAttribute("aria-pressed",String(view===i));b.querySelector("img").src=f[i].src;});
}
function renderProduct(){
 if(!openProduct)return;const p=openProduct;
 $("#product-detail").innerHTML='<div class="detail-layout">'+galleryMarkup(p)+'<div class="detail-copy"><p class="eyebrow">'+safe(p.category.toUpperCase())+'</p><h2 id="detail-name">'+safe(p.name)+'</h2><p class="detail-price">'+money(p.price)+'</p><p class="detail-description">'+safe(p.description)+'</p><span class="detail-label">Material / finish: <span id="selected-variant">'+safe(p.variants[variant].name)+'</span></span><div class="variant-group" role="group" aria-label="Select finish">'+p.variants.map((v,i)=>'<button class="variant" type="button" data-variant="'+i+'" aria-pressed="'+(i===variant)+'"><i aria-hidden="true" style="background:'+v.color+'"></i>'+safe(v.name)+'</button>').join("")+'</div><p class="dimensions">Dimensions: '+safe(p.dimensions)+' · Illustrative options and dimensions</p><div class="detail-actions"><div class="quantity" aria-label="Quantity"><button type="button" data-detail-qty="-1" '+(qty===1?"disabled":"")+' aria-label="Decrease quantity">−</button><span id="detail-qty" aria-live="polite">'+qty+'</span><button type="button" data-detail-qty="1" '+(qty===20?"disabled":"")+' aria-label="Increase quantity">+</button></div><button class="button button-dark" id="add-to-bag" type="button">Add to bag — '+money(p.price*qty)+' <span aria-hidden="true">↗</span></button></div><div class="detail-secondary"><button type="button" class="text-button" id="detail-room">Place in Room Studio ↗</button><button type="button" class="text-button" id="detail-share">Copy product link</button></div></div></div>';
}
function showProduct(id,trigger){openProduct=product(id);if(!openProduct)return;variant=0;qty=1;view=0;renderProduct();modalOpen(productDialog,trigger);}
function updateProductButtons(){
 $$(".variant").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===variant)));
 $("#selected-variant").textContent=openProduct.variants[variant].name;
 $("#detail-qty").textContent=qty;
 $('[data-detail-qty="-1"]').disabled=qty<=1;
 $('[data-detail-qty="1"]').disabled=qty>=20;
 $("#add-to-bag").innerHTML="Add to bag — "+money(openProduct.price*qty)+' <span aria-hidden="true">↗</span>';
}
function showShareLink(url){const el=document.createElement("input");el.value=url;el.setAttribute("aria-label","Product link");el.className="share-link";$(".detail-secondary").append(el);el.focus();el.select();}
function totalQty(){return cart.reduce((total,x)=>total+x.qty,0);}
function totalPrice(){return cart.reduce((total,x)=>total+product(x.id).price*x.qty,0);}
function renderBag(){
 const total=totalQty();$("#bag-count").textContent="("+total+")";
 $("#cart-items").innerHTML=cart.length?cart.map((x,i)=>{
 const p=product(x.id),v=p.variants[x.variant];return '<article class="cart-row"><img src="'+finishImage(p,x.variant)+'" alt="'+safe(p.name+' in '+v.name)+'" width="82" height="102"><div><h3>'+safe(p.name)+'</h3><p class="cart-variant">'+safe(v.name)+'</p><div class="quantity" aria-label="Quantity for '+safe(p.name)+'"><button type="button" data-cart-index="'+i+'" data-cart-adjust="-1" aria-label="Decrease '+safe(p.name)+' quantity" '+(x.qty===1?"disabled":"")+'>−</button><span>'+x.qty+'</span><button type="button" data-cart-index="'+i+'" data-cart-adjust="1" aria-label="Increase '+safe(p.name)+' quantity" '+(x.qty===20?"disabled":"")+'>+</button></div><button type="button" class="remove" data-remove="'+i+'" aria-label="Remove '+safe(p.name+' in '+v.name)+'">Remove</button></div><span class="price">'+money(p.price*x.qty)+'</span></article>';
 }).join(""):'<div class="cart-empty"><p>Your bag is waiting for something beautiful.</p><button type="button" id="continue-browsing" class="button button-outline">Explore collection <span aria-hidden="true">↗</span></button></div>';
 $("#cart-summary").innerHTML=cart.length?'<div class="cart-subtotal"><span>Subtotal</span><strong>'+money(totalPrice())+'</strong></div><p>Illustrative prices only. No payment or delivery is available in this concept store.</p><button class="button button-dark" id="checkout-open" type="button">Preview checkout <span aria-hidden="true">↗</span></button>':'';
}
let receipt="";
function selectionText(items){
 return ["VELORA — Demo selection","Portfolio demonstration only. No payment or delivery.","",
  ...items.map(x=>{const p=product(x.id);return p.name+" — "+p.variants[x.variant].name+" × "+x.qty+" — "+money(p.price*x.qty);}),
  "", "Subtotal: "+money(items.reduce((sum,x)=>sum+product(x.id).price*x.qty,0))].join("\n");
}
function renderCheckout(){
 receipt="";
 $("#checkout-title").textContent="Review your selection.";
 $("#checkout-description").textContent="Preview your pieces and finishes. No payment is collected and nothing will be shipped.";
 $("#checkout-lines").innerHTML=cart.map(x=>{const p=product(x.id);return '<li><div><strong>'+safe(p.name)+'</strong><span>'+safe(p.variants[x.variant].name)+' · Qty '+x.qty+'</span></div><b>'+money(p.price*x.qty)+'</b></li>';}).join("");
 $("#checkout-total").textContent=totalQty()+" "+(totalQty()===1?"piece":"pieces")+" · "+money(totalPrice());
 $("#checkout-confirm").hidden=false;$("#checkout-done").hidden=true;$("#checkout-download").hidden=true;
}
function addToCart(){if(!openProduct)return;const item=cart.find(x=>x.id===openProduct.id&&x.variant===variant);
 if(item){if(item.qty+qty>20){notify("A maximum of 20 units is available per finish in this demo.");return;}item.qty+=qty;}else cart.push({id:openProduct.id,variant,qty});
 persist();renderBag();modalClose(productDialog,false);modalOpen(cartDialog,$("#cart-open"));notify(openProduct.name+" added to your bag.");
}
function toggleSaved(id){if(saved.includes(id)){saved=saved.filter(x=>x!==id);notify("Removed from saved pieces.");}else{saved.push(id);notify("Saved to your collection.");}persist();renderCatalog();const next=$('[data-save="'+id+'"]');if(next)next.focus({preventScroll:true});else $("#saved-filter").focus({preventScroll:true});}
function resetFilters(){category="all";onlySaved=false;$("#catalog-search").value="";$("#sort").value="featured";$("#budget").value="all";renderCatalog();}
document.addEventListener("click",event=>{
 const b=event.target.closest("button");if(!b)return;
 if(b.dataset.category){category=b.dataset.category;renderCatalog();}
 else if(b.dataset.detail)showProduct(b.dataset.detail,b);
 else if(b.dataset.save)toggleSaved(b.dataset.save);
 else if(b.dataset.variant!==undefined){const i=Number(b.dataset.variant);if(openProduct&&validVariant(openProduct,i)){variant=i;view=0;updateProductButtons();updateGallery();}}
 else if(b.dataset.gallery!==undefined){view=Number(b.dataset.gallery);updateGallery();}
 else if(b.dataset.galleryStep){view=(view+Number(b.dataset.galleryStep)+3)%3;updateGallery();}
 else if(b.dataset.compare)toggleCompare(b.dataset.compare);
 else if(b.id==="compare-open"){if(compared.length>=2){renderComparison();modalOpen(compareDialog,b);}}
 else if(b.dataset.compareRemove){
  const removed=b.dataset.compareRemove,index=compared.indexOf(removed);
  compared=compared.filter(x=>x!==removed);paintCompareControls();
  if(compared.length<2){
   modalClose(compareDialog,false);
   ($('[data-compare="'+(compared[0]||removed)+'"]')||$("#catalog-search")).focus({preventScroll:true});
   notify("Choose at least two pieces to compare.");
  }else{
   renderComparison();
   $('[data-compare-remove="'+compared[Math.min(index,compared.length-1)]+'"]')?.focus({preventScroll:true});
  }
 }
 else if(b.dataset.compareDetail){modalClose(compareDialog,false);showProduct(b.dataset.compareDetail,$("#compare-open"));}
 else if(b.id==="detail-room"&&openProduct){const id=openProduct.id,v=variant;modalClose(productDialog,false);addRoomPiece(id,v);$("#studio").scrollIntoView();$("#room-plan").querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});}
 else if(b.id==="detail-share"&&openProduct){const url=new URL(location.href);url.searchParams.set("piece",openProduct.id);url.hash="collection";if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url.href).then(()=>notify("Product link copied.")).catch(()=>showShareLink(url.href));else showShareLink(url.href);}

 else if(b.dataset.detailQty){qty=Math.min(20,Math.max(1,qty+Number(b.dataset.detailQty)));updateProductButtons();}
 else if(b.id==="add-to-bag")addToCart();
 else if(b.dataset.cartAdjust){const i=Number(b.dataset.cartIndex);if(cart[i]){cart[i].qty=Math.min(20,Math.max(1,cart[i].qty+Number(b.dataset.cartAdjust)));persist();renderBag();const target=$('[data-cart-index="'+i+'"][data-cart-adjust="'+b.dataset.cartAdjust+'"]');const alternative=$('[data-cart-index="'+i+'"][data-cart-adjust="'+(-Number(b.dataset.cartAdjust))+'"]');focusTrigger(target&&!target.disabled?target:alternative&&!alternative.disabled?alternative:$("#cart-close"));}}
 else if(b.dataset.remove!==undefined){const i=Number(b.dataset.remove);if(!cart[i])return;cart.splice(i,1);persist();renderBag();focusTrigger($('[data-remove="'+Math.min(i,cart.length-1)+'"]')||$("#continue-browsing")||$("#cart-close"));}
 else if(b.id==="reset-filters"||b.id==="clear-filters"){resetFilters();$("#catalog-search").focus({preventScroll:true});}
 else if(b.id==="continue-browsing"){modalClose(cartDialog,false);$("#collection").scrollIntoView();$("#catalog-search").focus({preventScroll:true});}
 else if(b.id==="checkout-open"&&cart.length){const trigger=previousFocus;modalClose(cartDialog,false);renderCheckout();modalOpen(checkout,trigger);}
 else if(b.id==="checkout-confirm"&&cart.length){
  $("#checkout-title").textContent="Demo selection confirmed.";
  $("#checkout-description").textContent="Your demonstration order is complete. Nothing was charged or shipped.";
  $("#checkout-confirm").hidden=true;$("#checkout-done").hidden=false;$("#checkout-download").hidden=false;
  receipt=selectionText(cart);cart=[];persist();renderBag();$("#checkout-done").focus();
 }
 else if(b.id==="checkout-download"&&receipt){
  const href=URL.createObjectURL(new Blob([receipt],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=href;link.download="velora-demo-selection.txt";link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 }
 else if(b.id==="checkout-done")modalClose(checkout);

});
$("#catalog-search").addEventListener("input",renderCatalog);$("#sort").addEventListener("change",renderCatalog);$("#budget").addEventListener("change",renderCatalog);
$("#saved-filter").addEventListener("click",()=>{onlySaved=!onlySaved;renderCatalog();});
$("#search-open").addEventListener("click",()=>{$("#collection").scrollIntoView();$("#catalog-search").focus({preventScroll:true});});
$("#cart-open").addEventListener("click",()=>{renderBag();modalOpen(cartDialog,$("#cart-open"));});
$("#footer-bag").addEventListener("click",()=>{renderBag();modalOpen(cartDialog,$("#footer-bag"));});
$("#product-close").addEventListener("click",()=>modalClose(productDialog));
$("#cart-close").addEventListener("click",()=>modalClose(cartDialog));
function closeCheckout(){if(receipt){modalClose(checkout);return;}const trigger=previousFocus;modalClose(checkout,false);modalOpen(cartDialog,trigger);}
$("#checkout-close").addEventListener("click",closeCheckout);
$("#compare-close").addEventListener("click",()=>modalClose(compareDialog));
[productDialog,cartDialog,checkout,compareDialog].forEach(d=>{
 d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)(d===checkout?closeCheckout():modalClose(d));}});
 d.addEventListener("cancel",e=>{e.preventDefault();(d===checkout?closeCheckout():modalClose(d));});
});
renderCatalog();renderBag();updateCompareControl();
window.addEventListener("storage",e=>{
 if(e.key!==null&&e.key!==BAG_KEY&&e.key!==SAVED_KEY)return;
 const active=document.activeElement, detail=active?.dataset.detail, save=active?.dataset.save, compare=active?.dataset.compare;
 load();renderCatalog();renderBag();
 if(detail)focusTrigger($('[data-detail="'+detail+'"]'));
 else if(save)focusTrigger($('[data-save="'+save+'"]')||$("#saved-filter"));
 else if(compare)focusTrigger($('[data-compare="'+compare+'"]'));
 if(checkout.open&&!receipt){if(cart.length)renderCheckout();else closeCheckout();}
 if(cartDialog.open&&!document.contains(active))focusTrigger($("#cart-close"));
});

/* Room Studio: a scale-aware 2D furniture planner. */
const roomSize={w:450,h:380};
const footprints={luma:[76,80],cove:[120,68],halo:[45,50],forma:[194,91]};
const presets={
 living:[["forma",225,79,0,0],["cove",231,207,0,0],["luma",103,276,90,0],["halo",365,66,0,0]],
 reading:[["luma",150,159,0,0],["halo",230,111,0,0],["cove",288,258,90,1]],
 empty:[]
};
let roomSerial=0,room=[],roomPreset="living",roomFloor="oak",selectedRoom=null,drag=null;
const plan=$("#room-plan"),piecesLayer=$("#room-pieces");
const roomKey="velora-room-v2";
function nextRoomId(){return "r"+(++roomSerial);}
function makeRoomPiece(id,x,y,angle=0,v=0){return {key:nextRoomId(),id,x,y,angle,variant:v};}
function roomBounds(item){
 const dims=footprints[item.id],rotated=item.angle%180!==0;
 return {w:rotated?dims[1]:dims[0],h:rotated?dims[0]:dims[1]};
}
function clampRoom(item){
 const size=roomBounds(item);
 item.x=Math.max(size.w/2,Math.min(roomSize.w-size.w/2,item.x));
 item.y=Math.max(size.h/2,Math.min(roomSize.h-size.h/2,item.y));
}
function selected(){return room.find(x=>x.key===selectedRoom);}
function roomPrice(){return room.reduce((sum,x)=>sum+product(x.id).price,0);}
function roomStatus(message){$("#room-message").textContent=message;}
function loadRoom(){
 try{
 const raw=JSON.parse(localStorage.getItem(roomKey)||"null");
 if(raw&&Array.isArray(raw.pieces)&&raw.pieces.length<=10){
  room=raw.pieces.filter(x=>x&&product(x.id)&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&validVariant(product(x.id),x.variant)&&[0,90,180,270].includes(x.angle)).map(x=>makeRoomPiece(x.id,x.x,x.y,x.angle,x.variant));
  room.forEach(clampRoom);roomFloor=["oak","stone","walnut"].includes(raw.floor)?raw.floor:"oak";
  roomPreset=Object.hasOwn(presets,raw.preset)?raw.preset:"living";
  selectedRoom=room[0]?.key||null;return;
 }
 }catch{}
 applyPreset("living",false);
}
function applyPreset(name,paint=true){
 if(!Object.hasOwn(presets,name))return;roomPreset=name;
 room=presets[name].map(x=>makeRoomPiece(...x));selectedRoom=room[0]?.key||null;
 if(paint){renderRoom();roomStatus(name==="empty"?"Empty room selected.":"Room preset applied.");}
}
function paintRoomPiece(item,element){
 const [w,h]=footprints[item.id],p=product(item.id);
 element.style.left=(item.x/roomSize.w*100)+"%";element.style.top=(item.y/roomSize.h*100)+"%";
 element.style.width=(w/roomSize.w*100)+"%";element.style.height=(h/roomSize.h*100)+"%";
 element.style.setProperty("--angle",item.angle+"deg");element.style.setProperty("--piece-color",p.variants[item.variant].color);
 element.setAttribute("aria-label",p.name+", "+p.variants[item.variant].name+". Use arrow keys to move.");
 element.setAttribute("aria-pressed",String(item.key===selectedRoom));
}
function renderRoomSelection(){
 const item=selected(),p=item&&product(item.id);
 $("#room-selection").innerHTML=item?'<div class="room-item"><img src="'+finishImage(p,item.variant)+'" alt=""><div><strong>'+safe(p.name)+'</strong><small>'+safe(p.dimensions)+'<br>'+money(p.price)+'</small></div><span class="room-count">'+item.angle+'°</span></div><label class="sr-only" for="room-finish">Selected object finish</label><select class="room-material" id="room-finish">'+p.variants.map((v,i)=>'<option value="'+i+'" '+(i===item.variant?"selected":"")+'>'+safe(v.name)+'</option>').join("")+'</select><div class="room-item-actions"><button type="button" id="room-rotate">Rotate 90°</button><button type="button" id="room-remove">Remove piece</button></div>':'<p class="empty-selection">Select a piece in your floor plan to change its finish, rotate or remove it.</p>';
}
function renderRoom(){
 plan.dataset.floor=roomFloor;
 $$(".studio-presets button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.preset===roomPreset)));
 $$("button[data-floor]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.floor===roomFloor)));
 piecesLayer.innerHTML="";
 room.forEach(item=>{
  const p=product(item.id),el=document.createElement("button");
  el.type="button";el.className="room-piece";el.dataset.roomPiece=item.key;el.dataset.type=p.id;
  el.innerHTML='<span class="piece-shape" aria-hidden="true"></span><span class="piece-label" aria-hidden="true">'+safe(p.name.split(" ")[0])+'</span>';
  paintRoomPiece(item,el);piecesLayer.append(el);
 });
 renderRoomSelection();
 $("#room-count").textContent=String(room.length).padStart(2,"0");
 $("#room-total").textContent=money(roomPrice());$("#room-add-bag").disabled=!room.length;
}
function chooseRoom(key,focus=false){
 if(!room.some(x=>x.key===key))return;selectedRoom=key;
 $$(".room-piece").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.roomPiece===key)));
 renderRoomSelection();
 if(focus)$('[data-room-piece="'+key+'"]')?.focus({preventScroll:true});
}
function intersects(a,b,space=8){
 const da=roomBounds(a),db=roomBounds(b);
 return Math.abs(a.x-b.x)<(da.w+db.w)/2+space&&Math.abs(a.y-b.y)<(da.h+db.h)/2+space;
}
function addRoomPiece(id,v=0){
 if(!product(id)||!validVariant(product(id),v))return;
 if(room.length>=10){notify("Your room can contain up to ten pieces.");return;}
 const item=makeRoomPiece(id,roomSize.w/2,roomSize.h/2,0,v),d=roomBounds(item);
 // Find a free place when possible, while leaving the customer in control of overlaps.
 let found=false;
 for(let y=d.h/2+12;y<=roomSize.h-d.h/2-12&&!found;y+=20){
  for(let x=d.w/2+12;x<=roomSize.w-d.w/2-12;x+=20){
   item.x=x;item.y=y;if(!room.some(r=>intersects(item,r))){found=true;break;}
  }
 }
 if(!found){item.x=roomSize.w/2;item.y=roomSize.h/2;}
 clampRoom(item);room.push(item);selectedRoom=item.key;renderRoom();
 roomStatus(product(id).name+" added to room.");chooseRoom(item.key,true);
}
function rotateRoom(){
 const item=selected();if(!item)return;item.angle=(item.angle+90)%360;clampRoom(item);renderRoom();
 $("#room-rotate")?.focus({preventScroll:true});roomStatus(product(item.id).name+" rotated to "+item.angle+" degrees.");
}
function removeRoom(){
 const item=selected();if(!item)return;room=room.filter(x=>x.key!==item.key);
 selectedRoom=room[0]?.key||null;renderRoom();if(selectedRoom)chooseRoom(selectedRoom,true);else $("#room-catalog button")?.focus({preventScroll:true});
 roomStatus(product(item.id).name+" removed from room.");
}
function updatePiecePosition(item,el){clampRoom(item);paintRoomPiece(item,el);}
function saveRoom(){
 try{localStorage.setItem(roomKey,JSON.stringify({preset:roomPreset,floor:roomFloor,pieces:room}));notify("Your room layout is saved on this device.");}
 catch{notify("This browser could not save the layout.");}
}
function addRoomToBag(){
 if(!room.length)return;
 const additions=new Map();
 room.forEach(item=>{const key=item.id+":"+item.variant;additions.set(key,(additions.get(key)||0)+1);});
 for(const [key,n] of additions){const [id,v]=key.split(":");const matched=cart.find(x=>x.id===id&&x.variant===Number(v));if((matched?.qty||0)+n>20){notify("Your bag already contains the maximum quantity for a selected finish.");return;}}
 for(const [key,n] of additions){const [id,v]=key.split(":");const variant=Number(v),matched=cart.find(x=>x.id===id&&x.variant===variant);if(matched)matched.qty+=n;else cart.push({id,variant,qty:n});}
 persist();renderBag();modalOpen(cartDialog,$("#room-add-bag"));notify("Room selection added to your bag.");
}
$("#room-catalog").innerHTML=catalog.map(p=>'<button type="button" class="room-product" data-room-add="'+p.id+'" aria-label="Add '+safe(p.name)+' to room"><img src="'+p.image+'" alt="" loading="lazy" decoding="async"><span>'+safe(p.name.split(" ")[0])+'<small>'+money(p.price)+'</small></span><i aria-hidden="true">+</i></button>').join("");
document.addEventListener("click",event=>{
 const b=event.target.closest("button");if(!b)return;
 if(b.dataset.preset)applyPreset(b.dataset.preset);
 else if(b.id==="studio-reset"){applyPreset(roomPreset);roomStatus("Room layout reset.");}
 else if(b.dataset.floor){roomFloor=b.dataset.floor;plan.dataset.floor=roomFloor;$$("button[data-floor]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.floor===roomFloor)));}
 else if(b.dataset.roomAdd)addRoomPiece(b.dataset.roomAdd);
 else if(b.dataset.roomPiece){if(!drag)chooseRoom(b.dataset.roomPiece);}
 else if(b.id==="room-rotate")rotateRoom();
 else if(b.id==="room-remove")removeRoom();
 else if(b.id==="room-save")saveRoom();
 else if(b.id==="room-add-bag")addRoomToBag();
});
$("#room-selection").addEventListener("change",e=>{
 if(e.target.id!=="room-finish")return;const item=selected(),v=Number(e.target.value);
 if(item&&validVariant(product(item.id),v)){item.variant=v;const el=$('[data-room-piece="'+item.key+'"]');if(el)paintRoomPiece(item,el);renderRoomSelection();$("#room-finish").focus({preventScroll:true});}
});
plan.addEventListener("pointerdown",e=>{
 const el=e.target.closest(".room-piece");if(!el||e.button!==0)return;
 const item=room.find(x=>x.key===el.dataset.roomPiece);if(!item)return;
 chooseRoom(item.key);drag={id:e.pointerId,item,el,startX:e.clientX,startY:e.clientY,x:item.x,y:item.y};el.setPointerCapture(e.pointerId);el.classList.add("dragging");
});
plan.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 drag.item.x=drag.x+(e.clientX-drag.startX)/plan.clientWidth*roomSize.w;
 drag.item.y=drag.y+(e.clientY-drag.startY)/plan.clientHeight*roomSize.h;updatePiecePosition(drag.item,drag.el);
});
function endDrag(e){if(!drag||drag.id!==e.pointerId)return;drag.el.classList.remove("dragging");roomStatus(product(drag.item.id).name+" placed.");drag=null;}
plan.addEventListener("pointerup",endDrag);plan.addEventListener("pointercancel",endDrag);plan.addEventListener("lostpointercapture",endDrag);
plan.addEventListener("keydown",e=>{
 const el=e.target.closest(".room-piece");if(!el)return;const item=room.find(x=>x.key===el.dataset.roomPiece);if(!item)return;
 const offsets={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,-5],ArrowDown:[0,5]};
 if(offsets[e.key]){e.preventDefault();if(selectedRoom!==item.key)chooseRoom(item.key);item.x+=offsets[e.key][0]*(e.shiftKey?4:1);item.y+=offsets[e.key][1]*(e.shiftKey?4:1);updatePiecePosition(item,el);roomStatus(product(item.id).name+" moved.");}
 else if(e.key.toLowerCase()==="r"){e.preventDefault();selectedRoom=item.key;rotateRoom();}
 else if(e.key==="Delete"){e.preventDefault();selectedRoom=item.key;removeRoom();}
});
loadRoom();renderRoom();
/* Product deep links use the same accessible detail view. */
const linkedPiece=new URLSearchParams(location.search).get("piece");
if(linkedPiece&&product(linkedPiece)){showProduct(linkedPiece,$('[data-detail="'+linkedPiece+'"]'));}
