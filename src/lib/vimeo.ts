export const extractVimeoId = (url: string): string | null => {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /player\.vimeo\.com\/video\/(\d+)/,
    /vimeo\.com\/channels\/[^/]+\/(\d+)/,
    /vimeo\.com\/groups\/[^/]+\/videos\/(\d+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

export const getVimeoThumbnail = (
  videoId: string,
  _size = '640x360'
): string => {
  return `https://vumbnail.com/${videoId}.jpg`;
};

export const getVimeoEmbedUrl = (
  videoId: string,
  options: {
    autoplay?: boolean;
    muted?: boolean;
    loop?: boolean;
    controls?: boolean;
    title?: boolean;
    portrait?: boolean;
    byline?: boolean;
  } = {}
): string => {
  const {
    autoplay = false,
    muted = false,
    loop = false,
    controls = true,
    title = true,
    portrait = true,
    byline = true,
  } = options;

  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    muted: muted ? '1' : '0',
    loop: loop ? '1' : '0',
    controls: controls ? '1' : '0',
    title: title ? '1' : '0',
    portrait: portrait ? '1' : '0',
    byline: byline ? '1' : '0',
  });

  return `https://player.vimeo.com/video/${videoId}?${params.toString()}`;
};
