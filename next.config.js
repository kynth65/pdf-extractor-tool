/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Exclude test files from pdf-parse dependency
    config.externals = config.externals || [];

    if (isServer) {
      config.externals.push({
        // Exclude test files that try to access non-existent test data
        './test/05-versions-space-default.js': 'commonjs ./test/05-versions-space-default.js',
        './test/data/05-versions-space.pdf': 'commonjs ./test/data/05-versions-space.pdf'
      });
    }

    // Ignore test directories in node_modules
    config.module = config.module || {};
    config.module.rules = config.module.rules || [];

    config.module.rules.push({
      test: /node_modules\/.*\/test\/.*\.js$/,
      use: 'ignore-loader'
    });

    return config;
  },
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist']
};

module.exports = nextConfig;