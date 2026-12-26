/** Ask Cloudinary for a right-sized, modern-format rendition. Other URLs pass through. */
export const sized = (url, width) =>
  url.includes('res.cloudinary.com')
    ? url.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width}/`)
    : url;
