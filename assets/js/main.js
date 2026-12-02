/*!
 * Blink Glow – landing page
 * Không phụ thuộc thư viện. Toàn bộ nội dung đã có sẵn trong HTML (SEO);
 * file này chỉ bổ sung tương tác: đổi màu/size/số lượng, đếm ngược, tóm tắt đơn, gửi form.
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var IMG = 'assets/img/';

  /* ---------- Dữ liệu biến thể (khớp với HTML mặc định = màu đen) ---------- */
  var VARIANTS = {
    den: {
      short: 'Đen',
      label: 'Đen, viền đỏ và trắng',
      images: [
        { slug: 'den-mat-truoc', alt: 'Áo polo nam đen viền kẻ đỏ trắng, mặt trước' },
        { slug: 'den-mat-sau', alt: 'Áo polo nam đen viền kẻ, mặt sau' },
        { slug: 'den-gap-gon', alt: 'Áo polo nam đen viền kẻ gấp gọn' },
        { slug: 'den-nguoi-mau', alt: 'Người mẫu mặc áo polo nam đen viền kẻ' }
      ],
      closeups: [
        { slug: 'den-co-ao', title: 'Cổ áo viền kẻ', desc: 'Cổ bẻ dệt viền kẻ đỏ và trắng.' },
        { slug: 'den-bo-tay', title: 'Bo tay đồng bộ', desc: 'Viền kẻ lặp lại ở bo tay, nhìn là thấy một bộ.' },
        { slug: 'den-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu đỏ trên nền đen.' },
        { slug: 'den-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.' }
      ]
    },
    navy: {
      short: 'Xanh navy',
      label: 'Xanh navy, viền trắng và xanh xám',
      images: [
        { slug: 'navy-mat-truoc', alt: 'Áo polo nam xanh navy viền kẻ trắng và xanh xám, mặt trước' },
        { slug: 'navy-mat-sau', alt: 'Áo polo nam xanh navy viền kẻ, mặt sau' },
        { slug: 'navy-gap-gon', alt: 'Áo polo nam xanh navy viền kẻ gấp gọn' },
        { slug: 'navy-nguoi-mau', alt: 'Người mẫu mặc áo polo nam xanh navy viền kẻ' }
      ],
      closeups: [
        { slug: 'navy-co-ao', title: 'Cổ áo viền kẻ', desc: 'Cổ bẻ dệt viền kẻ trắng và xanh xám.' },
        { slug: 'navy-bo-tay', title: 'Bo tay đồng bộ', desc: 'Viền kẻ trắng và xanh xám lặp lại ở bo tay.' },
        { slug: 'navy-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu xanh nhạt trên nền navy.' },
        { slug: 'navy-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.' }
      ]
    },
    trang: {
      short: 'Trắng',
      label: 'Trắng, viền đỏ đô và xanh nhạt',
      images: [
        { slug: 'trang-mat-truoc', alt: 'Áo polo nam trắng viền kẻ đỏ đô và xanh nhạt, mặt trước' },
        { slug: 'trang-mat-sau', alt: 'Áo polo nam trắng viền kẻ, mặt sau' },
        { slug: 'trang-gap-gon', alt: 'Áo polo nam trắng viền kẻ gấp gọn' },
        { slug: 'trang-nguoi-mau', alt: 'Người mẫu mặc áo polo nam trắng viền kẻ' }
      ],
      closeups: [
        { slug: 'trang-co-ao', title: 'Cổ áo viền kẻ', desc: 'Cổ bẻ dệt viền kẻ đỏ đô và xanh nhạt.' },
        { slug: 'trang-bo-tay', title: 'Bo tay đồng bộ', desc: 'Viền kẻ lặp lại ở bo tay, nhìn là thấy một bộ.' },
        { slug: 'trang-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu đỏ đô trên nền trắng.' },
        { slug: 'trang-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.' }
      ]
    },
    'den-caro': {
      short: 'Đen cổ caro',
      label: 'Đen, cổ caro vàng và trắng',
      images: [
        { slug: 'den-caro-mat-truoc', alt: 'Áo polo nam đen cổ caro vàng và trắng, mặt trước' },
        { slug: 'den-caro-mat-sau', alt: 'Áo polo nam đen cổ caro vàng và trắng, mặt sau' },
        { slug: 'den-caro-gap-gon', alt: 'Áo polo nam đen cổ caro vàng và trắng gấp gọn' },
        { slug: 'den-caro-nguoi-mau', alt: 'Người mẫu mặc áo polo nam đen cổ caro vàng và trắng' }
      ],
      closeups: [
        { slug: 'den-caro-co-ao', title: 'Cổ áo caro', desc: 'Cổ bẻ dệt họa tiết caro đen, vàng và trắng.', alt: 'Cổ áo họa tiết caro trên áo polo đen cổ caro vàng và trắng' },
        { slug: 'den-caro-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu vàng nhạt trên nền đen.', alt: 'Logo thêu ngực trái trên áo polo đen cổ caro vàng và trắng' },
        { slug: 'den-caro-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.', alt: 'Nẹp áo hai cúc trên áo polo đen cổ caro vàng và trắng' },
        { slug: 'den-caro-co-sau', title: 'Cổ sau liền họa tiết', desc: 'Họa tiết caro chạy hết vòng cổ, nhìn từ phía sau vẫn gọn.', alt: 'Cổ sau họa tiết caro của áo polo đen cổ caro vàng và trắng' }
      ]
    },
    'navy-caro': {
      short: 'Xanh navy cổ caro',
      label: 'Xanh navy, cổ caro xanh lá và đỏ',
      images: [
        { slug: 'navy-caro-mat-truoc', alt: 'Áo polo nam xanh navy cổ caro xanh lá và đỏ, mặt trước' },
        { slug: 'navy-caro-mat-sau', alt: 'Áo polo nam xanh navy cổ caro xanh lá và đỏ, mặt sau' },
        { slug: 'navy-caro-gap-gon', alt: 'Áo polo nam xanh navy cổ caro xanh lá và đỏ gấp gọn' },
        { slug: 'navy-caro-nguoi-mau', alt: 'Người mẫu mặc áo polo nam xanh navy cổ caro xanh lá và đỏ' }
      ],
      closeups: [
        { slug: 'navy-caro-co-ao', title: 'Cổ áo caro', desc: 'Cổ bẻ dệt họa tiết caro xanh lá và đỏ trên nền navy.', alt: 'Cổ áo họa tiết caro trên áo polo xanh navy cổ caro xanh lá và đỏ' },
        { slug: 'navy-caro-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu trắng trên nền navy.', alt: 'Logo thêu ngực trái trên áo polo xanh navy cổ caro xanh lá và đỏ' },
        { slug: 'navy-caro-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.', alt: 'Nẹp áo hai cúc trên áo polo xanh navy cổ caro xanh lá và đỏ' },
        { slug: 'navy-caro-co-sau', title: 'Cổ sau liền họa tiết', desc: 'Họa tiết caro chạy hết vòng cổ, nhìn từ phía sau vẫn gọn.', alt: 'Cổ sau họa tiết caro của áo polo xanh navy cổ caro xanh lá và đỏ' }
      ]
    },
    'trang-caro': {
      short: 'Trắng cổ caro',
      label: 'Trắng, cổ caro xanh lá và đỏ',
      images: [
        { slug: 'trang-caro-mat-truoc', alt: 'Áo polo nam trắng cổ caro xanh lá và đỏ, mặt trước' },
        { slug: 'trang-caro-mat-sau', alt: 'Áo polo nam trắng cổ caro xanh lá và đỏ, mặt sau' },
        { slug: 'trang-caro-gap-gon', alt: 'Áo polo nam trắng cổ caro xanh lá và đỏ gấp gọn' },
        { slug: 'trang-caro-nguoi-mau', alt: 'Người mẫu mặc áo polo nam trắng cổ caro xanh lá và đỏ' }
      ],
      closeups: [
        { slug: 'trang-caro-co-ao', title: 'Cổ áo caro', desc: 'Cổ bẻ dệt họa tiết caro xanh lá và đỏ trên nền trắng.', alt: 'Cổ áo họa tiết caro trên áo polo trắng cổ caro xanh lá và đỏ' },
        { slug: 'trang-caro-logo-theu', title: 'Logo thêu ngực trái', desc: 'Vòng nguyệt quế thêu đen trên nền trắng.', alt: 'Logo thêu ngực trái trên áo polo trắng cổ caro xanh lá và đỏ' },
        { slug: 'trang-caro-nep-ao', title: 'Nẹp áo hai cúc', desc: 'Nẹp ngắn, hai cúc, không rườm rà.', alt: 'Nẹp áo hai cúc trên áo polo trắng cổ caro xanh lá và đỏ' },
        { slug: 'trang-caro-co-sau', title: 'Cổ sau liền họa tiết', desc: 'Họa tiết caro chạy hết vòng cổ, nhìn từ phía sau vẫn gọn.', alt: 'Cổ sau họa tiết caro của áo polo trắng cổ caro xanh lá và đỏ' }
      ]
    }
  };

  // Ảnh hero: mọi mẫu đều dùng ảnh người mẫu (ảnh thứ 4 của thư viện)
  var HERO = {
    'den': { slug: 'den-nguoi-mau', alt: 'Người mẫu nam mặc áo polo đen viền kẻ đỏ trắng' },
    'navy': { slug: 'navy-nguoi-mau', alt: 'Người mẫu nam mặc áo polo xanh navy viền kẻ trắng và xanh xám' },
    'trang': { slug: 'trang-nguoi-mau', alt: 'Người mẫu nam mặc áo polo trắng viền kẻ đỏ đô và xanh nhạt' },
    'den-caro': { slug: 'den-caro-nguoi-mau', alt: 'Người mẫu nam mặc áo polo đen cổ caro vàng và trắng' },
    'navy-caro': { slug: 'navy-caro-nguoi-mau', alt: 'Người mẫu nam mặc áo polo xanh navy cổ caro xanh lá và đỏ' },
    'trang-caro': { slug: 'trang-caro-nguoi-mau', alt: 'Người mẫu nam mặc áo polo trắng cổ caro xanh lá và đỏ' }
  };

  var TIER_LABELS = { 1: 'Mua lẻ 1 chiếc', 2: 'Combo 2 chiếc', 3: 'Combo 3 chiếc kèm quà tặng' };

  var state = { color: 'den', idx: 0, size: 'M', qty: 1 };

  /* ---------- Tiện ích ---------- */
  function fmt(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  }
  function pct(price, old) {
    return price > 0 && old > price ? '-' + Math.round((1 - price / old) * 100) + '%' : '-[X]%';
  }
  function setText(sel, text) {
    $$(sel).forEach(function (el) { el.textContent = text; });
  }
  function srcset(slug, widths) {
    return widths.map(function (w) { return IMG + 'polo-' + slug + '-' + w + '.webp ' + w + 'w'; }).join(', ');
  }

  /* ---------- Giá theo gói (đọc từ HTML: data-price / data-old trên .tier) ---------- */
  var tiers = {};
  $$('.tier[data-qty]').forEach(function (el) {
    tiers[el.getAttribute('data-qty')] = {
      price: Number(el.getAttribute('data-price')) || 0,
      old: Number(el.getAttribute('data-old')) || 0
    };
  });
  // Cập nhật huy hiệu % của các gói có giá thật
  $$('.tier[data-qty]').forEach(function (el) {
    var t = tiers[el.getAttribute('data-qty')];
    var badge = $('[data-tier-badge]', el);
    var now = $('.tier__now', el);
    if (t.price > 0) {
      if (badge) badge.innerHTML = '<span class="sr-only">Giảm </span>' + pct(t.price, t.old);
      if (now) now.innerHTML = '<span class="sr-only">Giá </span>' + fmt(t.price);
    }
  });

  /* ---------- Render ---------- */
  var mainImg = $('#gallery-main');
  var thumbsWrap = $('#gallery-thumbs');
  var closeupFigs = $$('#closeups figure');
  var heroImg = $('#hero-img');

  function renderHero() {
    if (!heroImg) return;
    var h = HERO[state.color];
    heroImg.src = IMG + 'polo-' + h.slug + '-720.webp';
    heroImg.srcset = srcset(h.slug, [480, 720, 1080]);
    heroImg.alt = h.alt;
  }

  function renderGallery() {
    if (!mainImg || !thumbsWrap) return;
    var v = VARIANTS[state.color];
    var idx = Math.min(state.idx, v.images.length - 1);
    var cur = v.images[idx];
    mainImg.src = IMG + 'polo-' + cur.slug + '-720.webp';
    mainImg.srcset = srcset(cur.slug, [480, 720, 1080]);
    mainImg.alt = cur.alt;

    $$('.thumb', thumbsWrap).forEach(function (btn, i) {
      var im = v.images[i];
      if (!im) { btn.hidden = true; return; }
      btn.hidden = false;
      btn.setAttribute('aria-label', im.alt);
      btn.setAttribute('aria-pressed', String(i === idx));
      $('img', btn).src = IMG + 'polo-' + im.slug + '-thumb.webp';
    });
  }

  function renderCloseups() {
    var v = VARIANTS[state.color];
    closeupFigs.forEach(function (fig, i) {
      var c = v.closeups[i];
      if (!c) return;
      var img = $('img', fig);
      img.src = IMG + 'polo-' + c.slug + '-640.webp';
      img.srcset = srcset(c.slug, [480, 640, 960]);
      img.alt = c.alt || (c.title + ' – áo polo ' + v.short.toLowerCase());
      $('strong', fig).textContent = c.title;
      $('span', fig).textContent = c.desc;
    });
  }

  function renderOrder() {
    var v = VARIANTS[state.color];
    var t = tiers[state.qty] || { price: 0, old: 0 };
    var priceText = t.price > 0 ? fmt(t.price) : (state.qty === 1 ? '[GIÁ]' : '[GIÁ COMBO ' + state.qty + ']');
    var oldText = t.old > 0 ? fmt(t.old) : '[GIÁ GỐC]';

    setText('[data-tier-label]', TIER_LABELS[state.qty]);
    setText('[data-tier-price]', priceText);
    setText('[data-tier-old]', oldText);
    setText('[data-summary-badge]', pct(t.price, t.old));

    var sImg = $('#summary-img');
    if (sImg) sImg.src = IMG + 'polo-' + v.images[0].slug + '-480.webp';
  }

  function render() {
    var v = VARIANTS[state.color];

    $$('.js-color').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === state.color)); });
    $$('[data-pick-color]').forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-pick-color') === state.color); });
    $$('.js-size').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-size') === state.size)); });
    $$('.js-qty').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-qty')) === state.qty)); });

    setText('[data-color-label]', v.label);
    setText('[data-color-short]', v.short);
    setText('[data-size-out]', state.size);

    var form = $('#order-form');
    if (form) {
      form.elements.color.value = v.label;
      form.elements.size.value = state.size;
      form.elements.quantity.value = String(state.qty);
    }
    renderOrder();
  }

  /* ---------- Sự kiện ---------- */
  $$('.js-color').forEach(function (b) {
    b.addEventListener('click', function () {
      state.color = b.getAttribute('data-color');
      state.idx = 0;
      render();
      renderHero();
      renderGallery();
      renderCloseups();
    });
  });
  $$('[data-pick-color]').forEach(function (a) {
    a.addEventListener('click', function () {
      state.color = a.getAttribute('data-pick-color');
      state.idx = 0;
      render();
      renderHero();
      renderGallery();
      renderCloseups();
    });
  });
  $$('.js-size').forEach(function (b) {
    b.addEventListener('click', function () { state.size = b.getAttribute('data-size'); render(); });
  });
  $$('.js-qty').forEach(function (b) {
    b.addEventListener('click', function () { state.qty = Number(b.getAttribute('data-qty')); render(); });
  });
  $$('[data-pick-qty]').forEach(function (a) {
    a.addEventListener('click', function () { state.qty = Number(a.getAttribute('data-pick-qty')); render(); });
  });
  if (thumbsWrap) {
    thumbsWrap.addEventListener('click', function (e) {
      var btn = e.target.closest('.thumb');
      if (!btn) return;
      state.idx = Number(btn.getAttribute('data-index')) || 0;
      renderGallery();
    });
  }

  /* ---------- Thanh mua hàng (mobile): hiện sau khi khách đã xem sản phẩm, ẩn khi tới form ---------- */
  var buybar = $('#buybar');
  var secProduct = $('#san-pham');
  var secOrder = $('#dat-hang');
  var priceAnchor = $('#san-pham .price-row') || secProduct;
  if (buybar && secProduct && secOrder) {
    var ticking = false;
    var updateBuybar = function () {
      ticking = false;
      var vh = window.innerHeight;
      // Chỉ hiện sau khi khách đã cuộn qua khối giá trong phần sản phẩm, và ẩn khi form đặt hàng xuất hiện
      var show = priceAnchor.getBoundingClientRect().bottom < vh * 0.4 && secOrder.getBoundingClientRect().top > vh;
      buybar.classList.toggle('is-on', show);
    };
    var requestUpdate = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateBuybar); }
    };
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    updateBuybar();
  }

  /* ---------- Video: nút phát lớn (chỉ hiện khi có JS) ---------- */
  var vid = $('#proof-video');
  var vbtn = $('#video-play');
  if (vid && vbtn) {
    vbtn.hidden = false;
    vbtn.addEventListener('click', function () {
      var p = vid.play();
      if (p && p.catch) p.catch(function () { vbtn.hidden = false; });
    });
    vid.addEventListener('play', function () { vbtn.hidden = true; });
    vid.addEventListener('ended', function () { vbtn.hidden = false; });
  }

  /* ---------- Đếm ngược Flash Sale ---------- */
  var main = $('#main');
  var startMs = Date.parse(((main && main.getAttribute('data-sale-start')) || '') + 'T00:00:00+07:00');
  var days = Number(main && main.getAttribute('data-sale-days')) || 30;
  var cdEls = $$('[data-countdown]');
  var leadEls = $$('[data-countdown-lead]');

  function p2(n) { return String(n).padStart(2, '0'); }

  function tickCountdown() {
    if (isNaN(startMs)) return false;
    var endMs = startMs + days * 86400000;
    var now = Date.now();
    var target = now < startMs ? startMs : endMs;
    var diff = Math.floor((target - now) / 1000);
    var lead, value;
    if (diff <= 0) {
      lead = 'Ưu đãi đã kết thúc';
      value = '';
    } else {
      var d = Math.floor(diff / 86400);
      var h = Math.floor((diff % 86400) / 3600);
      var m = Math.floor((diff % 3600) / 60);
      var s = diff % 60;
      lead = now < startMs ? 'Mở bán sau' : 'Kết thúc sau';
      value = (d > 0 ? d + ' ngày ' : '') + p2(h) + ':' + p2(m) + ':' + p2(s);
    }
    leadEls.forEach(function (el) { el.textContent = lead; });
    cdEls.forEach(function (el) { el.textContent = value; el.setAttribute('role', 'timer'); });
    return diff > 0;
  }

  if (cdEls.length) {
    // Ngày kết thúc hiển thị = giây cuối cùng của ngày thứ N (giờ Việt Nam)
    if (!isNaN(startMs)) {
      var ed = new Date(startMs + days * 86400000 - 1000 + 7 * 3600000);
      setText('[data-sale-end]', p2(ed.getUTCDate()) + '/' + p2(ed.getUTCMonth() + 1) + '/' + ed.getUTCFullYear());
    }
    if (tickCountdown()) {
      var timer = setInterval(function () { if (!tickCountdown()) clearInterval(timer); }, 1000);
    }
  }

  /* ---------- Form đặt hàng ---------- */
  var form = $('#order-form');
  var success = $('#order-success');
  var statusEl = $('#form-status');

  function showError(input, errId, bad) {
    var err = $('#' + errId);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (err) err.hidden = !bad;
    return bad;
  }

  function validate() {
    var f = form.elements;
    var phone = f.phone.value.replace(/[\s.\-]/g, '');
    var badName = showError(f.name, 'err-name', !f.name.value.trim());
    var badPhone = showError(f.phone, 'err-phone', !/^(0|\+?84)\d{9}$/.test(phone));
    var badAddr = showError(f.address, 'err-addr', !f.address.value.trim());
    if (badName) { f.name.focus(); return false; }
    if (badPhone) { f.phone.focus(); return false; }
    if (badAddr) { f.address.focus(); return false; }
    return true;
  }

  function showSuccess() {
    setText('[data-out-name]', form.elements.name.value.trim());
    setText('[data-out-phone]', form.elements.phone.value.trim());
    form.hidden = true;
    success.hidden = false;
    success.focus();
  }

  if (form && success) {
    ['name', 'phone', 'address'].forEach(function (n) {
      form.elements[n].addEventListener('input', function () {
        this.setAttribute('aria-invalid', 'false');
        var err = $('#err-' + (n === 'address' ? 'addr' : n));
        if (err) err.hidden = true;
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (statusEl) statusEl.hidden = true;
      if (!validate()) return;

      // Ô bẫy spam bị điền → bỏ qua âm thầm
      if (form.elements.website.value) { showSuccess(); return; }

      var endpoint = form.getAttribute('action');
      if (!endpoint) {
        // Chưa gắn nơi nhận đơn: chỉ chạy thử giao diện. Xem README trước khi chạy thật.
        if (window.console) console.warn('[Blink Glow] Form chưa có action nên đơn KHÔNG được gửi đi. Xem README.');
        showSuccess();
        return;
      }

      var btn = $('button[type="submit"]', form);
      var payload = {
        name: form.elements.name.value.trim(),
        phone: form.elements.phone.value.trim(),
        address: form.elements.address.value.trim(),
        color: form.elements.color.value,
        size: form.elements.size.value,
        quantity: Number(form.elements.quantity.value),
        note: form.elements.note.value.trim(),
        page: location.href,
        submittedAt: new Date().toISOString()
      };
      btn.disabled = true;

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        showSuccess();
      }).catch(function () {
        if (statusEl) {
          statusEl.textContent = 'Chưa gửi được đơn. Bạn thử lại hoặc nhắn shop qua Zalo/hotline giúp mình nhé.';
          statusEl.hidden = false;
        }
      }).then(function () { btn.disabled = false; });
    });

    var resetBtn = $('#order-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        state.qty = 1;
        render();
        $$('[aria-invalid]', form).forEach(function (el) { el.setAttribute('aria-invalid', 'false'); });
        success.hidden = true;
        form.hidden = false;
        form.elements.name.focus();
      });
    }
  }
})();
