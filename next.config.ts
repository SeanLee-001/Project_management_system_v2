import type { NextConfig } from "next";
import path from 'path';

const nextConfig: NextConfig = {
  output: 'standalone',
  distDir: '.next',
  images: {
    unoptimized: true,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    optimizePackageImports: [
      'recharts',
      'lucide-react',
      'date-fns',
      'exceljs',
      'xlsx',
      'pptxgenjs',
    ],
  },
  turbopack: {
    resolveAlias: {
      'coze-coding-dev-sdk': './src/lib/sdk-real-stub',
      'next-intl/config': './src/i18n/request',
    },
  },
  outputFileTracingExcludes: {
    '*': [
      '**/electron/**',
      '**/mobile-app/**',
      '**/scripts/**',
      '**/drizzle/**',
      '**/docs-archive/**',
      '**/backups/**',
      '**/.git/**',
    ],
  },
  webpack: (config, { dev, isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'coze-coding-dev-sdk': path.resolve(__dirname, './src/lib/sdk-real-stub'),
      'next-intl/config': path.resolve(__dirname, './src/i18n/request.ts'),
    };

    if (dev) {
      config.optimization = {
        ...config.optimization,
        moduleIds: 'named',
        chunkIds: 'named',
      };
    }

    if (!dev && !isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          chunks: 'all',
          cacheGroups: {
            vendors: {
              test: /[\\/]node_modules[\\/]/,
              name: 'vendors',
              chunks: 'all',
              priority: 10,
            },
            charts: {
              test: /[\\/]node_modules[\\/](recharts|d3-)[\\/]/,
              name: 'charts',
              chunks: 'all',
              priority: 20,
            },
            excel: {
              test: /[\\/]node_modules[\\/](exceljs|xlsx)[\\/]/,
              name: 'excel',
              chunks: 'all',
              priority: 20,
            },
            ui: {
              test: /[\\/]node_modules[\\/](lucide-react|@hello-pangea)[\\/]/,
              name: 'ui',
              chunks: 'all',
              priority: 20,
            },
          },
          maxInitialRequests: 25,
          minSize: 20000,
        },
        minimize: true,
      };
    }

    return config;
  },
  serverExternalPackages: ['pg', 'drizzle-orm', 'drizzle-kit', 'bcryptjs', '@mikro-orm/core', '@mikro-orm/postgresql'],
  allowedDevOrigins: ['https://3000-fd63a80e84d5dda2.monkeycode-ai.online', '*.monkeycode-ai.online'],
};

export default nextConfig;
