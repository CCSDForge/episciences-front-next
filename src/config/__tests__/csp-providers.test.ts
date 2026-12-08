import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { repositoryProviders } from '@/services/repositories';

// Guards against the exact failure mode this feature is built to avoid: a repository provider
// added to the registry (services/repositories) without its host also being added to nginx's
// `frame-src` directive, which fails silently in the browser (blocked iframe, no console error
// visible from the app's own code).
const NGINX_TEMPLATES = [
  join(process.cwd(), 'deployment/production/nginx-episciences.conf.template'),
  join(process.cwd(), 'docker/nginx-config/episciences.conf.template'),
];

// Reads the directive from the actual `add_header Content-Security-Policy "…"` value, not from the
// explanatory comments above it (which also mention the directives and their hosts).
function extractDirective(templateContent: string, directive: string): string[] {
  const header = /add_header\s+Content-Security-Policy\s+"([^"]+)"/.exec(templateContent);
  if (!header) return [];
  const match = new RegExp(`(?:^|;)\\s*${directive}\\s+([^;]+)`).exec(header[1]);
  if (!match) return [];
  return match[1].split(/\s+/).filter(Boolean);
}

function extractFrameSrc(templateContent: string): string[] {
  return extractDirective(templateContent, 'frame-src');
}

describe('CSP frame-src covers every registered repository provider', () => {
  for (const templatePath of NGINX_TEMPLATES) {
    it(`includes every provider host in ${templatePath.split('/').slice(-2).join('/')}`, () => {
      const content = readFileSync(templatePath, 'utf-8');
      const frameSrc = extractFrameSrc(content);

      for (const provider of repositoryProviders) {
        for (const host of provider.frameSrc) {
          expect(frameSrc, `provider "${provider.id}" needs "${host}" in frame-src`).toContain(
            host
          );
        }
      }
    });
  }
});

// Software Heritage is not a `repositoryProviders` entry (its embed URL is derived from the SWHID,
// not resolved through an API), so the loop above does not cover it.
describe('CSP allows the Software Heritage badge and embed', () => {
  const SWH_HOST = 'https://archive.softwareheritage.org';

  for (const templatePath of NGINX_TEMPLATES) {
    const name = templatePath.split('/').slice(-2).join('/');

    it(`allows ${SWH_HOST} in frame-src and img-src of ${name}`, () => {
      const content = readFileSync(templatePath, 'utf-8');
      expect(extractFrameSrc(content)).toContain(SWH_HOST);
      expect(extractDirective(content, 'img-src')).toContain(SWH_HOST);
    });
  }
});
