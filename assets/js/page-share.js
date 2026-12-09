(function () {
  'use strict';

  function setupShare(panel) {
    var channel = panel.querySelector('[data-share-channel]');
    var address = panel.querySelector('[data-share-address]');
    var button = panel.querySelector('[data-copy-share]');
    var status = panel.querySelector('[data-share-status]');

    function updateAddress() {
      var selected = channel.selectedOptions[0];
      address.value = window.hnyShareUrl(panel.dataset.shareUrl, {
        source: selected.value,
        medium: selected.dataset.medium
      }, panel.dataset.shareCampaign, panel.dataset.shareContent);
      status.textContent = '';
    }

    try {
      updateAddress();
    } catch (_) {
      return;
    }
    channel.addEventListener('change', updateAddress);
    button.addEventListener('click', async function () {
      var current = address.value;
      try {
        await navigator.clipboard.writeText(current);
        if (address.value === current) status.textContent = '공유 링크를 복사했습니다.';
      } catch (_) {
        address.focus();
        address.select();
        status.textContent = '주소를 선택했습니다. 복사해서 사용하세요.';
      }
    });
    panel.hidden = false;
  }

  if (typeof window.hnyShareUrl === 'function') {
    document.querySelectorAll('[data-page-share]').forEach(setupShare);
  }
}());
