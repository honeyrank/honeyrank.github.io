(function () {
  'use strict';

  function makeShareUrl(target, channel, campaign, content) {
    var url = new URL(target, 'https://honeyranking.com/');
    if (url.protocol !== 'https:' || !['honeyranking.com', 'www.honeyranking.com'].includes(url.host) ||
        url.username || url.password) throw new Error('꿀랭킹 공개 페이지 주소를 사용하세요.');
    var slug = /^[a-z0-9][a-z0-9_-]{0,79}$/;
    if (!channel || !slug.test(channel.source || '') || !slug.test(channel.medium || '') ||
        !slug.test(campaign || '') || (content !== undefined && !slug.test(content))) {
      throw new Error('공유 채널과 캠페인 이름을 확인해 주세요.');
    }
    url.hostname = 'honeyranking.com';
    url.search = '';
    url.searchParams.set('utm_source', channel.source);
    url.searchParams.set('utm_medium', channel.medium);
    url.searchParams.set('utm_campaign', campaign);
    if (content !== undefined) url.searchParams.set('utm_content', content);
    return url.href;
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { makeShareUrl: makeShareUrl };
  if (typeof window !== 'undefined') window.hnyShareUrl = makeShareUrl;
}());
