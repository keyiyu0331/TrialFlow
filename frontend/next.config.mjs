/** @type {import('next').NextConfig} */
const nextConfig = {
  // E2E builds into its own folder so `npm run e2e` never clobbers a running `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
