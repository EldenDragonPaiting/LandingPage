import studioData from './data/studio.json';
import type { StudioContent } from './types/studio';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Courses } from './components/Courses';
import { Materials } from './components/Materials';
import { Footer } from './components/Footer';
import { WorkshopGallery } from './components/WorkshopGallery';

const studio: StudioContent = studioData;

export default function App() {
  return (
    <>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Header brand={studio.brand} />
      <main id="conteudo">
        <Hero brand={studio.brand} hero={studio.hero} courses={studio.courses} />
        <Courses courses={studio.courses} />
        {studio.gallery && <WorkshopGallery content={studio.gallery} />}
        <Materials content={studio.materials} />
      </main>
      <Footer brand={studio.brand} />
    </>
  );
}
