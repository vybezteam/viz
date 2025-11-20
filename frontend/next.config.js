module.exports = {
  reactStrictMode: true,
  images: {
    domains: ['your-s3-bucket.amazonaws.com'], // Replace with your S3 bucket domain
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:4000/api/:path*', // Proxy to Express backend
      },
    ];
  },
};
