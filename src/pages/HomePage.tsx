import { Outlet } from 'react-router-dom';
import RateTicker from '../components/RateTicker';
import NavBar from '../components/NavBar';
import Hero from '../components/Hero';
import Collection from '../components/Collection';
import CraftStory from '../components/CraftStory';
import WhyStrip from '../components/WhyStrip';
import InstagramStrip from '../components/InstagramStrip';
import VisitShop from '../components/VisitShop';
import Footer from '../components/Footer';

export default function HomePage() {
  return (
    <>
      <RateTicker />
      <NavBar />
      <Hero />
      <Collection />
      <CraftStory />
      <WhyStrip />
      <InstagramStrip />
      <VisitShop />
      <Footer />
      {/* /product/:id renders the item modal over the page */}
      <Outlet />
    </>
  );
}
