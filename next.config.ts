import type { NextConfig } from 'next';

const serverActionAllowedOrigins = [
	'localhost:3000',
	'127.0.0.1:3000',
	'13.205.102.178',
	'd3g380u63sz8n6.cloudfront.net',
	...(process.env.NEXT_SERVER_ACTION_ALLOWED_ORIGINS
		? process.env.NEXT_SERVER_ACTION_ALLOWED_ORIGINS.split(',').map((value) => value.trim()).filter(Boolean)
		: []),
];

const nextConfig: NextConfig = {
	// Dev performance optimization: keep compiled pages in memory longer
	onDemandEntries: {
		maxInactiveAge: 60 * 60 * 1000, // 1 hour
		pagesBufferLength: 10,
	},
	experimental: {
		serverActions: {
			bodySizeLimit: '10mb',
			allowedOrigins: Array.from(new Set(serverActionAllowedOrigins)),
		},
	},
	// Exclude heavy client-only packages from server output tracing
	outputFileTracingExcludes: {
		'*': [
			'./node_modules/pdfjs-dist/**/*',
			'./node_modules/jspdf/**/*',
			'./node_modules/html2canvas/**/*',
			'./node_modules/docxtemplater/**/*',
			'./node_modules/mammoth/**/*',
			'./node_modules/@swc/core/**/*',
		],
	},
};

export default nextConfig;
