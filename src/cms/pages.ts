import { getEmDashEntry, getRequestContext, type ImageValue } from 'emdash';
import type { Lang } from '../site-v2';
import type { SERVICES_COPY } from '../services-content';
import type { ROUTE_NETWORK_COPY } from '../routes-content';
import type { PAGE_COPY, COMPANY_STORY, CONTACT_COPY } from '../site-v2';
import { baseline, decodePage, PAGE_COLLECTIONS, PAGE_SLUGS } from './page-model.mjs';

type Hero = { heroImage?: ImageValue };
export interface CorporatePages {
  header: typeof baseline.header.en & Hero;
  home: typeof baseline.home.en & Hero;
  footer: typeof baseline.footer.en & Hero;
  contacts: typeof baseline.contacts.zh & Hero;
  services: { page: typeof SERVICES_COPY.en } & Hero;
  routes: Omit<typeof baseline.routes.en, 'page'> & { page: typeof ROUTE_NETWORK_COPY.en } & Hero;
  company: Omit<typeof baseline.company.en, 'page' | 'story' | 'contact'> & {
    page: typeof PAGE_COPY.about.en; story: typeof COMPANY_STORY.en; contact: typeof CONTACT_COPY.en;
  } & Hero;
}

export async function loadCorporatePage<K extends keyof CorporatePages>(kind: K, lang: Lang): Promise<CorporatePages[K] | null> {
  const { entry, error, isPreview } = await getEmDashEntry(PAGE_COLLECTIONS[kind], PAGE_SLUGS[kind], { locale: lang });
  if (error) throw error;
  if (!entry || (!isPreview && (entry.data.status !== 'published' || entry.data.locale !== lang))) return null;
  return decodePage(kind, lang, entry.data) as CorporatePages[K];
}

export async function loadSiteSettings(lang: Lang) {
  const [footer, contacts] = await Promise.all([loadCorporatePage('footer',lang),loadCorporatePage('contacts','zh')]);
  if (!footer || !contacts) throw new Error('请先在后台发布页脚和全站联系方式。');
  return {footer, contacts, localized: contacts[lang]};
}

type CorporateRoute = 'home' | 'services' | 'routes' | 'company';

export function loadCorporateRoute<K extends CorporateRoute>(kind: K, lang: Lang) {
  const page = loadCorporatePage(kind, lang);
  const context = getRequestContext();
  if (context && !context.editMode && !context.preview && !context.dbIsIsolated) {
    // Start the shared layout queries while the route entry is in flight.
    // EmDash reuses these promises in the layout within this request.
    // The layout still handles its own errors, and missing route entries still rewrite to 404.
    void Promise.allSettled([
      loadCorporatePage('header', lang),
      loadSiteSettings(lang),
    ]);
  }
  return page;
}
