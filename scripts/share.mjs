// Makes public/share.jpg (the picture shown when someone shares the link). Needs a running site.
import { chromium } from 'playwright'; import sharp from 'sharp';
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.goto((process.env.URL ?? 'http://localhost:4190') + '/?debug'); await p.waitForFunction(() => window.world?.ready, null, { timeout: 25000 }); await p.addStyleTag({ content: '.nav nav,.nav .btn,.hint,.hero .acts,.hero p{display:none!important}' }); await p.waitForTimeout(3500);
await sharp(await p.screenshot()).jpeg({ quality: 86 }).toFile('public/share.jpg'); await b.close(); console.log('done');
