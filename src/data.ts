// Instagram handles and feed posts. Recipes live in recipes.ts, grinders in grinders.ts.
export const INSTAGRAM = 'https://instagram.com/brewsome.coffee'
export const OWNER = { handle: '@sourabhtashildar91', url: 'https://instagram.com/sourabhtashildar91' }

// Relative so the built site works from any IPFS gateway path.
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`

export type Post = { type: 'reel' | 'post'; date: string; img: string; url: string; /** Wide picture: shown whole on a marigold card. */ landscape?: boolean }

// Newest first. To add a post: save its image into public/ (named img-NN.jpg) and add a line.
export const FEED: Post[] = [
  { type: 'reel', date: 'Nov 10, 2026', img: 'img-01.jpg', url: 'https://www.instagram.com/reel/DfjvbSdx7_f/', landscape: true },
  { type: 'reel', date: 'Oct 2, 2026', img: 'img-02.jpg', url: 'https://www.instagram.com/reel/Dd_s5HAiq9_/' },
  { type: 'reel', date: 'May 24, 2026', img: 'img-03.jpg', url: 'https://www.instagram.com/reel/DYuGtKmFH3m/' },
  { type: 'post', date: 'Apr 25, 2026', img: 'img-04.jpg', url: 'https://www.instagram.com/p/DXjdYQbGvSQ/' },
  { type: 'reel', date: 'Apr 24, 2026', img: 'img-05.jpg', url: 'https://www.instagram.com/reel/DXiz1pOgHwN/' },
  { type: 'reel', date: 'Apr 17, 2026', img: 'img-06.jpg', url: 'https://www.instagram.com/reel/DXO8OXhjZr-/' },
  { type: 'reel', date: 'Mar 28, 2026', img: 'img-07.jpg', url: 'https://www.instagram.com/reel/DWa4VgfCEse/' },
  { type: 'reel', date: 'Mar 13, 2026', img: 'img-08.jpg', url: 'https://www.instagram.com/reel/DV1CgddD2kJ/' },
  { type: 'post', date: 'Mar 12, 2026', img: 'img-09.jpg', url: 'https://www.instagram.com/p/DVx3TgiiFG0/' },
]
