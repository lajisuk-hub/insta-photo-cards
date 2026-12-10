/** @type {import("next").NextConfig} */
module.exports = {
  reactStrictMode: true,
  // 예전 릴스 주소로 들어와도 새 릴스로
  async redirects() {
    return [{ source: '/r/teacher-play', destination: '/r/winter-learning', permanent: false }];
  },
};
