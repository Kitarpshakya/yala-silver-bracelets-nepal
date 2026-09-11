import { useEffect } from 'react';
import { Outlet, useMatch } from 'react-router-dom';
import RateTicker from '../components/RateTicker';
import NavBar from '../components/NavBar';
import Hero from '../components/Hero';
import Collection from '../components/Collection';
import CraftStory from '../components/CraftStory';
import WhyStrip from '../components/WhyStrip';
import Faq from '../components/Faq';
import InstagramStrip from '../components/InstagramStrip';
import VisitShop from '../components/VisitShop';
import Footer from '../components/Footer';
import { useCatalog } from '../context/CatalogContext';
import { applyHead, absImage, siteUrl } from '../lib/head';
import { SITE_DESC, SITE_TITLE, itemListLd } from '../lib/seo';

export default function HomePage() {
  const { items, images, rate } = useCatalog();
  // /product/:id renders over this page and owns the head while it is open.
  const onProduct = useMatch('/product/:id');

  useEffect(() => {
    if (onProduct) return;
    applyHead({
      title: SITE_TITLE,
      description: SITE_DESC,
      canonical: siteUrl('/'),
      image: absImage(images['hero-photo']) || siteUrl('/og-cover.jpg'),
      type: 'website',
      // The catalogue is loaded client-side, so this is the one graph that
      // can't be baked into index.html.
      jsonLd: items.length ? [itemListLd(items, rate, siteUrl(''))] : [],
    });
  }, [onProduct, items, images, rate]);

  return (
    <>
      <RateTicker />
      <NavBar />
      <main>
        <Hero />
        <Collection />
        <CraftStory />
        <WhyStrip />
        <Faq />
        <InstagramStrip />
        <VisitShop />
      </main>
      <Footer />
      {/* /product/:id renders the item modal over the page */}
      <Outlet />
    </>
  );
}
