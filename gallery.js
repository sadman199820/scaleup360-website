(() => {
  'use strict';
  const gallery = document.querySelector('#gallery, [data-gallery]');
  if (!gallery) return;
  const names = {
    'astorion': 'Astorion',
    'charles-prints': 'Charles Prints',
    'sailor-australia': 'Sailor Australia',
    'data-automation': 'Spreadsheet automation'
  };
  const catalogue = [
    ['astorion', 'astorion-black-tee', 'Black tee, up close', 'reel'],
    ['sailor-australia', 'sailor-cufflinks-crimson', 'Gold and crimson cufflinks'],
    ['charles-prints', 'charles-custom-hoodie', 'Custom hoodie printing'],
    ['astorion', 'astorion-workwear-polo', 'Workwear polo launch'],
    ['astorion', 'astorion-bulk-polo', 'Bulk polo pricing', 'reel'],
    ['charles-prints', 'charles-custom-tee', 'Peeling the film from a printed tee'],
    ['astorion', 'astorion-cream-hoodie', 'Cream hoodie launch', 'reel'],
    ['sailor-australia', 'sailor-floral-tie', 'Floral necktie'],
    ['astorion', 'astorion-neck-ribbing', 'Neck ribbing detail'],
    ['astorion', 'astorion-solid-tees', 'Solid tees'],
    ['astorion', 'astorion-stitching', 'Stitching detail'],
    ['charles-prints', 'charles-combed-cotton', 'Australian combed cotton'],
    ['astorion', 'astorion-sweatshirt-cuff', 'Sweatshirt cuff detail'],
    ['astorion', 'astorion-hoodie-preorder', 'Black hoodie pre-order'],
    ['astorion', 'astorion-clearance-rack', 'Stock clearance sale'],
    ['astorion', 'astorion-polo-sale', 'Polo clearance sale'],
    ['astorion', 'astorion-tee-200gsm', '200 GSM cotton tee'],
    ['astorion', 'astorion-cream-hoodie', 'Bulk orders for cream hoodies'],
    ['data-automation', 'monthly-category-hours.png', 'Volunteer hours by agency in Google Sheets', 'report'],
    ['data-automation', 'before-after.jpg', 'Data extraction with VBA', 'report'],
    ['data-automation', 'designer-tracker.jpg', 'Team task report', 'report'],
    ['data-automation', 'statement-check.jpg', 'Statement reconciliation', 'report'],
    ['data-automation', 'duration-tracker.webp', 'Purchase duration tracker', 'report']
  ].map(([brand, file, description, kind]) => {
    const video = kind === 'reel';
    const path = '/media/' + (video ? 'reels/' : kind === 'report' ? 'data/' : 'creative/') + file;
    const src = kind === 'report' ? path : path + (video ? '.mp4' : '.webp');
    const thumb = kind === 'report' ? src : path + (video ? '' : '-540') + '.webp';
    return {brand, src, thumb, video, label:names[brand] + ' · ' + description};
  });
  const more = document.getElementById('more-work');
  const filters = document.querySelectorAll('.filters button');
  let expanded = !more;
  let brand = gallery.dataset.gallery || 'all';
  let items = [];
  let index = 0;
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Creative work');
  viewer.innerHTML = `
    <button class="close round" aria-label="Close viewer" autofocus>×</button>
    <figure class="frame"></figure>
    <div class="controls">
      <button class="prev round" aria-label="Previous item">←</button>
      <span role="status"></span>
      <button class="next round" aria-label="Next item">→</button>
    </div>`;
  document.body.append(viewer);
  const frame = viewer.querySelector('figure');
  function show(step) {
    index = (step + items.length) % items.length;
    const item = items[index];
    const media = document.createElement(item.video ? 'video' : 'img');
    if (item.video) {
      media.controls = true;
      media.playsInline = true;
      media.poster = item.thumb;
      media.autoplay = true;
    } else media.alt = item.label;
    media.src = item.src;
    const caption = document.createElement('figcaption');
    caption.textContent = item.label;
    frame.replaceChildren(media, caption);
    viewer.querySelector('[role=status]').textContent = (index + 1) + ' / ' + items.length;
    if (!viewer.open) viewer.showModal();
  }
  viewer.querySelector('.close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => frame.replaceChildren());
  viewer.querySelector('.prev').onclick = () => show(index - 1);
  viewer.querySelector('.next').onclick = () => show(index + 1);
  viewer.addEventListener('keydown', event => {
    if (event.target.closest('video')) return;
    if (event.key === 'ArrowLeft') show(index - 1);
    if (event.key === 'ArrowRight') show(index + 1);
  });
  let touch;
  frame.addEventListener('touchstart', e => { touch = e.touches[0]; }, {passive:true});
  frame.addEventListener('touchend', e => {
    if (!touch || e.target.closest('video')) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 1.5)) show(index + (dx < 0 ? 1 : -1));
  }, {passive:true});

  function draw() {
    items = catalogue.filter(item => brand === 'all' ? item.brand !== 'data-automation' : item.brand === brand);
    gallery.replaceChildren(...items.slice(0, expanded ? items.length : 6).map((item, i) => {
      const button = document.createElement('button');
      button.className = 'media-tile';
      button.setAttribute('aria-label', (item.video ? 'Play ' : 'View ') + item.label);
      const image = new Image();
      image.loading = 'lazy';
      image.src = item.thumb;
      image.alt = '';
      button.append(image);
      if (item.video) {
        const play = document.createElement('span');
        play.className = 'play';
        button.append(play);
      }
      button.onclick = () => show(i);
      return button;
    }));
    if (!more) return;
    more.hidden = items.length <= 6;
    more.textContent = expanded ? 'Show fewer' : 'View all ' + items.length + ' pieces';
    more.setAttribute('aria-expanded', String(expanded));
  }
  if (more) more.onclick = () => {
    expanded = !expanded;
    draw();
    if (expanded) gallery.children[6].focus();
    else {
      more.focus({preventScroll:true});
      gallery.scrollIntoView({block:'start'});
    }
  };
  filters.forEach(button => button.onclick = () => {
    filters.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
    brand = button.dataset.brand;
    expanded = false;
    draw();
  });
  draw();
})();
